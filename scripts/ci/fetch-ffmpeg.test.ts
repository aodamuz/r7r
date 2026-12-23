import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ffmpegConfigureArgs,
  libraryConfigureArgs,
  loadLock,
  parseArgs,
  sha256Hex,
  verifySource,
} from './fetch-ffmpeg'

const encode = (value: string): Uint8Array => new TextEncoder().encode(value)

describe('fetch-ffmpeg / build-ffmpeg', () => {
  it('computes the known sha256 digest', () => {
    expect(sha256Hex(encode('abc'))).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('rejects a source archive whose digest does not match', () => {
    expect(() => verifySource(encode('tampered'), '0'.repeat(64))).toThrow(/SHA-256 mismatch/)
  })

  it('parses cli arguments and requires --target', () => {
    const options = parseArgs([
      '--target',
      'x86_64-pc-windows-msvc',
      '--work-dir',
      'tmp/work',
      '--out-dir',
      'tmp/out',
    ])
    expect(options.target).toBe('x86_64-pc-windows-msvc')
    expect(options.workDir).toBe('tmp/work')
    expect(options.outDir).toBe('tmp/out')
    expect(() => parseArgs([])).toThrow(/--target/)
    expect(() => parseArgs(['--bogus'])).toThrow(/Unknown argument/)
  })

  it('pins verifiable sources and the windows target in the lock file', () => {
    const lock = loadLock(join(import.meta.dirname, 'ffmpeg.lock.json'))
    expect(lock.version).toBe('9.1')
    const sourceNames = ['ffmpeg', 'lame', 'libogg', 'libvorbis', 'opus'] as const
    for (const name of sourceNames) {
      const spec = lock.sources[name]
      expect(spec.url.startsWith('https://')).toBe(true)
      expect(spec.sha256).toMatch(/^[0-9a-f]{64}$/)
    }
    expect(lock.sources.ffmpeg.url).toContain('/ffmpeg-9.1.tar.xz')
    expect(lock.targets['x86_64-pc-windows-msvc']?.hostTriple).toBe('x86_64-w64-mingw32')
  })

  it('configures an audio-only FFmpeg with required codecs, network and filters', () => {
    const args = ffmpegConfigureArgs('/opt/ffmpeg', 'x86_64-w64-mingw32')
    for (const required of [
      '--enable-cross-compile',
      '--target-os=mingw32',
      '--prefix=/opt/ffmpeg',
      '--cross-prefix=x86_64-w64-mingw32-',
      '--pkg-config=pkg-config',
      '--pkg-config-flags=--static',
      '--disable-swscale',
      '--disable-ffprobe',
      '--disable-autodetect',
      '--enable-schannel',
      '--enable-libmp3lame',
      '--enable-libopus',
      '--enable-libvorbis',
      '--enable-encoder=libmp3lame',
      '--enable-encoder=libopus',
      '--enable-encoder=libvorbis',
      '--enable-protocol=https',
      '--enable-protocol=http',
      '--enable-demuxer=pcm_s16le',
      '--enable-muxer=null',
      '--enable-filter=loudnorm',
      '--enable-filter=aresample',
      '--enable-bsf=aac_adtstoasc',
    ]) {
      expect(args).toContain(required)
    }
    expect(args).not.toContain('--disable-network')
    expect(args).not.toContain('--enable-gpl')
    expect(args.join(' ')).not.toMatch(/libx264|libx265|libaom|libvpx/)
    expect(args).toContain(
      '--extra-cflags=-I/opt/ffmpeg/include -static -static-libgcc -static-libstdc++',
    )
    expect(args).toContain(
      '--extra-ldflags=-L/opt/ffmpeg/lib -static -static-libgcc -static-libstdc++',
    )
  })

  it('configures static audio libraries for the cross toolchain', () => {
    const args = libraryConfigureArgs('libvorbis', '/opt/ffmpeg', 'x86_64-w64-mingw32')
    expect(args).toContain('--enable-static')
    expect(args).toContain('--disable-shared')
    expect(args).toContain('--host=x86_64-w64-mingw32')
    expect(args).toContain('--with-ogg=/opt/ffmpeg')
    expect(libraryConfigureArgs('lame', '/opt/ffmpeg', 'x86_64-w64-mingw32')).toContain(
      '--disable-frontend',
    )
    expect(libraryConfigureArgs('opus', '/opt/ffmpeg', 'x86_64-w64-mingw32')).toContain(
      '--disable-extra-programs',
    )
  })
})
