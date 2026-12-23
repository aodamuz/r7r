# R7R — Arquitectura base

> Documento vivo de la arquitectura. Replica el mapa y los flujos de
> `docs/plan/arquitectura.md` y enlaza las decisiones registradas en ADRs.

## Mapa lógico

```
┌──────────────────────────── FRONTEND · pnpm monorepo · TS estricto ─────────────────────────────┐
│ raíz (src/ + packages/*)  (Preact + Vite + Tailwind v4 + Preact Signals + <canvas>)             │
│   └─ consume: packages/block-*  ──►  packages/ui-*  ──►  packages/shared-*                        │
│        shared-ipc (invoke/listen tipado) · shared-store (Preact Signals: signal/computed + hooks) │
│        shared-canvas (rAF único + DPR + prefers-reduced-motion) · shared-types (ts-rs golden)    │
│        todo movimiento: VU/Peak/LUFS, playhead, espectro → <canvas> ; forma de onda → SVG estático│
└───────────────────────────────────────────────┬──────────────────────────────────────────────────┘
                                                │ Tauri IPC (commands/events)         ┄┄ opcional ┄┄┐
                                                │                                     WS/HTTP local + token (off por defecto)
┌───────────────────────────────────────────────▼──────────────────────────────────────────────────┐
│ src-tauri  (host Tauri v2 · supervisa sidecar · lifecycle · recovery · capabilities)             │
│   └─ radio-api  (RadioService: contrato unificado · ts-rs → packages/shared-types/src/generated)  │
│        ├─ radio-scheduler ──► reloj exacto · publicidad · rotación · "dar la hora" (+TTS trait)   │
│        ├─ radio-audio ──────► N voces ─► buses (Main/PFL/Monitor/Aux) ─► limitador brickwall      │
│        │      lectura híbrida: <5 min PCM f32 RAM │ ≥5 min streaming chunks → ring buffer        │
│        │      salidas: WASAPI (asio feature opt-in) · Icecast/Shoutcast · Mic · Web · Aircheck    │
│        ├─ radio-dsp  (LUFS/TP/compresor/limitador/HPF/silencios/mix points/BPM/tono/fingerprint)  │
│        │      ComputeBackend: CPU SIMD (wide) │ GPU opcional (wgpu) con micro-benchmark + fallback│
│        └─ radio-db  (SQLCipher)  ◄── radio-core (tipos, configs, traits StorageRepository/Compute)│
└───────────────────────────────────────────────┬──────────────────────────────────────────────────┘
                                                │ sidecar aislado (stdio JSONL + watchdog RAM/tiempo + prioridad baja + gate CPU)
                                  ┌─────────────▼──────────────┐         ┌─────────────────────────────┐
                                  │ radio-ingest (bin) ────────┼────────►│ ffmpeg audio-only (bin)     │
                                  │ decode/encode/DSP/chunks   │         │ solo invocado por ingest    │
                                  └─────────────┬──────────────┘         └─────────────────────────────┘
                                                ▼
        ┌───────────────────────────────┐      ┌────────────────────────────────────────────────────┐
        │ metadata.db (SQLCipher)       │      │ vault_0001.db … vault_NNNN.db (SQLCipher)          │
        │ media, marcadores, waveforms, │      │ chunks(hash BLAKE3, chunk_index) alineados a        │
        │ recetas DSP, parrilla, ads,   │      │ PRAGMA page_size · partición por tamaño máximo      │
        │ huella, estado, As-Run Log    │      │ verificación BLAKE3 → corrupto = purga + reimportar │
        └───────────────────────────────┘      └────────────────────────────────────────────────────┘
```

## Flujos principales

- **Audio en vivo:** `radio-scheduler`/UI → comandos por canal lock-free → hilo de control de
  `radio-audio` → callback (sin I/O, sin locks, sin allocs) → bus Main → limitador brickwall →
  salida física/red.
- **Ingesta:** UI/IPC → `src-tauri` supervisa sidecar `radio-ingest` → decode
  (symphonia/FFmpeg) → DSP (`radio-dsp`) → encode por perfil → chunks + BLAKE3 → `radio-db`
  (escritura atómica) → estado `valid`/`retrying`/`failed`/`quarantined`/`needs_reimport`.
- **Control:** todo comando/evento pasa por `radio-api`; Tauri IPC y (opcional, desactivado por
  defecto, con token) WebSocket/HTTP local consumen exactamente el mismo contrato.
