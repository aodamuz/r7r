# Fase 6 — `radio-audio` (motor de reproducción en tiempo real, buses, hot-plug, ASIO)

> **Ubicación en el plan:** `06-radio-audio.md` (7 de 17) · **Tareas:** 23 (F6-01 – F6-23).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/06-radio-audio.md`.

- [ ] **[F6-01]** Diseñar arquitectura lock-free: hilos de control, comandos y callback
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/engine.rs`, `crates/radio-audio/src/command.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio crossbeam-channel` (comandos no-RT) · `rtrb` ya instalado en F1-05
  - **Depende de:** F1-05, F2-11
  - **Detalle:** Separación estricta: hilo(s) de control/I/O (decode, lectores de chunks, scheduler) → canal SPSC wait-free (`rtrb`/ring) hacia el hilo de audio → callback **sin I/O, sin locks bloqueantes, sin logging, sin allocs dinámicas**; comandos `EngineCommand` (Load, Play, Pause, Stop, Seek, SetGain, Crossfade, Loop, Cue, SetSpeed, Route…) y respuestas/estado por snapshots atómicos.
  - **Aceptación / Test:** Esqueleto compila; test unitario de que el canal transporta comandos y el callback los aplica en orden con estado fake.

- [ ] **[F6-02]** Implementar abstracción `AudioSink` con `CpalSink` (WASAPI en Windows) y `HeadlessFileSink`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/sink/mod.rs`, `cpal_sink.rs`, `file_sink.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio cpal` (ya añadido en F1-05; verificar features default → WASAPI en Windows)
  - **Depende de:** F6-01
  - **Detalle:** Trait `AudioSink { fn open(config: StreamConfig) -> Result<Self>; fn start(&mut self, render_cb) }`; `CpalSink` con manejo de errores de stream (callback de error → evento a control, sin panic); `HeadlessFileSink` determinista (avanza a ritmo fijo por bloques, escribe WAV `f32`/24-bit) para CI sin hardware.
  - **Aceptación / Test:** Test headless renderiza N bloques y WAV resultante verificable; `cargo check` sin dispositivo; `CpalSink::enumerate_outputs()` en CI puede devolver vacío sin fallar.

- [ ] **[F6-03]** Implementar validación de configuración de reproducción (44.1/48 kHz × 256/512/1024/2048 frames)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/config.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-02, F2-11
  - **Detalle:** `ResolvedPlaybackConfig { device, sample_rate, buffer_frames, channels }`; intersección entre configuración deseada y `supported_output_configs` del dispositivo; si no hay match exacto → error tipado `DeviceConfigUnsupported` con alternativas; default 48 kHz/512.
  - **Aceptación / Test:** Tests con configs fake soportadas/no soportadas; default verificable.

- [ ] **[F6-04]** Implementar voces/canales dinámicos N y su ciclo de vida
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/voice.rs`, `crates/radio-audio/src/mixer.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-01, F6-03, F2-09
  - **Detalle:** `VoiceId`, `Voice { media_id, state, buffer_source, position_frames, gain, pan, speed, loop_region, hot_cues }`; pool dinámico de N voces creadas por comandos desde control (el callback solo opera sobre slots preasignados: cualquier `Vec` se dimensiona en control y se pasa por ring buffer sin allocar en callback); allocate/release seguros.
  - **Aceptación / Test:** Test headless con 16 voces simultáneas mezclando senos suma correctamente; crear/destruir voces entre bloques no produce clicks (micro-fade interno) ni allocs.

- [ ] **[F6-05]** Implementar buses y matriz de enrutamiento (`Main`, `PFL`, `Monitor`, auxiliares/stream)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/bus.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-04
  - **Detalle:** `BusId { Main, Pfl, Monitor, Aux(u8) }`; cada voz selecciona bus de salida y envíos auxiliares con ganancia; `PFL`/`Monitor` no alimentan `Main`; configuración serializable desde `AppSettings`/control; sumas en `f32` con headroom documentado.
  - **Aceptación / Test:** Test: voz en PFL no aparece en Main; voz en Main+envío a Monitor tiene ganancias independientes (valores exactos).

- [ ] **[F6-06]** Implementar lectura híbrida: `< 5 min` precargada en PCM `f32` en RAM vs `>= 5 min` en streaming por ring buffer
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/source/{mod.rs,ram_source.rs,streaming_source.rs}`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-04, F2-11, F3-14
  - **Detalle:** `HybridReadConfig { preload_threshold_secs: 300 }`; `RamSource`: pista completa decodificada a PCM `f32` antes de `Play` (presupuesto de memoria según `HardwareProfile`; cola LRU de precarga para la siguiente pista); `StreamingSource`: hilo(s) de fondo leen chunks verificados desde bóveda (I/O + decode permitidos fuera del callback) y empujan PCM a un ring buffer circular lock-free (tamaño derivado de HardwareProfile); el callback solo consume del ring buffer y reporta underrun contado como evento (nunca bloquea).
  - **Aceptación / Test:** Test headless: pista de 10 s con umbral 5 s usa `StreamingSource` y suena completa; umbral 15 s usa `RamSource`; con dieta de ring buffer pequeño y productor lento se detecta underrun sin panic ni bloqueo del callback.

