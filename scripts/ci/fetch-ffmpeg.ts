import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export interface FfmpegSourceSpec {
  url: string
  sha256: string
}

export interface FfmpegLock {
  version: string
  sources: {
    ffmpeg: FfmpegSourceSpec
    lame: FfmpegSourceSpec
    libogg: FfmpegSourceSpec
    libvorbis: FfmpegSourceSpec
    opus: FfmpegSourceSpec
  }
  targets: Record<string, { hostTriple: string }>
}

export interface BuildOptions {
  target: string
  lockPath: string
  workDir: string
  outDir: string
}

export interface BuiltFfmpeg {
  binaryPath: string
  licensePath: string
}

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const DEFAULT_LOCK_PATH = join(SCRIPT_DIR, 'ffmpeg.lock.json')
const DEFAULT_WORK_DIR = 'src-tauri/target/ffmpeg-build'
const DEFAULT_OUT_DIR = 'src-tauri/binaries'

const FFMPEG_PROTOCOLS = ['file', 'pipe', 'http', 'https', 'tcp', 'tls', 'udp']

const FFMPEG_DEMUXERS = [
  'aac',
  'ac3',
  'aiff',
  'ape',
  'asf',
  'au',
  'avi',
  'flac',
  'flv',
  'matroska',
  'mov',
  'mp3',
  'mpc',
  'mpc8',
  'ogg',
  'rm',
  'shorten',
  'tak',
  'tta',
  'wav',
  'wv',
  'xwma',
  'dsf',
  ...pcmDemuxers(),
]

const FFMPEG_DECODERS = [
  'aac',
  'aac_latm',
  'ac3',
  'alac',
  'als',
  'ape',
  'atrac1',
  'atrac3',
  'eac3',
  'flac',
  'gsm',
  'gsm_ms',
  'mp1',
  'mp1float',
  'mp2',
  'mp2float',
  'mp3',
  'mp3adu',
  'mp3adufloat',
  'mp3float',
  'mp3on4',
  'mp3on4float',
  'mpc7',
  'mpc8',
  'opus',
  'ra_144',
  'ra_288',
  'ralf',
  'shorten',
  'tak',
  'tta',
  'vorbis',
  'wavpack',
  'wmalossless',
  'wmapro',
  'wmav1',
  'wmav2',
  'wmavoice',
  'pcm_alaw',
  'pcm_bluray',
  'pcm_dvd',
  'pcm_f32be',
  'pcm_f32le',
  'pcm_f64be',
  'pcm_f64le',
  'pcm_lxf',
  'pcm_mulaw',
  'pcm_s8',
  'pcm_s8_planar',
  'pcm_s16be',
  'pcm_s16be_planar',
  'pcm_s16le',
  'pcm_s16le_planar',
  'pcm_s24be',
  'pcm_s24daud',
  'pcm_s24le',
  'pcm_s24le_planar',
  'pcm_s32be',
  'pcm_s32le',
  'pcm_s32le_planar',
  'pcm_u8',
  'pcm_u16be',
  'pcm_u16le',
  'pcm_u24be',
  'pcm_u24le',
  'pcm_u32be',
  'pcm_u32le',
  'pcm_zork',
  'dsd_lsbf',
  'dsd_msbf',
  'dsd_lsbf_planar',
  'dsd_msbf_planar',
]

const FFMPEG_PARSERS = [
  'aac',
  'aac_latm',
  'ac3',
  'cook',
  'dca',
  'flac',
  'gsm',
  'mpegaudio',
  'tak',
  'vorbis',
]

const FFMPEG_FILTERS = [
  'aformat',
  'anull',
  'atrim',
  'format',
  'null',
  'setpts',
  'trim',
  'aresample',
  'loudnorm',
  'ebur128',
  'volume',
  'astats',
  'asetnsamples',
  'apad',
]

const FFMPEG_ENCODERS = [
  'libmp3lame',
  'aac',
  'ac3',
  'eac3',
  'mp2',
  'flac',
  'alac',
  'wavpack',
  'tta',
  'opus',
  'libopus',
  'vorbis',
  'libvorbis',
  'wmav1',
  'wmav2',
  'pcm_s16le',
  'pcm_s16be',
  'pcm_s24le',
  'pcm_s32le',
  'pcm_f32le',
  'pcm_u8',
  'pcm_alaw',
  'pcm_mulaw',
]

