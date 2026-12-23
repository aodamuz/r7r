import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { basename, delimiter, dirname, join, resolve } from 'node:path'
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

// Audio-first configure researched for R7R: audio decode/encode plus the
// metadata and image pieces needed for cover art and waveform/spectrum output.
// FFmpeg 9.1 notes: the raw image pipe demuxer is named `image_png_pipe` in
// configure, and the legacy `mp3_header_decompress` BSF no longer exists.
const FFMPEG_ENABLE_DECODERS =
  'mp3*,aac*,flac,alac,vorbis,opus,pcm*,ac3,eac3,wavpack,wmav1,wmav2,mjpeg,png,webp,bmp'
const FFMPEG_ENABLE_ENCODERS = 'aac,flac,alac,pcm*,libmp3lame,libopus,libvorbis,mjpeg,png'
const FFMPEG_ENABLE_PARSERS = 'aac,flac,mpegaudio,opus,vorbis,mjpeg,png'
const FFMPEG_ENABLE_DEMUXERS =
  'mp3,aac,flac,ogg,matroska,mov,wav,aiff,caf,asf,ffmetadata,image2,mjpeg,image_png_pipe'
const FFMPEG_ENABLE_MUXERS =
  'mp3,adts,flac,ogg,opus,matroska,mp4,ipod,wav,aiff,caf,ffmetadata,image2,mjpeg,null'
const FFMPEG_ENABLE_BSFS = 'aac_adtstoasc'
const FFMPEG_ENABLE_FILTERS =
  'aresample,aformat,anull,atrim,afade,volume,loudnorm,dynaudnorm,pan,channelmap,channelsplit,amerge,showwavespic,showspectrumpic,scale,format,null'
const FFMPEG_ENABLE_PROTOCOLS = 'file,pipe'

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
    '--disable-everything',
    '--disable-doc',
    '--disable-debug',
    '--disable-network',
    '--disable-autodetect',
    '--disable-programs',
    '--enable-ffmpeg',
    '--enable-ffprobe',
    '--disable-ffplay',
    '--enable-swresample',
    '--enable-swscale',
    '--enable-avfilter',
    '--enable-zlib',
    '--enable-iconv',
    '--enable-libmp3lame',
    '--enable-libopus',
    '--enable-libvorbis',
    `--enable-protocol=${FFMPEG_ENABLE_PROTOCOLS}`,
    `--enable-decoder=${FFMPEG_ENABLE_DECODERS}`,
    `--enable-encoder=${FFMPEG_ENABLE_ENCODERS}`,
    `--enable-parser=${FFMPEG_ENABLE_PARSERS}`,
    `--enable-demuxer=${FFMPEG_ENABLE_DEMUXERS}`,
    `--enable-muxer=${FFMPEG_ENABLE_MUXERS}`,
    `--enable-bsf=${FFMPEG_ENABLE_BSFS}`,
    `--enable-filter=${FFMPEG_ENABLE_FILTERS}`,
    '--extra-libs=-liconv',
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
  const pkgConfigPath = [join(prefix, 'lib', 'pkgconfig'), `/usr/${hostTriple}/lib/pkgconfig`].join(delimiter)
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