- **Movimiento en UI:** datos de medidores llegan por snapshot SPSC/eventos → `shared-store` (sin
  re-render por frame) → `shared-canvas` dibuja en un único bucle `requestAnimationFrame` con
  escala `devicePixelRatio` y respeto a `prefers-reduced-motion`.

## Fases

| # | Fase | Ámbito | Tareas |
|---|------|--------|--------|
| 0 | Cimientos CLI, workspaces, CI `tauri-action`, gate de tests, licencias | Rust/TS/CSS/CI | 28 |
| 1 | Vertical slice mínimo extremo a extremo | Rust/TS/CI | 12 |
| 2 | `radio-core` (dominio, configuraciones, traits) | Rust | 15 |
| 3 | `radio-db` (SQLCipher, llaves, bóvedas, integridad, As-Run) | Rust | 23 |
| 4 | `radio-dsp` (DSP puro, waveform SVG, fingerprint, wgpu) | Rust | 22 |
| 5 | `radio-ingest` (sandbox, watchdogs, FFmpeg, pipeline) | Rust | 17 |
| 6 | `radio-audio` (motor tiempo real, buses, hot-plug, ASIO) | Rust | 23 |
| 7 | Servicios broadcast y red (Icecast, mic, monitor web, aircheck) | Rust | 9 |
| 8 | Continuidad 24/7 (logs, silencio muerto, recuperación, As-Run) | Rust | 7 |
| 9 | `radio-scheduler` (reloj, publicidad, rotación, la hora) | Rust | 9 |
| 10 | `radio-api` + integración `src-tauri` | Rust | 14 |
| 11 | Suite integral de pruebas Rust y verificación en CI | Rust/CI | 12 |
| 12 | Frontend: auditoría `design.jpg`, `styles.css`, config estricta | TS/CSS/CI | 15 |
| 13 | Paquetes compartidos `packages/shared-*` | TS | 16 |
| 14 | Componentes atómicos `packages/ui-*` | TS | 26 |
| 15 | Bloques funcionales `packages/block-*` + integración app | TS | 21 |
| 16 | Empaquetado final, release, docs y activación multiplataforma | CI/Docs | 14 |

## Decisiones de arquitectura (ADR)

- [ADR 0001 — CLI-first](adr/0001-cli-first.md): toda creación/instalación pasa por el CLI oficial.
- ADR 0002 — SQLCipher en Windows (pendiente, F0-24): validación temprana de
  `rusqlite` con SQLCipher + OpenSSL vendored.
- [ADR 0003 — Códecs: symphonia + FFmpeg](adr/0003-codecs-symphonia-ffmpeg.md): decodificación
  nativa primero, FFmpeg aislado en el sidecar `radio-ingest`.
- [ADR 0004 — Almacenamiento de estado](adr/0004-state-storage.md): layout de datos
  (`metadata.db`, `vault_NNNN.db`, `covers/`, `logs/`).
- [ADR 0005 — Feature `asio` opt-in](adr/0005-asio.md): SDK propietario fuera del repo público.

## Cimientos actuales (Fase 0)

- `src-tauri/Cargo.toml`: package `radio-desktop` y workspace con `resolver = "3"` y `members = ["crates/*"]` (todo Cargo vive en `src-tauri/`).
- `src-tauri/crates/`: `radio-core`, `radio-db`, `radio-dsp`, `radio-audio`, `radio-scheduler`,
  `radio-api` (lib), `radio-ingest` y `radio-cli` (bin).
- Frontend en la raíz: Vite 8 + Preact + Tailwind CSS v4 + Preact Signals + Vitest (`src/`, `packages/*`, `vite.config.ts`, `vitest.config.ts`); `src-tauri`: host Tauri v2 (`radio-desktop`).
- `src-tauri/.config/nextest.toml` (perfil `ci` con JUnit en `src-tauri/target/nextest/ci/junit.xml`).
- `scripts/ci/fetch-ffmpeg.ts` + `ffmpeg.lock.json`: compila en CI el sidecar FFmpeg audio-first offline (LGPL, sin red) a partir de fuentes fijadas por SHA-256 (FFmpeg 9.1, LAME, libogg, libvorbis, Opus), con soporte de audio, portadas/imágenes, metadatos y waveform/espectro.
- `scripts/ci/failure-report.ts`: diagnóstico automático de fallos de CI.
