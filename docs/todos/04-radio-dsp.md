# Fase 4 — `radio-dsp` (algoritmos puros sin I/O, waveform SVG, fingerprint, `wgpu`)

> **Ubicación en el plan:** `04-radio-dsp.md` (5 de 17) · **Tareas:** 22 (F4-01 – F4-22).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/04-radio-dsp.md`.

- [ ] **[F4-01]** Implementar contenedor `AudioBuffer` planar `f32` y validaciones
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/buffer.rs`, `crates/radio-dsp/src/lib.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-25
  - **Detalle:** `AudioBuffer { sample_rate: u32, channels: Vec<Vec<f32>> }` con `frames()`, `duration_ms()`, `validate()` (canales iguales, sample rate en {44100, 48000} o permitido, sin NaN/Inf), `interleave/deinterleave`; sin I/O.
  - **Aceptación / Test:** Tests de validación y rechazo de NaN; round-trip interleave/deinterleave exacto.

- [ ] **[F4-02]** Implementar ponderación K (EBU R128) con filtros biquad
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/loudness.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01
  - **Detalle:** Etapa 1 shelving (4 coeficientes para 48 kHz; recálculo para 44.1 kHz) + etapa 2 high-pass (RLB); procesamiento por canal; estado reutilizable sin allocs por bloque.
  - **Aceptación / Test:** Respuesta en frecuencia coincide con tablas EBU con tolerancia ±0.5 dB (48 kHz y 44.1 kHz); sin NaN en silencio.

- [ ] **[F4-03]** Implementar medición LUFS integrada/largo plazo con gating (EBU R128 / Tech 3341)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/loudness.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-02
  - **Detalle:** Bloques de 400 ms con solapamiento 75 % (100 ms), gating absoluto −70 LUFS y relativo −10 LU, integración de bloques válidos; short-term 3 s; `LraCalculator` opcional (percentiles 10/95); salida `LoudnessMeasure { integrated, short_term_max, momentary_max, lra }`.
  - **Aceptación / Test:** Casos de referencia: seno 1 kHz a −23 dBFS → −23.0 LUFS ±0.1; silencio total → `-inf` manejado sin panic; señales concatenadas validadas contra resultados conocidos de EBU Tech 3341 (casos 1–4).

- [ ] **[F4-04]** Implementar True Peak (oversampling 4x), Sample Peak, RMS y VU
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/peak.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp realfft`
  - **Depende de:** F4-01
  - **Detalle:** `TruePeakMeter` con FIR polyphase 4x (coeficientes almacenados, estado por canal) que reporta dBTP; `sample_peak_dbfs`, `rms_dbfs` por ventana; `vu_level` con balística 300 ms.
  - **Aceptación / Test:** Seno a 997 Hz con amplitud tal que pico inter-muestra supera 0 dBFS (p. ej. fase 45° a Fs/4) detecta > 0 dBTP; señal −6 dBFS continua da RMS esperado ±0.05 dB; silencio → −inf.

- [ ] **[F4-05]** Implementar HPF (biquad) y eliminación de DC offset
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/filters.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01
  - **Detalle:** `HighPass` biquad Butterworth 2.º orden configurable (default 30 Hz) en formato directo II transposed; `remove_dc_offset(buffer)` (media por canal + suavizado opcional).
  - **Aceptación / Test:** Ganancia a 1 kHz ≈ 0 dB; atenuación a 10 Hz ≥ 10 dB; señal con DC 0.2 → offset residual < 1e-3.

- [ ] **[F4-06]** Implementar compresor dinámico (stereo-linked) con ataque/release/knee
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/dynamics.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01
  - **Detalle:** `Compressor { threshold_db, ratio, attack_ms, release_ms, knee_db, makeup_db }` con detección de envolvente (peak/RMS seleccionable), vinculación de canales y `process(&mut AudioBuffer)`; tests de curva estática (transferencia) y de constante de tiempo.
  - **Aceptación / Test:** Entrada −12 dB / threshold −18 / ratio 4:1 sin knee → salida ≈ −16.5 dB; ataque/release verificados con escalón (dentro de ±10 %).

- [ ] **[F4-07]** Implementar limitador *brickwall* con lookahead (seguridad y DSP)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/limiter.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-06, F4-04
  - **Detalle:** `BrickwallLimiter { ceiling_dbtp, lookahead_ms, release_ms }`: máxima móvil deslizante sobre la ventana de lookahead, suavizado de ganancia (rampa sin overshoot) y release; variante offline `process_buffer` y variante streaming por bloques `process_block` con estado persistente y latencia conocida; sin allocs en `process_block`.
  - **Aceptación / Test:** Señal con picos +6 dB sobre ceiling → salida con True Peak ≤ ceiling (tolerancia 0.05 dB) y sin distorsión audible en pruebas de seno; latencia reportada coincide con la compensada.

- [ ] **[F4-08]** Implementar detección y recorte de silencios (inicial/final) con umbral configurable
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/silence.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01
  - **Detalle:** `SilenceDetector { threshold_dbfs, min_silence_ms }` con ventanas RMS; `trim_silences(buffer, config) -> (AudioBuffer, TrimInfo)`; conserva márgenes configurables (pre/post roll).
  - **Aceptación / Test:** Fixture con 2 s de silencio + seno + 3 s de silencio recorta exactamente dejando los márgenes configurados.