const FFMPEG_MUXERS = [
  'mp3',
  'wav',
  'w64',
  'aiff',
  'flac',
  'mp4',
  'ipod',
  'mov',
  'ogg',
  'oga',
  'opus',
  'wv',
  'ac3',
  'eac3',
  'asf',
  'mp2',
  'adts',
  'latm',
  'tta',
  'au',
  'caf',
  'matroska',
  'null',
]

function pcmDemuxers(): string[] {
  return ['pcm_s16le', 'pcm_s24le', 'pcm_s32le', 'pcm_f32le', 'pcm_f64le']
}

export function parseArgs(argv: string[]): BuildOptions {
  const options: BuildOptions = {
    target: '',
    lockPath: DEFAULT_LOCK_PATH,
    workDir: DEFAULT_WORK_DIR,
    outDir: DEFAULT_OUT_DIR,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i]
    const value = argv[i + 1]
    if (flag !== '--target' && flag !== '--lock' && flag !== '--work-dir' && flag !== '--out-dir') {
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
    } else if (flag === '--work-dir') {
      options.workDir = value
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
  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error(`Invalid ffmpeg lock file: ${lockPath}`)
  }
  const lock = parsed as Partial<FfmpegLock>
  if (typeof lock.version !== 'string' || typeof lock.sources !== 'object' || lock.sources === null) {
    throw new Error(`Invalid ffmpeg lock file: ${lockPath}`)
  }
  for (const key of ['ffmpeg', 'lame', 'libogg', 'libvorbis', 'opus'] as const) {
    if (lock.sources[key] === undefined) {
      throw new Error(`Invalid ffmpeg lock file: missing source ${key}`)
    }
  }
  if (typeof lock.targets !== 'object' || lock.targets === null) {
    throw new Error(`Invalid ffmpeg lock file: ${lockPath}`)
  }
  return lock as FfmpegLock
}

export function sha256Hex(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex')
}

export function verifySource(data: Uint8Array, expectedSha256: string): void {
  const actual = sha256Hex(data)
  if (actual !== expectedSha256.toLowerCase()) {
    throw new Error(`SHA-256 mismatch: expected ${expectedSha256}, got ${actual}`)
  }
}

function componentFlags(flag: string, names: string[]): string[] {
  return names.map((name) => `--enable-${flag}=${name}`)
}

export function ffmpegConfigureArgs(prefix: string, hostTriple: string): string[] {
  return [
    `--prefix=${prefix}`,
    `--cross-prefix=${hostTriple}-`,
    '--target-os=mingw32',
    '--arch=x86_64',
    '--enable-cross-compile',
    '--pkg-config=pkg-config',
    '--pkg-config-flags=--static',
    '--disable-shared',
    '--enable-static',
    '--enable-pic',
    '--disable-doc',
    '--disable-debug',
    '--disable-avdevice',
    '--disable-swscale',
    '--disable-programs',
    '--enable-ffmpeg',
    '--disable-ffprobe',
    '--disable-ffplay',
    '--disable-autodetect',
    '--disable-muxers',
    '--disable-demuxers',
    '--disable-zlib',
    '--disable-lzma',
    '--disable-bzlib',
    '--disable-iconv',
    '--disable-libxcb',
    '--disable-bsfs',
    '--disable-filters',
    '--disable-parsers',
    '--disable-indevs',
    '--disable-outdevs',
    '--disable-encoders',
    '--disable-decoders',
    '--disable-hwaccels',
    '--disable-nvenc',
    '--disable-videotoolbox',
    '--disable-audiotoolbox',
    '--disable-protocols',
    '--enable-schannel',
    '--enable-libmp3lame',
    '--enable-libopus',
    '--enable-libvorbis',
    ...componentFlags('protocol', FFMPEG_PROTOCOLS),
    ...componentFlags('demuxer', FFMPEG_DEMUXERS),
    ...componentFlags('decoder', FFMPEG_DECODERS),
    ...componentFlags('parser', FFMPEG_PARSERS),
    ...componentFlags('encoder', FFMPEG_ENCODERS),
    ...componentFlags('muxer', FFMPEG_MUXERS),
    ...componentFlags('filter', FFMPEG_FILTERS),
    '--enable-bsf=aac_adtstoasc',
    `--extra-cflags=-I${prefix}/include -static -static-libgcc -static-libstdc++`,
    `--extra-ldflags=-L${prefix}/lib -static -static-libgcc -static-libstdc++`,
  ]
}

