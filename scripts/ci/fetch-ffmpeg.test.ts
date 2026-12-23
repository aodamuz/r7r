import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  assertEssentialsVersion,
  extractArchive,
  installArchive,
  loadLock,
  parseArgs,
  sha256Hex,
  verifyArchive,
  type FfmpegArchiveSpec,
} from './fetch-ffmpeg'

function makeArchive(): { bytes: Uint8Array; spec: FfmpegArchiveSpec } {
  const bytes = zipSync({
    'ffmpeg-test/bin/ffmpeg.exe': strToU8('fake-binary'),
    'ffmpeg-test/bin/ffplay.exe': strToU8('ignored'),
    'ffmpeg-test/LICENSE': strToU8('GPL license text'),
  })
  const spec: FfmpegArchiveSpec = {
    url: 'https://example.invalid/ffmpeg-9.1-essentials_build.zip',
    sha256: sha256Hex(bytes),
    binaryEntry: 'ffmpeg-test/bin/ffmpeg.exe',
    licenseEntry: 'ffmpeg-test/LICENSE',
  }
  return { bytes, spec }
}

describe('fetch-ffmpeg', () => {
  let workDir: string

  beforeEach(() => {
    workDir = mkdtempSync(join(tmpdir(), 'r7r-ffmpeg-'))
  })

  afterEach(() => {
    rmSync(workDir, { recursive: true, force: true })
  })

  it('computes the known sha256 digest', () => {
    expect(sha256Hex(strToU8('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('rejects an archive whose digest does not match', () => {
    const { bytes } = makeArchive()
    expect(() => verifyArchive(bytes, '0'.repeat(64))).toThrow(/SHA-256 mismatch/)
  })

  it('extracts the binary and license from the archive', () => {
    const { bytes, spec } = makeArchive()
    const extracted = extractArchive(bytes, spec)
    expect(new TextDecoder().decode(extracted.binary)).toBe('fake-binary')
    expect(new TextDecoder().decode(extracted.license)).toBe('GPL license text')
  })

  it('fails when the archive misses the license entry', () => {
    const bytes = zipSync({ 'ffmpeg-test/bin/ffmpeg.exe': strToU8('fake-binary') })
    const { spec } = makeArchive()
    expect(() => extractArchive(bytes, spec)).toThrow(/missing ffmpeg-test\/LICENSE/)
  })

  it('installs the binary with the target triple suffix', () => {
    const { bytes, spec } = makeArchive()
    const installed = installArchive(bytes, spec, workDir, 'x86_64-pc-windows-msvc')
    expect(installed.binaryPath).toBe(join(workDir, 'ffmpeg-x86_64-pc-windows-msvc.exe'))
    expect(readFileSync(installed.binaryPath, 'utf8')).toBe('fake-binary')
    expect(readFileSync(installed.licensePath, 'utf8')).toBe('GPL license text')
  })

  it('parses cli arguments and requires --target', () => {
    expect(parseArgs(['--target', 'x86_64-pc-windows-msvc']).target).toBe('x86_64-pc-windows-msvc')
    expect(() => parseArgs([])).toThrow(/--target/)
    expect(() => parseArgs(['--bogus'])).toThrow(/Unknown argument/)
  })

  it('accepts an essentials build version banner', () => {
    const output = 'ffmpeg version 9.1-essentials_build-www.gyan.dev Copyright (c) 2000-2026'
    expect(() => assertEssentialsVersion(output)).not.toThrow()
  })

  it('rejects a full build version banner', () => {
    const output = 'ffmpeg version 9.1-full_build-www.gyan.dev Copyright (c) 2000-2026'
    expect(() => assertEssentialsVersion(output)).toThrow(/essentials build/)
  })

  it('pins a verifiable windows essentials build in the lock file', () => {
    const lock = loadLock(join(import.meta.dirname, 'ffmpeg.lock.json'))
    const spec = lock.targets['x86_64-pc-windows-msvc']
    expect(spec).toBeDefined()
    expect(spec?.url.startsWith('https://github.com/GyanD/codexffmpeg/releases/download/')).toBe(true)
    expect(spec?.url).toContain('-essentials_build.zip')
    expect(spec?.binaryEntry).toContain('-essentials_build/')
    expect(spec?.sha256).toMatch(/^[0-9a-f]{64}$/)
  })
})
