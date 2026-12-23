import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export interface FailureReportOptions {
  job: string
  logsDir: string
  junitPath: string | undefined
  commands: string[]
}

export interface FailedTest {
  name: string
  suite: string
  message: string
  details: string
}

export interface JUnitSummary {
  total: number
  failed: FailedTest[]
}

export interface PanicExcerpt {
  location: string | null
  excerpt: string
}

export interface FailureMetadata {
  job: string
  commitSha: string
  branch: string
  os: string
  date: string
  commands: string[]
  junit: string | null
  logFiles: string[]
  failedTests: Array<{ name: string; suite: string; message: string; location: string | null }>
}

const MAX_DETAIL_LINES = 40
const MAX_EXCERPTS = 5

function decodeXmlEntities(value: string): string {
  return value
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', "'")
    .replaceAll('&amp;', '&')
}

function stripCdata(value: string): string {
  return value.replaceAll(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim()
}

function parseAttributes(raw: string): Record<string, string> {
  const attributes: Record<string, string> = {}
  for (const match of raw.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) {
    const key = match[1]
    const value = match[2]
    if (key !== undefined && value !== undefined) {
      attributes[key] = decodeXmlEntities(value)
    }
  }
  return attributes
}

export function parseJUnitXml(xml: string): JUnitSummary {
  let total = 0
  const failed: FailedTest[] = []
  for (const match of xml.matchAll(/<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g)) {
    total += 1
    const attributes = parseAttributes(match[1] ?? '')
    const body = match[2] ?? ''
    const failure = /<(failure|error)\b([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/.exec(body)
    if (failure === null) {
      continue
    }
    const failureAttributes = parseAttributes(failure[2] ?? '')
    failed.push({
      name: attributes['name'] ?? 'unknown',
      suite: attributes['classname'] ?? '',
      message: failureAttributes['message'] ?? '',
      details: stripCdata(failure[3] ?? ''),
    })
  }
  return { total, failed }
}

export function extractLocation(text: string): string | null {
  const match = /([\w./\\-]+\.(?:rs|tsx?|jsx?)):(\d+)(?::(\d+))?/.exec(text)
  if (match === null) {
    return null
  }
  const file = match[1] ?? ''
  const line = match[2] ?? ''
  const column = match[3]
  return column === undefined ? `${file}:${line}` : `${file}:${line}:${column}`
}

export function extractPanicExcerpts(logText: string): PanicExcerpt[] {
  const lines = logText.split(/\r?\n/)
  const excerpts: PanicExcerpt[] = []
  for (let i = 0; i < lines.length && excerpts.length < MAX_EXCERPTS; i += 1) {
    const line = lines[i] ?? ''
    if (!line.includes('panicked at')) {
      continue
    }
    const excerpt = lines.slice(i, i + 8).join('\n').trimEnd()
    excerpts.push({ location: extractLocation(line), excerpt })
  }
  return excerpts
}

export function parseArgs(argv: string[]): FailureReportOptions {
  const options: FailureReportOptions = {
    job: '',
    logsDir: 'ci-logs',
    junitPath: undefined,
    commands: [],
  }
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i]
    const value = argv[i + 1]
    if (flag !== '--job' && flag !== '--logs-dir' && flag !== '--junit' && flag !== '--commands') {
      throw new Error(`Unknown argument: ${String(flag)}`)
    }
    if (value === undefined) {
      throw new Error(`Missing value for ${flag}`)
    }
    i += 1
    if (flag === '--job') {
      options.job = value
    } else if (flag === '--logs-dir') {
      options.logsDir = value
    } else if (flag === '--junit') {
      options.junitPath = value
    } else {
      options.commands.push(...value.split('\n').map((command) => command.trim()).filter((command) => command.length > 0))
    }
  }
  if (options.job.length === 0) {
    throw new Error('--job <name> is required')
  }
  return options
}

function truncateLines(text: string, maxLines: number): string {
  const lines = text.split(/\r?\n/)
  if (lines.length <= maxLines) {
    return text.trim()
  }
  return `${lines.slice(0, maxLines).join('\n')}\n... (${lines.length - maxLines} more lines)`
}

function reproductionCommand(test: FailedTest, commands: string[]): string {
  if (commands.some((command) => command.includes('nextest') || command.includes('cargo test'))) {
    const filter = test.suite.length > 0 ? `${test.suite}::${test.name}` : test.name
    return `cargo nextest run --manifest-path src-tauri/Cargo.toml -E 'test(${filter})'`
  }
  if (commands.some((command) => command.includes('vitest') || command.includes('test'))) {
    return `pnpm vitest run -t "${test.name}"`
  }
  return commands[0] ?? '(no command recorded)'
}

function errorExcerptLines(logText: string): string[] {
  const lines = logText.split(/\r?\n/)
  const matched = lines.filter((line) => /\b(error|failed|FAILED|panicked|assertion|mismatch)\b/i.test(line))
  if (matched.length > 0) {
    return matched.slice(0, MAX_DETAIL_LINES)
  }
  return lines.slice(-10)
}

export interface DiagnosisInput {
  job: string
  metadata: FailureMetadata
  junit: JUnitSummary | null
  logs: Array<{ name: string; content: string }>
}

export function buildDiagnosis(input: DiagnosisInput): string {
  const { job, metadata, junit, logs } = input
  const lines: string[] = []
  lines.push(`# CI failure diagnosis — ${job}`, '')
  lines.push(`- **Job:** ${job}`)
  lines.push(`- **Commit:** ${metadata.commitSha}`)
  lines.push(`- **Branch:** ${metadata.branch}`)
  lines.push(`- **OS:** ${metadata.os}`)
  lines.push(`- **Date:** ${metadata.date}`)
  lines.push(`- **JUnit:** ${metadata.junit ?? 'n/a'}`, '')

  lines.push('## Exact commands', '```', ...metadata.commands, '```', '')

  if (junit !== null) {
    lines.push(`## Failed tests (${junit.failed.length} of ${junit.total})`, '')
    junit.failed.forEach((test, index) => {
      const qualified = test.suite.length > 0 ? `${test.suite}::${test.name}` : test.name
      lines.push(`### ${index + 1}. ${qualified}`)
      lines.push(`- **Message:** ${test.message}`)
      lines.push(`- **Location:** ${extractLocation(`${test.message}\n${test.details}`) ?? 'unknown'}`)
      lines.push(`- **Reproduction:** \`${reproductionCommand(test, metadata.commands)}\``)
      if (test.details.length > 0) {
        lines.push('- **Details:**', '```', truncateLines(test.details, MAX_DETAIL_LINES), '```')
      }
      lines.push('')
    })
  }

  const panics = logs.flatMap((log) => extractPanicExcerpts(log.content))
  if (panics.length > 0) {
    lines.push('## Panic excerpts', '')
    panics.slice(0, MAX_EXCERPTS).forEach((panic) => {
      lines.push(`- **Location:** ${panic.location ?? 'unknown'}`, '```', truncateLines(panic.excerpt, 12), '```')
    })
    lines.push('')
  }

  if (logs.length > 0) {
    lines.push('## Log excerpts', '')
    for (const log of logs) {
      lines.push(`### ${log.name}`, '```', errorExcerptLines(log.content).join('\n'), '```', '')
    }
  }

  lines.push('## Reproduction commands', '```', ...metadata.commands, '```', '')
  return `${lines.join('\n')}\n`
}

export interface RunFailureReportInput extends FailureReportOptions {
  env: Record<string, string | undefined>
  now?: Date
  summaryPath?: string | undefined
}

export interface RunFailureReportResult {
  jobDir: string
  metadataPath: string
  diagnosisPath: string
  metadata: FailureMetadata
}

export function runFailureReport(input: RunFailureReportInput): RunFailureReportResult {
  const jobDir = resolve(input.logsDir, input.job)
  mkdirSync(jobDir, { recursive: true })

  const logFiles = existsSync(jobDir)
    ? readdirSync(jobDir).filter((name) => name.endsWith('.log')).sort()
    : []
  const logs = logFiles.map((name) => ({ name, content: readFileSync(join(jobDir, name), 'utf8') }))

  let junit: JUnitSummary | null = null
  const junitPath = input.junitPath
  if (junitPath !== undefined && existsSync(junitPath)) {
    junit = parseJUnitXml(readFileSync(junitPath, 'utf8'))
  }

  const metadata: FailureMetadata = {
    job: input.job,
    commitSha: input.env['GITHUB_SHA'] ?? 'unknown',
    branch: input.env['GITHUB_REF_NAME'] ?? 'unknown',
    os: input.env['RUNNER_OS'] ?? process.platform,
    date: (input.now ?? new Date()).toISOString(),
    commands: input.commands,
    junit: junitPath ?? null,
    logFiles,
    failedTests: (junit?.failed ?? []).map((test) => ({
      name: test.name,
      suite: test.suite,
      message: test.message,
      location: extractLocation(`${test.message}\n${test.details}`),
    })),
  }

  const metadataPath = join(jobDir, 'metadata.json')
  writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`)

  const diagnosisPath = join(jobDir, 'failure-diagnosis.md')
  writeFileSync(diagnosisPath, buildDiagnosis({ job: input.job, metadata, junit, logs }))

  const summaryPath = input.summaryPath ?? input.env['GITHUB_STEP_SUMMARY']
  if (summaryPath !== undefined && summaryPath.length > 0) {
    const failedCount = junit?.failed.length ?? 0
    const summary = [
      `## CI failure — ${input.job}`,
      '',
      `- Commit: \`${metadata.commitSha}\` (${metadata.branch})`,
      `- Failed tests: ${failedCount}`,
      `- Diagnosis: \`${basename(jobDir)}/failure-diagnosis.md\``,
      '',
    ].join('\n')
    appendFileSync(summaryPath, summary)
  }

  return { jobDir, metadataPath, diagnosisPath, metadata }
}

function main(): void {
  const options = parseArgs(process.argv.slice(2))
  const result = runFailureReport({ ...options, env: process.env })
  process.stdout.write(`failure report: ${result.diagnosisPath}\n`)
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main()
  } catch (error: unknown) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  }
}