export function libraryConfigureArgs(
  library: 'lame' | 'libogg' | 'libvorbis' | 'opus',
  prefix: string,
  hostTriple: string,
): string[] {
  const common = [`--prefix=${prefix}`, `--host=${hostTriple}`, '--enable-static', '--disable-shared']
  if (library === 'lame') {
    return [...common, '--disable-frontend', '--disable-gtktest']
  }
  if (library === 'libogg') {
    return [...common, '--disable-oggtest']
  }
  if (library === 'libvorbis') {
    return [
      ...common,
      '--disable-oggtest',
      `--with-ogg=${prefix}`,
      `--with-ogg-libraries=${prefix}/lib`,
      `--with-ogg-includes=${prefix}/include`,
    ]
  }
  return [...common, '--disable-doc', '--disable-extra-programs']
}

interface RunOptions {
  cwd?: string
  env?: NodeJS.ProcessEnv
}

function run(command: string, args: string[], options: RunOptions = {}): void {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    env: options.env,
    stdio: 'inherit',
  })
  if (result.error !== undefined) {
    throw result.error
  }
  if (result.status !== 0) {
    throw new Error(`Command failed (${String(result.status)}): ${command} ${args.join(' ')}`)
  }
}

async function downloadFile(url: string, destination: string): Promise<void> {
  const response = await fetch(url, { signal: AbortSignal.timeout(600_000) })
  if (!response.ok) {
    throw new Error(`Download failed (${response.status} ${response.statusText}): ${url}`)
  }
  mkdirSync(dirname(destination), { recursive: true })
  writeFileSync(destination, new Uint8Array(await response.arrayBuffer()))
}

async function fetchSource(
  name: keyof FfmpegLock['sources'],
  spec: FfmpegSourceSpec,
  cacheDir: string,
): Promise<string> {
  const archiveName = basename(new URL(spec.url).pathname)
  const archivePath = resolve(cacheDir, archiveName)
  if (!existsSync(archivePath)) {
    await downloadFile(spec.url, archivePath)
  }
  const data = new Uint8Array(readFileSync(archivePath))
  try {
    verifySource(data, spec.sha256)
  } catch (error) {
    rmSync(archivePath, { force: true })
    throw new Error(
      `Invalid cached archive for ${name}: ${error instanceof Error ? error.message : String(error)}`,
    )
  }
  return archivePath
}

function extractSource(archivePath: string, destination: string): void {
  rmSync(destination, { recursive: true, force: true })
  mkdirSync(destination, { recursive: true })
  run('tar', ['--strip-components=1', '-xf', archivePath, '-C', destination])
}

function toolchainEnv(hostTriple: string, prefix: string): NodeJS.ProcessEnv {
  const pkgConfigPath = join(prefix, 'lib', 'pkgconfig')
  return {
    ...process.env,
    CC: `${hostTriple}-gcc`,
    CXX: `${hostTriple}-g++`,
    AR: `${hostTriple}-ar`,
    RANLIB: `${hostTriple}-ranlib`,
    STRIP: `${hostTriple}-strip`,
    PKG_CONFIG_PATH: pkgConfigPath,
    PKG_CONFIG_LIBDIR: pkgConfigPath,
  }
}

function buildLibrary(
  name: 'lame' | 'libogg' | 'libvorbis' | 'opus',
  sourceDir: string,
  prefix: string,
  hostTriple: string,
): void {
  const env = toolchainEnv(hostTriple, prefix)
  run('bash', ['configure', ...libraryConfigureArgs(name, prefix, hostTriple)], {
    cwd: sourceDir,
    env,
  })
  const jobs = String(Math.max(1, availableParallelism()))
  run('make', [`-j${jobs}`], { cwd: sourceDir, env })
  run('make', ['install'], { cwd: sourceDir, env })
}

