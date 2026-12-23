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
2. **FFmpeg aislado en el sidecar:** el binario `ffmpeg` essentials se empaqueta como
   `externalBin` y **solo** lo invoca `radio-ingest` (proceso aparte, stdio JSONL,
   watchdogs de RAM/tiempo, prioridad baja). Nunca se enlaza ni se carga en el proceso
   de `radio-audio`.
3. **Fallback de decode Opus:** symphonia no soporta Opus; cuando el formato no es
   decodificable por symphonia se delega en `radio-ingest` → FFmpeg.

## Consecuencias

- El callback de audio en tiempo real nunca depende de FFmpeg: trabaja sobre PCM/chunks
  ya ingeridos.
- symphonia no soporta Opus: queda documentado y cubierto por el fallback en F6-07.
- El binario FFmpeg se fija por URL + SHA-256 en `scripts/ci/ffmpeg.lock.json`
  (GyanD/codexffmpeg 9.1 essentials, build GPLv3) y se instala como sidecar separado.
- La validación temprana de symphonia se hace en F0-25 (`radio-dsp`).
