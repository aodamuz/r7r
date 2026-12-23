# ADR 0003 — Códecs: symphonia nativo + FFmpeg solo desde `radio-ingest`

- **Estado:** Aceptado
- **Fecha:** 2026-12-22
- **Ámbito:** `radio-dsp`, `radio-ingest`, `radio-audio`

## Contexto

R7R debe decodificar audio local sin interrumpir la reproducción al aire y sin
dependencias de runtime externas. Se necesita soporte amplio de formatos (AAC, MP3,
FLAC, WAV, OGG/Vorbis, MP4/M4A, PCM, ADPCM) y, además, ciertos formatos que symphonia
no cubre (Opus).

## Decisión

1. **Decodificación nativa primero:** `radio-dsp` usa `symphonia` con las features
   `aac,mp3,flac,wav,ogg,vorbis,isomp4,pcm,adpcm` para decodificar en proceso.
2. **FFmpeg aislado en el sidecar:** el binario `ffmpeg` audio-only (LGPL, sin
   códecs de vídeo) se empaqueta como `externalBin` y **solo** lo invoca
   `radio-ingest` (proceso aparte, stdio JSONL, watchdogs de RAM/tiempo, prioridad
   baja). Nunca se enlaza ni se carga en el proceso de `radio-audio`.
3. **Fallback de decode Opus:** symphonia no soporta Opus; cuando el formato no es
   decodificable por symphonia se delega en `radio-ingest` → FFmpeg.

## Consecuencias

- El callback de audio en tiempo real nunca depende de FFmpeg: trabaja sobre PCM/chunks
  ya ingeridos.
- symphonia no soporta Opus: queda documentado y cubierto por el fallback en F6-07.
- El binario FFmpeg se compila en CI (job `build-ffmpeg`, runner `ubuntu-24.04` con
  mingw-w64) a partir de fuentes fijadas por URL + SHA-256 en
  `scripts/ci/ffmpeg.lock.json`: FFmpeg 9.1 (LGPLv2.1+, sin `--enable-gpl`), LAME
  3.100, libogg 1.3.6, libvorbis 1.3.7 y Opus 1.6. El build es audio-first y offline
  (`--disable-everything --disable-network`, protocolos solo `file`/`pipe`, sin códecs
  de vídeo ni x264/x265/aom/vpx): audio, imágenes para portadas (`mjpeg`/`png`/`webp`/`bmp`
  decode; `mjpeg`/`png` encode), metadatos `ffmetadata`, `ffprobe`, `swscale` y
  filtros `aresample`/`loudnorm`/`dynaudnorm`/`showwavespic`/`showspectrumpic`/`scale`.
  Se publica como artefacto y se verifica en Windows con transcodificaciones reales
  MP3, Opus, Vorbis, AAC y FLAC y render de waveform. El binario resultante pesa
  ~9,14 MB frente a los ~105 MB del build GyanD essentials (~91 % menos).
- La validación temprana de symphonia se hace en F0-25 (`radio-dsp`).