function writeLicenseFile(outDir: string, sourceRoot: string): string {
  const notices = [
    ['FFmpeg 9.1 (LGPLv2.1+, built without GPL components)', join(sourceRoot, 'ffmpeg', 'COPYING.LGPLv2.1')],
    ['LAME 3.100 (LGPLv2.0)', join(sourceRoot, 'lame', 'COPYING')],
    ['libogg 1.3.6 (BSD-3-Clause)', join(sourceRoot, 'libogg', 'COPYING')],
    ['libvorbis 1.3.7 (BSD-3-Clause)', join(sourceRoot, 'libvorbis', 'COPYING')],
    ['Opus 1.6 (BSD-3-Clause)', join(sourceRoot, 'opus', 'COPYING')],
  ] as const
  const parts = notices.map(([title, licensePath]) => {
    const text = readFileSync(licensePath, 'utf8')
    return `===== ${title} =====\n\n${text.trim()}\n`
  })
  const licensePath = join(outDir, 'ffmpeg-LICENSE.txt')
  mkdirSync(outDir, { recursive: true })
  writeFileSync(licensePath, `${parts.join('\n')}\n`)
  return licensePath
}

export async function buildFfmpeg(options: BuildOptions): Promise<BuiltFfmpeg> {
  const lock = loadLock(options.lockPath)
  const target = lock.targets[options.target]
  if (target === undefined) {
    throw new Error(`No FFmpeg build target configured for ${options.target}`)
  }

  const workDir = resolve(options.workDir)
  const outDir = resolve(options.outDir)
  const cacheDir = join(workDir, 'downloads')
  const sourceRoot = join(workDir, 'src')
  const prefix = join(workDir, 'prefix')

  const sourceKeys = ['ffmpeg', 'lame', 'libogg', 'libvorbis', 'opus'] as const
  const archives = new Map<keyof FfmpegLock['sources'], string>()
  for (const key of sourceKeys) {
    const archivePath = await fetchSource(key, lock.sources[key], cacheDir)
    archives.set(key, archivePath)
  }

  rmSync(sourceRoot, { recursive: true, force: true })
  rmSync(prefix, { recursive: true, force: true })
  mkdirSync(sourceRoot, { recursive: true })
  mkdirSync(prefix, { recursive: true })

  const extracted = new Map<keyof FfmpegLock['sources'], string>()
  for (const key of sourceKeys) {
    const destination = join(sourceRoot, key)
    const archivePath = archives.get(key)
    if (archivePath === undefined) {
      throw new Error(`Missing archive for ${key}`)
    }
    extractSource(archivePath, destination)
    extracted.set(key, destination)
  }

  const hostTriple = target.hostTriple
  const env = toolchainEnv(hostTriple, prefix)
  const jobs = String(Math.max(1, availableParallelism()))

  // Build audio libraries in dependency order (libogg before libvorbis).
  for (const key of ['libogg', 'libvorbis', 'opus', 'lame'] as const) {
    const sourceDir = extracted.get(key)
    if (sourceDir === undefined) {
      throw new Error(`Missing extracted source for ${key}`)
    }
    // Build the audio dependency in-source; autotools is reliable there on all runners.
    buildLibrary(key, sourceDir, prefix, hostTriple)
  }

  const ffmpegSource = extracted.get('ffmpeg')
  if (ffmpegSource === undefined) {
    throw new Error('Missing extracted source for ffmpeg')
  }
  try {
    run('bash', ['configure', ...ffmpegConfigureArgs(prefix, hostTriple)], {
      cwd: ffmpegSource,
      env,
    })
  } catch (error) {
    const configLog = join(ffmpegSource, 'ffbuild', 'config.log')
    if (existsSync(configLog)) {
      process.stderr.write(`${readFileSync(configLog, 'utf8').slice(-12000)}\n`)
    }
    throw error
  }
  run('make', [`-j${jobs}`], { cwd: ffmpegSource, env })
  run('make', ['install'], { cwd: ffmpegSource, env })

  const builtBinary = join(prefix, 'bin', 'ffmpeg.exe')
  if (!existsSync(builtBinary)) {
    throw new Error(`FFmpeg build did not produce ${builtBinary}`)
  }
  mkdirSync(outDir, { recursive: true })
  const binaryPath = join(outDir, `ffmpeg-${options.target}.exe`)
  writeFileSync(binaryPath, readFileSync(builtBinary))
  run(`${hostTriple}-strip`, ['--strip-all', binaryPath])
  const licensePath = writeLicenseFile(outDir, sourceRoot)
  return { binaryPath, licensePath }
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2))
  const built = await buildFfmpeg(options)
  const size = readFileSync(built.binaryPath).length
  process.stdout.write(`ffmpeg binary: ${built.binaryPath} (${size} bytes)\n`)
  process.stdout.write(`ffmpeg license: ${built.licensePath}\n`)
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
    process.exitCode = 1
  })
}
