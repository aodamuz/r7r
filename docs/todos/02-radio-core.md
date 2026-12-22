# Fase 2 — `radio-core` (dominio, configuraciones y traits)

> **Ubicación en el plan:** `02-radio-core.md` (3 de 17) · **Tareas:** 15 (F2-01 – F2-15).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/02-radio-core.md`.

- [ ] **[F2-01]** Modelar errores de dominio (`RadioError` + `RadioResult`)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/error.rs`, `crates/radio-core/src/lib.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core thiserror serde --features serde/derive`
  - **Depende de:** F0-05
  - **Detalle:** Enum de errores por subsistema (Storage, Keyring, Crypto, Ingest, Decode, Encode, Audio, Device, Network, Scheduler, Api, Config) con códigos serializables para IPC; `From` impls necesarias; prohibido `unwrap()` en APIs públicas.
  - **Aceptación / Test:** Tests de `Display`, serialización JSON y conversión a código de error estable.

- [ ] **[F2-02]** Modelar categorías (8 predefinidas + personalizadas)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/category.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core uuid --features v4,serde` · `cargo add -p radio-core time --features serde,formatting,parsing`
  - **Depende de:** F2-01
  - **Detalle:** Enum `CategoryKind { Music, Ads, Jingles, Effects, HourClips, Programs, LiveSources, Custom }` con `Category { id, name, kind, dsp_preset_id, codec_profile_id, color_token }`; helpers `predefined()` con las 8 categorías del diseño; validación de nombres no vacíos.
  - **Aceptación / Test:** Test: 8 categorías predefinidas, unicidad de `kind`, round-trip serde.

- [ ] **[F2-03]** Definir perfiles de códec internos (≥ 8 perfiles) con identificadores estables
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/codec.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-01
  - **Detalle:** `CodecProfile { id, label, container, codec, bitrate_kbps: Option<u32>, sample_rate_hz, bit_depth: Option<u8>, channels, is_lossless, is_voice_optimized }` y catálogo mínimo: PCM/WAV 24-bit, PCM/WAV 16-bit, FLAC lossless, Opus 256 kbps, Opus 160 kbps, Opus 96 kbps (voz), OGG Vorbis, AAC 256 kbps, MP3 320 kbps, MP3 192 kbps (10 perfiles). Resolver por `id` con error si no existe.
  - **Aceptación / Test:** Test: ≥ 8 perfiles, IDs únicos, parámetros coherentes (p. ej. bitrate `None` para lossless).

- [ ] **[F2-04]** Implementar estimador real de peso en disco (MB/hora y GB/1.000 canciones)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/storage_estimate.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-03
  - **Detalle:** `StorageEstimator::for_profile(profile, avg_track_seconds, overhead_pct)` usando bitrate CBR o bitrates promedio documentados (p. ej. FLAC ≈ 850 kbps promedio, Vorbis ≈ calidad equivalente) + overhead de contenedor/chunks; devuelve `StorageEstimate { mb_per_hour, gb_per_1000_songs, bits_per_second_effective }`. Tests con valores analíticos (MP3 320 → ≈ 144 MB/h; MP3 192 → ≈ 86,4 MB/h; PCM 24/48 estéreo → ≈ 1.037 MB/h).
  - **Aceptación / Test:** Tests de linealidad, comparación lossless>lossy y formato.

- [ ] **[F2-05]** Implementar detección de hardware (`HardwareProfile`) para dimensionado automático
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/hardware.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core sysinfo`
  - **Depende de:** F2-01
  - **Detalle:** `HardwareProfile { total_ram_mb, physical_cores, logical_cores, tier: Low|Mid|High }`; heurística pura `sizing_for(profile) -> RuntimeSizing { pcm_cache_budget_mb, ring_buffer_frames, max_ingest_workers, max_decode_threads }`. La detección real (sysinfo) se aísla en `detect()`.
  - **Aceptación / Test:** Tests con perfiles inyectados (4 GB/2 núcleos → tier Low, budgets conservadores; 32 GB → High); `detect()` no falla en CI.

- [ ] **[F2-06]** Definir trait `StorageRepository` (medios, marcadores, mediciones, chunks, bóvedas)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/repository.rs`, `crates/radio-core/src/models.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core blake3`
  - **Depende de:** F2-02, F2-03
  - **Detalle:** Trait object-safe con operaciones: `insert_media`, `get_media`, `find_by_file_hash`, `list_media`, `update_state`, `upsert_markers/get_markers`, `upsert_loudness/get_loudness`, `upsert_waveform/get_waveform`, `get_fingerprint`, `put_chunks`, `read_chunk`, `list_chunk_indexes`, `delete_chunks_for_media`, `register_vault`, `list_vaults`. Structs `MediaItem`, `MediaMarker`, `LoudnessRecord`, `WaveformRecord`, `StoredChunk`.
  - **Aceptación / Test:** Compila con implementación mock en tests; test de que el trait es object-safe (`Box<dyn StorageRepository>`).

- [ ] **[F2-07]** Definir traits de repositorio secundarios (programación, As-Run, recuperación, ajustes, trabajos de ingesta)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/repository_sched.rs`, `crates/radio-core/src/repository_ops.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-06
  - **Detalle:** Traits `ScheduleRepository` (bloques, clocks, playlists, reglas de ads, contadores), `AsRunRepository` (`append`, `query`, `verify_chain`), `RecoveryRepository` (`save`, `load`), `SettingsRepository` (`get/set`), `IngestJobsRepository` (CRUD de trabajos). Compuestos mediante supertrait alias `RadioRepository`.
  - **Aceptación / Test:** Mocks de test compilan; object-safety verificada.

- [ ] **[F2-08]** Definir trait `ComputeBackend` para kernels DSP (CPU SIMD / GPU)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/compute.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core serde_json`
  - **Depende de:** F2-01
  - **Detalle:** `enum ComputeCapability { LoudnessScan, TruePeakScan, WaveformPeaks, FingerprintPeaks, Resample, Spectrum }`; trait `ComputeBackend { fn name(&self) -> &'static str; fn supports(&self, c: ComputeCapability) -> bool; fn run(&self, job: ComputeJob) -> Result<ComputeOutput, RadioError> }`; `ComputeBackendSelector` con caché por equipo (struct `BackendBenchmarkCache` serializable).
  - **Aceptación / Test:** Trait object-safe; mock backend ejecuta jobs triviales; serialización del caché.