- [ ] **[F6-07]** Implementar decoders de reproducción: `Symphonia` nativo + fallback FFmpeg para Opus/formatos no soportados
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/decode/{mod.rs,symphonia_decoder.rs,ffmpeg_decoder.rs}`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio symphonia --features aac,mp3,flac,wav,ogg,vorbis,isomp4,pcm` (verificar features con `cargo add`)
  - **Depende de:** F6-06, F0-25
  - **Detalle:** Trait `PlaybackDecoder { fn decode_chunks(chunks_reader, target_rate) -> Result<PcmStream> }`: `SymphoniaDecoder` (WAV/PCM, FLAC, MP3, AAC/M4A, Vorbis/OGG) y `FfmpegDecoder` (pipe del sidecar FFmpeg con `-f f32le`) para perfiles Opus (no soportados por symphonia, ver F0-25) y formatos raros; selección automática por perfil detectado; conversión a `f32` planar y resample a la frecuencia del motor (reutiliza algoritmo de `radio-dsp` o FFmpeg).
  - **Aceptación / Test:** Test decodifica cada perfil interno (WAV 16/24, FLAC, MP3, AAC, OGG, Opus) a PCM y compara duración/RMS; en CI con FFmpeg real.

- [ ] **[F6-08]** Implementar transporte: play/pause/stop/seek con micro-fade anti-click
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/transport.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-04, F6-06
  - **Detalle:** Máquina de estados por voz (`Stopped`, `Playing`, `Paused`, `FadingOut`, `FadingIn`); micro-fades (p. ej. 2–10 ms) en play/pause/stop/seek/skip aplicados en callback con rampas lineales precomputadas; `seek` reposiciona fuente (RAM directo; streaming reposiciona ring buffer/decoder por comando al hilo de fondo).
  - **Aceptación / Test:** Test headless: señal DC/1 kHz sin discontinuidades > umbral en transiciones (detección de salto de muestra); seek a mitad conserva duración restante correcta.

- [ ] **[F6-09]** Implementar reproducción *gapless* con preparación de siguiente pista
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/gapless.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-08
  - **Detalle:** `prepare_next(voice, media)` desde control (precarga/stream listo) y transición en el callback en el frame exacto de fin (sin silencio, sin gap de hardware) reutilizando la misma voz; encadenamiento de cola.
  - **Aceptación / Test:** Dos pistas concatenadas producen longitud total = suma exacta de frames; cero muestras de silencio intermedio.

- [ ] **[F6-10]** Implementar *crossfade* por `mix_point` (lineal, igual potencia, exponencial)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/crossfade.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-09, F2-09
  - **Detalle:** `CrossfadeSpec { curve: Linear|EqualPower|Exponential, duration_ms, start_at: MixPoint(mix_point) }`; dos voces activas durante la transición, ganancias complementarias calculadas en tabla por frames; eventos de inicio/fin para As-Run.
  - **Aceptación / Test:** Curvas cumplen suma de potencias (+3 dB centro en igual potencia) y lineal (suma 1); duración del crossfade exacta; crossfade desde `mix_point` del marcador.

- [ ] **[F6-11]** Implementar cue points, hot cues múltiples, loops y camas musicales
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/cues.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-08, F2-09
  - **Detalle:** `jump_to_cue/hot_cue(n)` con micro-fade; `set_loop(region)` y `enable/disable_loop`; camas musicales = loop con fade-in/out y ducking (F6-13) sobre el bus auxiliar; validación de regiones.
  - **Aceptación / Test:** Test: loop de 1 s repite exactamente muestras; hot cue se dispara en frame objetivo ±1 muestra; desactivar loop continúa sin salto.

