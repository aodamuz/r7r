# Plan R7R — Arquitectura, flujos y fases

> **Consulta bajo demanda.** No leer completo salvo que la tarea requiera el mapa, el flujo o la tabla de fases. El plan de ejecución está dividido por concepto en `docs/todos/`, `docs/CURRENT.md` y `docs/done/`.

## 1. Resumen ejecutivo y mapa de arquitectura

### 1.1 Mapa lógico (ASCII)

```
┌──────────────────────────── FRONTEND · pnpm monorepo · TS estricto ─────────────────────────────┐
│ apps/desktop  (Preact + Vite + Tailwind v4 + Zustand + <canvas>)                                 │
│   └─ consume: packages/block-*  ──►  packages/ui-*  ──►  packages/shared-*                        │
│        shared-ipc (invoke/listen tipado) · shared-store (Zustand vanilla + hook Preact)          │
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
                                  │ radio-ingest (bin) ────────┼────────►│ ffmpeg essentials (bin)     │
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

### 1.2 Flujos principales

- **Audio en vivo:** `radio-scheduler`/UI → comandos por canal lock-free → hilo de control de `radio-audio` → callback (sin I/O, sin locks, sin allocs) → bus Main → limitador brickwall → salida física/red.
- **Ingesta:** UI/IPC → `src-tauri` supervisa sidecar `radio-ingest` → decode (symphonia/FFmpeg) → DSP (`radio-dsp`) → encode por perfil → chunks + BLAKE3 → `radio-db` (escritura atómica) → estado `valid`/`retrying`/`failed`/`quarantined`/`needs_reimport`.
- **Control:** todo comando/evento pasa por `radio-api`; Tauri IPC y (opcional, desactivado por defecto, con token) WebSocket/HTTP local consumen exactamente el mismo contrato.
- **Movimiento en UI:** datos de medidores llegan por snapshot SPSC/eventos → `shared-store` (sin re-render por frame) → `shared-canvas` dibuja en un único bucle `requestAnimationFrame` con escala `devicePixelRatio` y respeto a `prefers-reduced-motion`.

### 1.3 Fases y carga de tareas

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