- [ ] **[F2-09]** Modelar marcadores y cue points (`cue_in`, `intro`, `mix_point`, `cue_out`, hot cues)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/markers.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-06
  - **Detalle:** `MarkerKind { CueIn, Intro, MixPoint, CueOut, HotCue(u8) }`; `MediaMarker { media_id, kind, position_ms, label }`; validación `validate_marker_order()` (cue_in ≤ intro ≤ mix_point ≤ cue_out, hot cues dentro de [0, duration]).
  - **Aceptación / Test:** Tests de orden válido/inválido y de hot cues únicos por índice.

- [ ] **[F2-10]** Modelar mediciones audio (loudness, true peak, niveles) y payload de waveform
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/analysis.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-06
  - **Detalle:** `LoudnessReport { integrated_lufs, short_term_max, true_peak_dbtp, lra_lu, sample_peak_dbfs, rms_dbfs }`, `AudioValidation { sample_rate, channels, bits, duration_ms, clipped_samples, is_valid }`, `WaveformPayload { points: u16 (200..=600), peaks: Vec<(i16, i16)>, duration_ms }`. Validación de rangos.
  - **Aceptación / Test:** Serde round-trip; `WaveformPayload` rechaza < 200 o > 600 puntos.

- [ ] **[F2-11]** Modelar configuración de la aplicación (`AppSettings`) con valores por defecto
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/config.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-03, F2-05
  - **Detalle:** `PlaybackConfig { sample_rate: 44100|48000 (default 48000), buffer_frames: 256|512|1024|2048 (default 512) }`, `HybridReadConfig { preload_threshold_secs: 300 }`, `IngestSandboxConfig { cpu_idle_threshold_pct: 40, memory_limit_mb, time_limit_secs, priority: Idle|BelowNormal, max_retries: 2 }`, `VaultConfig { max_vault_size_mb, storage_kind: Auto|Hdd|Ssd }`, `ServerConfig { enabled: false, bind: "127.0.0.1", port, token_required: true }`, `ThemeMode { System, Light, Dark }`, `AppSettings` raíz con `Default` y validación (`validate()`).
  - **Aceptación / Test:** Tests de defaults exactos (48 kHz/512, umbral 300 s, servidor desactivado) y rechazo de buffers fuera de la lista.

- [ ] **[F2-12]** Implementar máquina de estados de ingesta y política de reintentos
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/ingest_state.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-11
  - **Detalle:** `IngestState { Pending, Processing, Valid, Retrying, Failed, Quarantined, NeedsReimport }`; transiciones legales validadas (`Pending→Processing→Valid|Retrying|Failed`, `Retrying→Processing` hasta `max_retries`, `Failed→Quarantined`, integridad→`NeedsReimport`); `IngestJob` struct con `attempts`, `last_error`.
  - **Aceptación / Test:** Tests exhaustivos de transiciones válidas e inválidas (matriz completa estado×evento).

- [ ] **[F2-13]** Modelar `AsRunEntry` inmutable con cadena de hash y estado de recuperación
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/asrun.rs`, `crates/radio-core/src/recovery.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-06
  - **Detalle:** `AsRunEntry { seq, timestamp_utc, kind: AsRunKind, media_id, title, planned_start, actual_start, duration_ms, metadata_json, prev_hash, entry_hash }` con helper `compute_entry_hash(prev_hash, payload) -> [u8; 32]` (BLAKE3). `RecoveryState { on_air_media_id, position_ms, queue_snapshot_json, saved_at_utc, clean_shutdown }`.
  - **Aceptación / Test:** Test de cadena de 100 entradas verificable y detección de manipulación de una entrada intermedia.

- [ ] **[F2-14]** Modelar referencias de chunk/hash (`ChunkRef`) y utilidades hex
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/src/chunk.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-01
  - **Detalle:** `ChunkRef { hash: [u8; 32], index: u32, len: u32 }`, `ChunkHash` newtype con `from_hex/to_hex`, `CHUNK_SIZE_DEFAULT: 64 KiB`; validación de `len` máximo permitido.
  - **Aceptación / Test:** Round-trip hex, rechazo de hashes mal formados.

- [ ] **[F2-15]** Suite de pruebas de serialización y compatibilidad del contrato `radio-core`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-core/tests/serde_contract.rs`, `crates/radio-core/tests/proptest_models.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-core --dev proptest` · `cargo add -p radio-core --dev serde_json` (ya presente si no, verificar)
  - **Depende de:** F2-01, F2-02, F2-03, F2-09, F2-10, F2-11, F2-12, F2-13, F2-14
  - **Detalle:** Snapshots JSON (golden) de cada tipo público + round-trip `serde_json` + proptest de `validate()` para `AppSettings` y `MediaMarker`; documenta la compatibilidad futura LAN.
  - **Aceptación / Test:** `cargo test -p radio-core` verde; cualquier cambio de contrato rompe el snapshot intencionalmente.