- [ ] **[F6-12]** Implementar velocidad/pitch/time-stretch
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/stretch.rs`
  - **Comando CLI (si aplica):** `N/A` (implementación propia pura en `radio-audio` o reutilizando kernels de `radio-dsp`)
  - **Depende de:** F6-04
  - **Detalle:** `set_speed(f32)` con varispeed (resampling interpolado, cambia pitch y tempo) para ± velocidades típicas; `set_pitch(f32)` y `set_time_stretch(f32)` vía WSOLA/phase vocoder por bloques con ventanas solapadas ejecutado en hilo de preparación o en callback con buffers precomputados (sin allocs en callback); documentar calidad vs coste CPU.
  - **Aceptación / Test:** Test con seno: varispeed 1.5× dura 2/3 y frecuencia ×1.5 (±1 %); time-stretch 0.8× dura 1.25× con frecuencia preservada (estimación FFT ±2 %); sin NaN.

- [ ] **[F6-13]** Implementar *ducking* automático entre buses/voces
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/ducking.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-05
  - **Detalle:** `DuckingConfig { threshold_db, ratio, attack_ms, release_ms, hold_ms }`; la señal clave (voz/mic o voz de locución) reduce la ganancia de buses configurados (música/cama) con envolvente por bloques; aplicado en callback con estado fijo (sin allocs).
  - **Aceptación / Test:** Test: clave -10 dB activa atención y baja música en `depth_db`; silenciar clave restaura ganancia tras `release_ms`; sin clicks en la transición.

- [ ] **[F6-14]** Implementar bus maestro: limitador *brickwall* de seguridad + medición read-only Peak/RMS/VU/LUFS
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/master.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio --path crates/radio-dsp`
  - **Depende de:** F6-05, F4-07, F4-04, F4-03
  - **Detalle:** El bus `Main` pasa por `BrickwallLimiter::process_block` (ceiling configurable, default −0.1 dBTP) como única dinámica del maestro; medidores *read-only* de salida (Sample Peak, RMS, VU, LUFS momentary/short-term mediante K-weighting incremental) que no alteran la señal; acumulación incremental por bloques en el callback, cálculo pesado delegado a hilo de telemetría.
  - **Aceptación / Test:** Entrada con picos > ceiling sale limitada sin overshoot; los valores Peak/LUFS reportados coinciden con el cálculo offline de `radio-dsp` dentro de tolerancia.

- [ ] **[F6-15]** Implementar snapshots de medidores/posición hacia la UI sin bloquear el callback
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/telemetry.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-14
  - **Detalle:** Estructura `MeterSnapshot` con valores atómicos (peak L/R, rms, vu, lufs momentary/short, true peak, posición por voz, estado de limitador) publicada por el callback con `AtomicU32`/seqlock simple (sin locks); hilo de telemetría construye snapshots 30–60 Hz para `radio-api`.
  - **Aceptación / Test:** Test: callback no realiza allocs (harness de F6-19) y el lector obtiene snapshots consistentes (seqlock par/impar) bajo carga.

- [ ] **[F6-16]** Implementar salidas múltiples simultáneas: `Main`, `PFL/Auriculares`, `Monitor`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/outputs.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-02, F6-05
  - **Detalle:** Abrir un `CpalSink` por salida configurada (o `HeadlessFileSink` por salida en tests); cada sink consume su bus; si un dispositivo falla al abrir → estado tipado y continúa con las demás salidas; re-ruteo en caliente.
  - **Aceptación / Test:** Test headless con 3 sinks genera 3 WAV distintos (Main con voz, PFL con otra, Monitor vacío si nada enruta); fallo simulado de un sink no detiene los otros.

- [ ] **[F6-17]** Implementar detección *hot-plug* de dispositivos USB/audio con reconexión y fallback seguro
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/hotplug.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-16
  - **Detalle:** Trait `AudioDeviceProvider` (enumerate, default output, supports) con implementación `CpalDeviceProvider` y `MockDeviceProvider` para tests; watcher en hilo de fondo (polling configurable ~500 ms, portable) detecta alta/baja/cambio de default; al desaparecer el dispositivo activo: reabrir en dispositivo fallback configurado o `PausedSafe` sin panic, retomar al volver; emite eventos `DeviceEvent` a `radio-api`.
  - **Aceptación / Test:** Suite con `MockDeviceProvider`: desconexión durante reproducción no produce panic, conmuta a fallback, reconexión opcional; tests deterministas en CI sin USB.

