# Fase 5 — `radio-ingest` (sandbox, watchdogs, FFmpeg essentials, pipeline y recuperación)

> **Ubicación en el plan:** `05-radio-ingest.md` (6 de 17) · **Tareas:** 17 (F5-01 – F5-17).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/05-radio-ingest.md`.

- [ ] **[F5-01]** Implementar protocolo IPC local estructurado (JSON Lines por stdio) del sidecar
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/protocol.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest --path crates/radio-core`
  - **Depende de:** F1-03, F2-12
  - **Detalle:** Mensajes `IngestCommand { Import(IngestRequest), Pause, Resume, Force, Cancel, Shutdown }` y eventos `IngestEvent { Ready { version }, Progress { job_id, stage, percent }, StateChanged { job_id, from, to }, Completed { media_id }, Error { job_id, code, message } }`; framing JSONL con límite de línea (1 MiB) y validación; `handshake()` al iniciar.
  - **Aceptación / Test:** Round-trip serde; test de líneas truncadas/gigantes devuelven error controlado.

- [ ] **[F5-02]** Implementar CLI de `radio-ingest` con `clap` y todos los flags del sandbox
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/cli.rs`, `crates/radio-ingest/src/main.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest --features clap/derive` (o `clap` ya añadido en F1-03 con derive; verificar) · `cargo add -p radio-ingest tracing tracing-subscriber --features tracing-subscriber/env-filter`
  - **Depende de:** F5-01
  - **Detalle:** Modos: `--ipc` (stdio JSONL, por defecto cuando lo lanza src-tauri), one-shot `--input ... --metadata-db ... --vault ... --key-env ...` (VS y tests); flags `--ffmpeg-path`, `--low-priority`, `--memory-limit-mb`, `--time-limit-sec`, `--cpu-idle-threshold`, `--max-retries`, `--version`, `--log-file`. Logs de tracing a stderr (nunca stdout en modo IPC).
  - **Aceptación / Test:** `radio-ingest --help` y `--version` en CI; parseo estricto de flags inválidos.

- [ ] **[F5-03]** Implementar prioridad baja del proceso en el SO (portable con `#[cfg]`)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/sandbox/priority.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest --target 'cfg(windows)' windows-sys --features Win32_System_Threading,Win32_Foundation` · dependencias unix con `libc` (`cargo add -p radio-ingest --target 'cfg(unix)' libc`)
  - **Depende de:** F5-02
  - **Detalle:** `apply_low_priority(level: Idle|BelowNormal)`: Windows `SetPriorityClass(GetCurrentProcess(), IDLE_PRIORITY_CLASS|BELOW_NORMAL_PRIORITY_CLASS)`; Unix `setpriority(PRIO_PROCESS, 0, 19)`; errores no fatales (solo warning). Feature flag de Cargo no necesaria.
  - **Aceptación / Test:** Test unitario de mapeo de enum; en CI Windows se ejecuta `apply_low_priority` y verifica `GetPriorityClass` devuelve el esperado.

- [ ] **[F5-04]** Implementar *watchdog* de memoria RAM del sidecar
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/sandbox/watchdog.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest sysinfo`
  - **Depende de:** F5-02
  - **Detalle:** Hilo watchdog que cada 250 ms consulta RSS propio (`sysinfo`); si supera `--memory-limit-mb`, cancela el job en curso (atómico cooperativo), emite `Error { code: "memory_limit" }` y termina con código específico; nunca deja chunks parciales (F5-13).
  - **Aceptación / Test:** Test con límite diminuto (p. ej. 64 MB + job que reserva memoria simulada por encima) aborta con código tipado en < 2 s.

- [ ] **[F5-05]** Implementar *watchdog* de tiempo por trabajo con cancelación cooperativa
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/sandbox/deadline.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-02
  - **Detalle:** `Deadline` con `Instant` límite y `CancellationToken` (AtomicBool + checkpoints entre etapas y dentro de bucles de decode/encode); al expirar emite `Error { code: "time_limit" }`; checkpoints en `radio-dsp`/pipeline.
  - **Aceptación / Test:** Test simulado con deadline 100 ms y job con `sleep` entre checkpoints cancela y limpia estado.

- [ ] **[F5-06]** Implementar gating de CPU inactiva y control manual pause/resume/force
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/sandbox/cpu_gate.rs`
  - **Comando CLI (si aplica):** `N/A` (usa `sysinfo` de F5-04)
  - **Depende de:** F5-05
  - **Detalle:** `CpuGate` monitoriza CPU global (`sysinfo` refresco 1 s) y solo permite iniciar la fase DSP pesada si `cpu_usage_pct < umbral` (default 40 %), o si hay `Force` manual; `Paused`/`Resumed` por IPC; máquina de estados testable con provider `CpuSampler` inyectado.
  - **Aceptación / Test:** Tests con sampler fake: por encima del umbral permanece en `PendingCpu`; `Force` lo salta; `Pause`/`Resume` alternan correctamente.

