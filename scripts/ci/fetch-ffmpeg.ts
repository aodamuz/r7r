import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { unzipSync } from 'fflate'

export interface FfmpegArchiveSpec {
  url: string
  sha256: string
  binaryEntry: string
  licenseEntry: string
}

export interface FfmpegLock {
  targets: Record<string, FfmpegArchiveSpec>
}

export interface FetchOptions {
  target: string
  lockPath: string
  cacheDir: string
  outDir: string
}

export interface InstalledFfmpeg {
  binaryPath: string
  licensePath: string
}

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const DEFAULT_LOCK_PATH = join(SCRIPT_DIR, 'ffmpeg.lock.json')
const DEFAULT_CACHE_DIR = 'src-tauri/target/ffmpeg-cache'
const DEFAULT_OUT_DIR = 'src-tauri/binaries'

export function parseArgs(argv: string[]): FetchOptions {
  const options: FetchOptions = {
    target: '',
    lockPath: DEFAULT_LOCK_PATH,
    cacheDir: DEFAULT_CACHE_DIR,
    outDir: DEFAULT_OUT_DIR,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i]
    const value = argv[i + 1]
    if (flag !== '--target' && flag !== '--lock' && flag !== '--cache-dir' && flag !== '--out-dir') {
      throw new Error(`Unknown argument: ${String(flag)}`)
    }
    if (value === undefined) {
      throw new Error(`Missing value for ${flag}`)
    }
    i += 1
    if (flag === '--target') {
      options.target = value
    } else if (flag === '--lock') {
      options.lockPath = value
    } else if (flag === '--cache-dir') {
      options.cacheDir = value
    } else {
      options.outDir = value
    }
  }
  if (options.target.length === 0) {
    throw new Error('--target <triple> is required')
  }
  return options
}

export function loadLock(lockPath: string): FfmpegLock {
  const parsed: unknown = JSON.parse(readFileSync(lockPath, 'utf8'))
  if (typeof parsed !== 'object' || parsed === null || !('targets' in parsed)) {
    throw new Error(`Invalid ffmpeg lock file: ${lockPath}`)
  }
  return parsed as FfmpegLock
}

export function sha256Hex(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

export function verifyArchive(data: Uint8Array, expectedSha256: string): void {
  const actual = sha256Hex(data)
  if (actual !== expectedSha256.toLowerCase()) {
    throw new Error(`SHA-256 mismatch: expected ${expectedSha256}, got ${actual}`)
  }
}

export function extractArchive(
  data: Uint8Array,
  spec: FfmpegArchiveSpec,
): { binary: Uint8Array; license: Uint8Array } {
  const wanted = new Set([spec.binaryEntry, spec.licenseEntry])
  const entries = unzipSync(data, { filter: (file) => wanted.has(file.name) })
  const binary = entries[spec.binaryEntry]
  const license = entries[spec.licenseEntry]
  if (binary === undefined) {
    throw new Error(`Archive is missing ${spec.binaryEntry}`)
  }
  if (license === undefined) {
    throw new Error(`Archive is missing ${spec.licenseEntry}`)
  }
  return { binary, license }
}

export function installArchive(
  data: Uint8Array,
  spec: FfmpegArchiveSpec,
  outDir: string,
  target: string,
): InstalledFfmpeg {
  verifyArchive(data, spec.sha256)
  const { binary, license } = extractArchive(data, spec)
  mkdirSync(outDir, { recursive: true })
  const binaryPath = join(outDir, `ffmpeg-${target}.exe`)
  const licensePath = join(outDir, 'ffmpeg-LICENSE.txt')
  writeFileSync(binaryPath, binary)
  writeFileSync(licensePath, license)
  return { binaryPath, licensePath }
}

async function downloadFile(url: string, destination: string): Promise<void> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Download failed (${response.status} ${response.statusText}): ${url}`)
  }
  mkdirSync(dirname(destination), { recursive: true })
  writeFileSync(destination, new Uint8Array(await response.arrayBuffer()))
}

export async function fetchFfmpeg(options: FetchOptions): Promise<InstalledFfmpeg> {
  const lock = loadLock(options.lockPath)
  const spec = lock.targets[options.target]
  if (spec === undefined) {
    throw new Error(`No ffmpeg build pinned for target ${options.target}`)
  }
  const archiveName = basename(new URL(spec.url).pathname)
  const archivePath = resolve(options.cacheDir, archiveName)
  if (!existsSync(archivePath)) {
    await downloadFile(spec.url, archivePath)
  }
  const data = new Uint8Array(readFileSync(archivePath))
  return installArchive(data, spec, resolve(options.outDir), options.target)
}

export function getVersionOutput(binaryPath: string): string {
  const result = spawnSync(binaryPath, ['-version'], { encoding: 'utf8' })
  if (result.error !== undefined) {
    throw result.error
  }
  if (result.status !== 0) {
    throw new Error(`ffmpeg -version exited with code ${String(result.status)}`)
  }
  return `${result.stdout ?? ''}${result.stderr ?? ''}`
}

export function assertEssentialsVersion(versionOutput: string): void {
  if (!versionOutput.includes('-essentials_build')) {
    throw new Error(
      'Expected an FFmpeg essentials build: version output must include "-essentials_build"',
    )
  }
}

export function printVersion(binaryPath: string): void {
  const versionOutput = getVersionOutput(binaryPath)
  assertEssentialsVersion(versionOutput)
  process.stdout.write(versionOutput)
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  const installed = await fetchFfmpeg(options)
  process.stdout.write(`ffmpeg binary: ${installed.binaryPath}\n`)
  process.stdout.write(`ffmpeg license: ${installed.licensePath}\n`)
  printVersion(installed.binaryPath)
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  })
}