- [ ] **[F4-09]** Implementar detección de *mix points* y marcadores automáticos
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/markers.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-08, F2-09
  - **Detalle:** `detect_markers(buffer) -> Vec<MediaMarker>`: `cue_in` (primer sonido tras silencio inicial), `intro` (inicio de sección vocal/energía media estimada por RMS/onset), `mix_point` (último punto de energía del cuerpo antes del outro/energía decreciente), `cue_out` (último sonido antes del silencio final); heurísticas documentadas y parámetros ajustables.
  - **Aceptación / Test:** Fixtures sintéticos (silencio, intro quieto, cuerpo fuerte, outro decreciente, silencio) producen marcadores ordenados y dentro de tolerancia ±1 s de los puntos esperados.

- [ ] **[F4-10]** Implementar resampler de alta calidad unificado (`rubato`) 44.1 ↔ 48 kHz
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/resample.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp rubato`
  - **Depende de:** F4-01
  - **Detalle:** `resample(buffer, target_rate, quality: Quality::Fast|Balanced|Best) -> AudioBuffer` usando sinc polyphase de rubato; recorte exacto de duración esperada (`round(frames * ratio)`); sin cambio de tono.
  - **Aceptación / Test:** 44.1→48 y 48→44.1 mantienen longitud esperada ±1 frame; SNR de seno 1 kHz > 90 dB con calidad Best; tono preservado.

- [ ] **[F4-11]** Implementar generador de *waveform* SVG ligera (200–600 puntos)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/waveform.rs`, `crates/radio-dsp/tests/waveform_golden.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01, F2-10
  - **Detalle:** `generate_waveform_svg(buffer, points: u16 (200..=600), color_token) -> WaveformPayload + svg: String`: por bucket `(min, max)` normalizados a `i16`; SVG con `viewBox="0 0 W H"`, `path` único simétrico, `preserveAspectRatio="none"`, sin estilos embebidos pesados; tamaño objetivo ≤ 12 KB para 400 puntos.
  - **Aceptación / Test:** Golden snapshot SVG; test de límites de puntos (rechaza fuera de rango); test de tamaño; determinismo bit a bit.

- [ ] **[F4-12]** Implementar detección de BPM
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/bpm.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01
  - **Detalle:** Envolvente de onsets (energía por bandas/spectral flux simplificado o diferenciador de energía), autocorrelación/comb filter en rango 60–200 BPM, refinamiento y `confidence`; `detect_bpm(buffer) -> Option<BpmEstimate { bpm: f32, confidence: f32 }>`.
  - **Aceptación / Test:** Clicks sintéticos a 120 y 128 BPM detectan ±1 BPM; ruido blanco devuelve `None` o confidence baja.

- [ ] **[F4-13]** Implementar detección de tonalidad (chroma + perfiles Krumhansl)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/key.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp rustfft` (si no se reutiliza `realfft` de F4-04; verificar)
  - **Depende de:** F4-01
  - **Detalle:** STFT/FFT → mapa cromático por pich class → correlación con 24 perfiles mayores/menores → `KeyEstimate { tonic, mode, confidence }`; enarmonía de salida estándar (C, C#, …).
  - **Aceptación / Test:** Tríadas/arpegios sintéticos de C mayor y A menor detectan tonalidad correcta; señal de ruido sin tonalidad → confidence baja.

- [ ] **[F4-14]** Implementar *audio fingerprint* (constellation hashing) con verificación tolerante a perturbaciones
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/fingerprint.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01, F4-04
  - **Detalle:** Espectrograma STFT → picos locales (constelación) → hashes de pares `(f1, f2, dt)` → `Fingerprint { hashes: Vec<u32>, algorithm_ver: u16 }`; `compare(a, b) -> SimilarityScore` con votación por desplazamiento temporal; formato compacto binario serializable.
  - **Aceptación / Test:** Misma señal con ruido aditivo leve y ligero recorte detecta coincidencia; dos señales distintas no; tiempo de cálculo < X s para 3 min (assert generoso en CI).

- [ ] **[F4-15]** Implementar validación previa de integridad/clipping del audio de entrada
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/validation.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-01, F2-10
  - **Detalle:** `validate_audio(buffer) -> AudioValidation`: cuenta muestras en ±1.0 (clipping), detecta señal vacía/DC excesivo/duración 0, valida sample rate soportado; flag `is_valid` y lista de advertencias tipadas.
  - **Aceptación / Test:** Fixtures clipped/vacío/DC/estéreo producen el reporte exacto esperado.

- [ ] **[F4-16]** Implementar parser de recetas DSP JSON y orquestador del pipeline
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/recipe.rs`, `crates/radio-dsp/src/pipeline.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp --path crates/radio-core`
  - **Depende de:** F4-05, F4-06, F4-07, F4-08, F4-09, F4-10, F4-11, F4-15, F2-08
  - **Detalle:** `DspRecipe { version, stages: Vec<DspStage> }` con `DspStage` tipado (Validate, DcRemove, HighPass, TrimSilence, Resample, Compressor, Limiter, MeasureLoudness, Waveform, DetectMarkers, Bpm, Key, Fingerprint, EncodeTarget); `run_pipeline(buffer, &recipe, &ComputeBackend) -> DspOutput { processed: AudioBuffer, loudness, waveform, markers, bpm, key, fingerprint, validation }`; recetas inválidas devuelven error de configuración, no panic.
  - **Aceptación / Test:** Render headless WAV-in → WAV-out con receta completa de música; orden de etapas respetado; receta con etapa desconocida → error tipado.

- [ ] **[F4-17]** Implementar backend CPU SIMD (`wide`) y verificar equivalencia numérica
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/compute/cpu.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp wide`
  - **Depende de:** F4-16, F2-08
  - **Detalle:** `CpuSimdBackend` implementando `ComputeBackend` para `LoudnessScan`, `WaveformPeaks`, `FingerprintPeaks`, `TruePeakScan`; kernels vectorizados `f32x8` con cauda escalar; detección de rasgos en runtime (`is_x86_feature_detected!("avx2")`) con fallback escalar seguro.
  - **Aceptación / Test:** Equivalencia vs implementación escalar con tolerancia 1e-4 en RMS; tests corren igual en máquinas sin AVX2.

- [ ] **[F4-18]** Implementar backend GPU opcional (`wgpu`) con degradación limpia
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/compute/gpu.rs`, `crates/radio-dsp/Cargo.toml`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp wgpu --optional` · `cargo add -p radio-dsp pollster` → declarar feature propia `gpu = ["dep:wgpu"]` (campo sin CLI)
  - **Depende de:** F4-17
  - **Detalle:** `WgpuBackend` (feature `gpu`, default activada o según decisión del ADR; si default, debe degradar sin GPU): shaders WGSL para reducciones parciales (energía/loudness parcial y picos para waveform); `WgpuBackend::try_new() -> Option<Self>` que devuelve `None` sin adapter (CI headless); resultados por readback comparados con CPU.
  - **Aceptación / Test:** En CI sin GPU `try_new()` devuelve `None` y el selector usa CPU (test pasa); test de equivalencia numérica tolerancia 1e-3 solo si hay adapter (`#[ignore]` local).

- [ ] **[F4-19]** Implementar micro-benchmark y selector adaptativo con caché por equipo
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/compute/selector.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-18, F2-08
  - **Detalle:** `select_backend(cache_path, gpu_factory)`: mide un micro-benchmark por capacidad (CPU SIMD vs GPU si disponible), guarda en JSON `{ cpu_signature, backend, per_capability_timings, selected_at }`; salta a GPU solo donde demuestre ser más rápido y válido; `ComputeBackend` compuesto `HybridBackend` despacha por capacidad con fallback transparente.
  - **Aceptación / Test:** Con caché preexistente válida no se re-mide; con backend GPU fake lento elige CPU; con fake rápido elige GPU; corrupción del caché → re-benchmark.

- [ ] **[F4-20]** Definir presets/recetas por categoría (JSON) y su carga
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/presets/{music,ads,jingles,hour_voice,podcast}.json`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F4-16
  - **Detalle:** Recetas concretas: música (HPF 30 Hz, DC, resample 48 kHz, compresor suave, limitador −0.1 dBTP, loudness target −14 LUFS informativo), publicidad/cuñas (compresión media, limitador −0.1), jingles (sin trim agresivo), voz/hora (HPF 80 Hz, compresión 3:1, loudness −16, perfil Opus 96 voz), podcast (sin limitador agresivo, FLAC/Opus). Validar con `DspRecipe::validate()`.
  - **Aceptación / Test:** Test carga y valida los 5 JSON; pipeline con cada preset renderiza WAV-in→WAV-out sin errores.

- [ ] **[F4-21]** Crear utilidades de fixtures sintéticos y golden files de audio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/src/test_support.rs` (feature `test-support`), `crates/radio-dsp/tests/fixtures/`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp --dev hound tempfile`
  - **Depende de:** F4-01
  - **Detalle:** Generadores deterministas: seno con fase/amplitud, ruido blanco con semilla, clicks a BPM dado, 440 Hz + armónicos, silencios, clipping; helpers para guardar/leer WAV 24-bit; golden de métricas (JSON) con tolerancias.
  - **Aceptación / Test:** Tests de determinismo (misma semilla = mismo buffer); fixtures reutilizables por `radio-audio`/`radio-ingest`.

- [ ] **[F4-22]** Pruebas de propiedades (`proptest`) para filtros, limitador, resampler y recetas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-dsp/tests/proptest_dsp.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp --dev proptest`
  - **Depende de:** F4-16, F4-21
  - **Detalle:** Invariantes: nunca NaN/Inf en salidas; limitador nunca supera ceiling; resampler preserva duración esperada; `DspRecipe` parse/format round-trip o error limpio; pipeline nunca paniquea con buffers aleatorios.
  - **Aceptación / Test:** `cargo nextest run -p radio-dsp` verde con al menos 256 casos por propiedad en CI.
