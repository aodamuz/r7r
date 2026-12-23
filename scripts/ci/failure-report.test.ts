import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  extractLocation,
  extractPanicExcerpts,
  parseArgs,
  parseJUnitXml,
  runFailureReport,
} from './failure-report'

const SAMPLE_JUNIT = `<?xml version="1.0" encoding="UTF-8"?>
<testsuites>
  <testsuite name="radio-core" tests="2" failures="1">
    <testcase name="it_works" classname="radio_core::tests" time="0.001"/>
    <testcase name="it_fails" classname="radio_core::tests" time="0.002">
      <failure message="assertion failed: left == right">thread 'tests::it_fails' panicked at src-tauri/crates/radio-core/src/lib.rs:12:5:
assertion \`left == right\` failed
  left: 1
 right: 2
note: run with \`RUST_BACKTRACE=1\`</failure>
    </testcase>
  </testsuite>
</testsuites>`

const SAMPLE_LOG = `running 2 tests
test tests::it_works ... ok
test tests::it_fails ... FAILED

failures:

---- tests::it_fails stdout ----
thread 'tests::it_fails' panicked at src-tauri/crates/radio-core/src/lib.rs:12:5:
assertion \`left == right\` failed
  left: 1
 right: 2

failures:
    tests::it_fails

test result: FAILED. 1 passed; 1 failed
`

describe('failure-report', () => {
  let workDir: string

  beforeEach(() => {
    workDir = mkdtempSync(join(tmpdir(), 'r7r-failure-'))
  })

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true })
  })

  it('parses failed test cases from junit xml', () => {
    const summary = parseJUnitXml(SAMPLE_JUNIT)
    expect(summary.total).toBe(2)
    expect(summary.failed).toHaveLength(1)
    expect(summary.failed[0]?.name).toBe('it_fails')
    expect(summary.failed[0]?.suite).toBe('radio_core::tests')
    expect(summary.failed[0]?.details).toContain('left: 1')
  })

  it('extracts panic excerpts with their source location', () => {
    const excerpts = extractPanicExcerpts(SAMPLE_LOG)
    expect(excerpts).toHaveLength(1)
    expect(excerpts[0]?.location).toBe('src-tauri/crates/radio-core/src/lib.rs:12:5')
    expect(excerpts[0]?.excerpt).toContain('panicked at')
  })

  it('finds file and line in mixed text', () => {
    expect(extractLocation('failed at src/App.tsx:27')).toBe('src/App.tsx:27')
    expect(extractLocation('no location here')).toBeNull()
  })

  it('parses cli arguments and splits multiline commands', () => {
    const options = parseArgs([
      '--job',
      'rust-tests',
      '--logs-dir',
      'ci-logs',
      '--junit',
      'src-tauri/target/nextest/ci/junit.xml',
      '--commands',
      'cargo fmt --all --check --manifest-path src-tauri/Cargo.toml\ncargo nextest run --workspace --manifest-path src-tauri/Cargo.toml',
    ])
    expect(options.job).toBe('rust-tests')
    expect(options.junitPath).toBe('src-tauri/target/nextest/ci/junit.xml')
    expect(options.commands).toEqual([
      'cargo fmt --all --check --manifest-path src-tauri/Cargo.toml',
      'cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml',
    ])
    expect(() => parseArgs([])).toThrow(/--job/)
  })

  it('writes metadata, diagnosis and step summary for a failed rust test', () => {
    const jobDir = join(workDir, 'ci-logs', 'rust-tests')
    const junitPath = join(workDir, 'junit.xml')
    const summaryPath = join(workDir, 'summary.md')
    writeFileSync(junitPath, SAMPLE_JUNIT)

    const result = runFailureReport({
      job: 'rust-tests',
      logsDir: join(workDir, 'ci-logs'),
      junitPath,
      commands: ['cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml --profile ci --no-fail-fast'],
      env: {
        GITHUB_SHA: 'abc123def456',
        GITHUB_REF_NAME: 'main',
        RUNNER_OS: 'Windows',
        GITHUB_STEP_SUMMARY: summaryPath,
      },
      now: new Date('2026-12-22T10:00:00.000Z'),
    })

    expect(result.jobDir).toBe(jobDir)

    const metadata = JSON.parse(readFileSync(result.metadataPath, 'utf8')) as {
      job: string
      commitSha: string
      branch: string
      os: string
      commands: string[]
      failedTests: Array<{ name: string; location: string | null }>
    }
    expect(metadata.job).toBe('rust-tests')
    expect(metadata.commitSha).toBe('abc123def456')
    expect(metadata.branch).toBe('main')
    expect(metadata.os).toBe('Windows')
    expect(metadata.commands).toEqual([
      'cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml --profile ci --no-fail-fast',
    ])
    expect(metadata.failedTests[0]?.name).toBe('it_fails')
    expect(metadata.failedTests[0]?.location).toBe('src-tauri/crates/radio-core/src/lib.rs:12:5')

    const diagnosis = readFileSync(result.diagnosisPath, 'utf8')
    expect(diagnosis).toContain('radio_core::tests::it_fails')
    expect(diagnosis).toContain('src-tauri/crates/radio-core/src/lib.rs:12:5')
    expect(diagnosis).toContain(
      "cargo nextest run --manifest-path src-tauri/Cargo.toml -E 'test(radio_core::tests::it_fails)'",
    )
    expect(diagnosis).toContain(
      'cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml --profile ci --no-fail-fast',
    )

    const summary = readFileSync(summaryPath, 'utf8')
    expect(summary).toContain('CI failure — rust-tests')
    expect(summary).toContain('Failed tests: 1')
  })

  it('includes log excerpts and panic fragments from logs in the job directory', () => {
    const logsDir = join(workDir, 'ci-logs')
    const first = runFailureReport({
      job: 'rust-tests',
      logsDir,
      junitPath: undefined,
      commands: ['cargo nextest run --workspace'],
      env: {},
      now: new Date('2026-12-22T10:00:00.000Z'),
      summaryPath: '',
    })
    writeFileSync(join(first.jobDir, 'rust-tests.log'), SAMPLE_LOG)
    const second = runFailureReport({
      job: 'rust-tests',
      logsDir,
      junitPath: undefined,
      commands: ['cargo nextest run --workspace'],
      env: {},
      now: new Date('2026-12-22T10:00:00.000Z'),
      summaryPath: '',
    })
    const diagnosis = readFileSync(second.diagnosisPath, 'utf8')
    expect(diagnosis).toContain('Log excerpts')
    expect(diagnosis).toContain('rust-tests.log')
    expect(diagnosis).toContain('Panic excerpts')
    expect(second.metadata.logFiles).toEqual(['rust-tests.log'])
  })
})