- [ ] **[F5-07]** Integrar FFmpeg essentials como sidecar invocado solo por `radio-ingest`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/ffmpeg.rs`
  - **Comando CLI (si aplica):** `N/A` (binario provisto por `--ffmpeg-path` o resuelto en la misma carpeta del ejecutable)
  - **Depende de:** F5-02, F0-20
  - **Detalle:** `FfmpegRunner` con `probe(path) -> ProbeInfo`, `decode_to_pcm_f32(path, target_rate) -> impl Iterator<Item = Result<Vec<f32>>>`, `encode(pcm_reader, format_args, output_sink)`; args `-hide_banner -nostdin -loglevel error`, `-f f32le` para PCM crudo; parseo de stderr para errores; test con proceso fake (script/binario de prueba) y en CI con el FFmpeg real descargado.
  - **Aceptación / Test:** Test CI (con FFmpeg descargado) decodifica MP3/OGG/Opus a PCM y codifica MP3/Opus/AAC (verificando con `symphonia`/FFmpeg que el resultado es válido).

- [ ] **[F5-08]** Implementar abstracción de decodificación nativa (`symphonia`) con fallback FFmpeg
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/decode.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-07
  - **Detalle:** Trait `IngestDecoder { fn decode(path, target_rate) -> Result<AudioBuffer> }`; `SymphoniaDecoder` (WAV/PCM, FLAC, MP3, AAC LC/M4A, Vorbis/OGG) → si formato desconocido o no soportado (p. ej. Opus) hace fallback a `FfmpegDecoder`; reporta `decoder_used`.
  - **Aceptación / Test:** Fixtures WAV/FLAC/MP3/OGG/Opus/M4A decodificados correctamente; verificar que Opus usa FFmpeg.

- [ ] **[F5-09]** Implementar codificación por perfil de códec interno (≥ 8 perfiles)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/encode.rs`
  - **Comando CLI (si aplica):** `N/A` (usa FFmpeg de F5-07 y `hound` para WAV PCM)
  - **Depende de:** F5-08, F2-03
  - **Detalle:** `encode_for_profile(buffer, profile) -> EncodedStream`: WAV PCM 16/24-bit nativo (`hound`), resto vía FFmpeg con args por perfil (FLAC lossless, Opus 256/160/96, OGG Vorbis, AAC 256 m4a, MP3 320, MP3 192); salida en streaming (chunks) o buffer temporal controlado por límite.
  - **Aceptación / Test:** Round-trip encode→decode para cada uno de los ≥ 8 perfiles en CI; duración preservada ±1 frame; parámetros (bitrate) visibles vía `probe`.

- [ ] **[F5-10]** Implementar extracción de metadatos, carátula y miniatura optimizada
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/metadata.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest lofty` · `cargo add -p radio-ingest image --no-default-features --features jpeg,png,webp`
  - **Depende de:** F5-02
  - **Detalle:** `extract_metadata(path) -> NormalizedMetadata { title, artist, album, year, genre, comments }` (fallback a nombre de archivo); `extract_cover(path) -> Option<OptimizedCover { mime, width, height, bytes, hash }>`: redimensiona máx. 512 px lado mayor, recomprime JPEG calidad ~82 (o WebP), calcula hash BLAKE3 para dedupe; imágenes corruptas → `None` con warning.
  - **Aceptación / Test:** Fixtures con tags y cover embebido; cover faltante → `None`; dimensiones de salida ≤ 512 px; hash estable.

- [ ] **[F5-11]** Implementar orquestador de jobs de importación (pipeline completo end-to-end)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/job.rs`, `crates/radio-ingest/src/lib.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest --path crates/radio-db` · `cargo add -p radio-ingest --path crates/radio-dsp`
  - **Depende de:** F5-04, F5-05, F5-06, F5-08, F5-09, F5-10, F3-13, F3-17, F4-16
  - **Detalle:** `run_import(request, ctx)`: dedupe check (F3-15) → decode → validación/receta DSP (`radio-dsp` con `ComputeBackend` seleccionado) → waveform SVG + marcadores + loudness + bpm/key/fingerprint → encode por perfil asignado (categoría/request) → chunking BLAKE3 → `store_media_atomic` → `Valid`; emite `Progress` por etapa; cancela limpiamente en cualquier punto.
  - **Aceptación / Test:** Integración WAV/MP3 fixture → DB cifrada con estado `Valid`, covers/waveform/marcadores persistidos y eventos de progreso monótonos.