- [ ] **[F6-18]** Activar feature `asio` real (opt-in, Windows) sin afectar el build por defecto
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/Cargo.toml`, `crates/radio-audio/src/asio.rs`, `src-tauri/Cargo.toml`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio cpal --features asio` (NO por defecto; documentar `CPAL_ASIO_DIR` / SDK local) — mantener en `Cargo.toml` solo como `asio = ["cpal/asio"]` (campo sin CLI) y compilar manualmente con `cargo check -p radio-audio --features asio` cuando el SDK esté presente
  - **Depende de:** F6-02, F0-26
  - **Detalle:** Código `#[cfg(all(windows, feature = "asio"))]` que selecciona host ASIO si disponible y cae a WASAPI si no; documentar build local (no CI, no SDK en repo) y que el binario oficial sigue siendo WASAPI.
  - **Aceptación / Test:** Job CI por defecto compila sin SDK; `cargo check --features asio` documentado como verificación manual opcional.

- [ ] **[F6-19]** Crear harness de verificación *zero-panic / zero-alloc / zero-lock* del callback de audio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/rt_safety.rs`, `crates/radio-audio/src/test_support.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-15
  - **Detalle:** `#[global_allocator]` envolvente con contador thread-local activable con flag atómico durante la ejecución del callback; guardia que detecta `try_lock`/locks (auditoría de código + test con mutex envenenado no usado en callback); `catch_unwind` y assertion de pánicos = 0 ejecutando 10 s simulados con play/seek/crossfade/loop/ducking/limitador.
  - **Aceptación / Test:** Test verde con `alloc_count == 0` durante el callback; falla si se introduce un `vec!` o `String` en la ruta del callback.

- [ ] **[F6-20]** Implementar API pública del motor de comandos (`RadioAudioEngine`) con pruebas deterministas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/engine.rs`, `crates/radio-audio/tests/engine_commands.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-08, F6-10, F6-11, F6-12, F6-13, F6-14, F6-16
  - **Detalle:** Fachada `RadioAudioEngine::new(config) -> Result<Self>`; métodos `load`, `play`, `pause`, `stop`, `seek`, `set_gain`, `crossfade_to`, `set_loop`, `jump_to_cue`, `set_speed`, `set_pitch`, `set_time_stretch`, `route`, `meters()`, `devices()`, `shutdown()`; todas devuelven `Result` tipado y no bloquean el hilo del callback; estado consultable por snapshots.
  - **Aceptación / Test:** Tests headless de cada comando con `HeadlessFileSink` y `MockDeviceProvider`, incluyendo secuencias encadenadas.

- [ ] **[F6-21]** Render offline completo de 2 decks + crossfade (golden para CI sin tarjeta)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/offline_render.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-20, F4-21
  - **Detalle:** Escenario determinista: Deck A (pista 1) + Deck B (pista 2) con crossfade igual potencia en `mix_point` configurado, limitador activo, salida WAV; comparar duración total, RMS por tramos y ausencia de picos > ceiling con golden tolerante.
  - **Aceptación / Test:** Test verde en CI; resultado reproducible bit a bit en misma plataforma.

- [ ] **[F6-22]** Benchmarks del presupuesto del callback (criterion)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/benches/callback_budget.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio --dev criterion`
  - **Depende de:** F6-21
  - **Detalle:** Medir coste por bloque de 512 frames con: 2 voces + crossfade + ducking + limitador + medidores; documentar % de presupuesto de 512/48000 s ≈ 10,67 ms en `docs/perf-audio.md`.
  - **Aceptación / Test:** `cargo bench -p radio-audio` local; resultado base documentado.

- [ ] **[F6-23]** Manejo robusto de errores de dispositivo y estados degradados
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/errors.rs`, `crates/radio-audio/tests/device_errors.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-17
  - **Detalle:** Errores tipados: sin dispositivo por defecto, configuración no soportada, stream desconectado, buffer overflow/underflow; transiciones a estados degradados sin panic; reintentos con backoff en el hilo de control; eventos hacia `radio-api`.
  - **Aceptación / Test:** Tests con `MockDeviceProvider` cubren todos los errores tipados; ningún camino llama `unwrap()`/`expect()` en runtime.