- [ ] **[F5-12]** Implementar máquina de estados de trabajo, reintentos y cuarentena
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/job_state.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-11, F2-12
  - **Detalle:** Persistir `ingest_jobs` en cada transición; `Processing → Retrying` automático hasta `max_retries` (default 2); agotados → `Failed`; tras purga por corrupción → `NeedsReimport`; opción de `Quarantined` manual; `last_error` legible y código tipado.
  - **Aceptación / Test:** Test con fallo inyectado en encode: 2 reintentos contados, estado final `Failed`; con éxito al segundo intento → `Valid`; sin chunks residuales.

- [ ] **[F5-13]** Implementar recuperación tras *crash* del sidecar (journal y reconciliación al arrancar)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/recovery.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-12, F3-14
  - **Detalle:** Al arrancar `radio-ingest`: leer `ingest_jobs` en `Processing`/`Retrying`; si existen chunks huérfanos parciales (sin fila `Valid`/revisión vigente) purgarlos; reencolar (`Pending`) o marcar `Failed` según política de reintentos; nunca dejar medios a medio escribir visibles.
  - **Aceptación / Test:** Test que mata el job a mitad (simulado con estado persistido + chunks parciales) y verifica reconciliación en el siguiente arranque.

- [ ] **[F5-14]** Implementar resolución de duplicados en ingesta (`omit` vs `replace` con nuevo preset DSP)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/dedupe.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-15, F5-11
  - **Detalle:** Antes de procesar calcula `blake3_file` de la fuente y consulta `find_by_file_hash`; según `DuplicatePolicy` de la petición/ajustes: `Omit` → evento `Completed { skipped: true }` con id existente; `ReplaceWithPreset { preset_id }` → re-ejecuta pipeline con ese preset y guarda nueva revisión.
  - **Aceptación / Test:** Test duplicado en ambos modos; en `Omit` no se escribe en bóveda; en `Replace` cambia `codec_profile_id`/`preset` y `revision` aumenta.

- [ ] **[F5-15]** Aplicar preset por categoría y overrides por petición
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/presets.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-20, F5-11, F3-19
  - **Detalle:** Resolver receta: `request.recipe_override` > `category.dsp_preset_id` > preset por defecto de música; resolver perfil de códec: `request.codec_profile_override` > `category.codec_profile_id` > default del sistema; recetas cargadas desde `dsp_presets` (DB) o fallback embebido.
  - **Aceptación / Test:** Tests de precedencia de overrides y de selección por categoría.

- [ ] **[F5-16]** Pruebas de integración del sandbox como proceso real (spawn, IPC JSONL, prioridad y shutdown)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/tests/process_ipc.rs`
  - **Comando CLI (si aplica):** `cargo build -p radio-ingest` (nextest usa `CARGO_BIN_EXE_radio-ingest`)
  - **Depende de:** F5-03, F5-06, F5-13
  - **Detalle:** Spawn del binario `radio-ingest --ipc ...` con DB/vault temporales: handshake `Ready`, enviar `Import`, recibir `Progress`/`Completed`, enviar `Shutdown` y verificar salida limpia código 0; verificar prioridad baja aplicada.
  - **Aceptación / Test:** Test pasa en `windows-latest` sin ventana; segunda prueba con `Cancel` a mitad deja DB consistente.

- [ ] **[F5-17]** Prueba de memoria en streaming para pistas largas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/tests/long_track_memory.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest --dev tempfile`
  - **Depende de:** F5-11, F5-04
  - **Detalle:** Generar/ingestar una pista larga sintética (p. ej. WAV 30–60 min generado por streaming a disco) y verificar que el pico de RSS del proceso no crece linealmente con la duración (umbral configurable, p. ej. < 1,5× el tamaño de un chunk + buffers DSP); validar con `sysinfo` sobre proceso hijo.
  - **Aceptación / Test:** Test pasa en CI con umbral documentado; si se detecta regresión de memoria, falla con diagnóstico claro.
