# Fase 1 — Vertical slice mínimo extremo a extremo (prueba de vida real)

> **Ubicación en el plan:** `01-vertical-slice.md` (2 de 17) · **Tareas:** 12 (F1-01 – F1-12).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/01-vertical-slice.md`.

> Objetivo: abrir `metadata.db` + `vault_0001.db` cifradas → importar 1 archivo vía `radio-ingest` → guardar chunks con BLAKE3 → precargar en RAM → reproducir por `Main` (y render headless WAV-in → WAV-out) → empaquetar app + sidecar con `tauri-apps/tauri-action` tras pasar todos los tests. Es una capa fina deliberadamente mínima; las fases 2–10 la formalizan y amplían sin romper estos tests.

- [ ] **[F1-01]** Implementar apertura cifrada mínima de `metadata.db` y esquema mínimo de `vault_0001.db`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/lib.rs`, `crates/radio-db/src/connection.rs`, `crates/radio-db/src/vault.rs`
  - **Comando CLI (si aplica):** `N/A` (usa `rusqlite` ya añadido en F0-24)
  - **Depende de:** F0-24
  - **Detalle:** `open_metadata(path, key)` con `PRAGMA key` (clave cruda 32 bytes hex) y creación de tabla mínima `media_items(id, title, blake3_file, codec_profile, duration_ms, created_at)`; `open_vault(path, key, page_size)` con `PRAGMA page_size`, `PRAGMA cipher_page_size` alineado y tabla `chunks(hash BLOB, chunk_index INTEGER, data BLOB, PRIMARY KEY(hash, chunk_index))`.
  - **Aceptación / Test:** Test: crear, insertar, cerrar, reabrir con clave correcta (lee) y con clave incorrecta (error tipado); el archivo no es legible con SQLite sin clave.

- [ ] **[F1-02]** Derivación mínima de clave maestra con Argon2id desde variable de entorno
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/keys.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db argon2 rand zeroize`
  - **Depende de:** F1-01
  - **Detalle:** `derive_key_from_passphrase(passphrase, salt) -> [u8; 32]` con parámetros Argon2id documentados (mín. 64 MiB, t=3, p=1 para VS); helper `key_from_env(var)`; zeroize de buffers. La gestión completa de llaves (keyring, keyfile, export/import) llega en Fase 3.
  - **Aceptación / Test:** Test determinista con salt fijo; test de que la clave no queda en logs.

- [ ] **[F1-03]** Implementar CLI mínimo de `radio-ingest`: WAV → chunks BLAKE3 → bóveda + `media_items`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/src/main.rs`, `crates/radio-ingest/src/lib.rs`, `crates/radio-ingest/tests/vertical_slice_ingest.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-ingest clap --features derive` · `cargo add -p radio-ingest symphonia hound blake3 serde_json` · `cargo add -p radio-ingest --path crates/radio-db` · `cargo add -p radio-ingest --path crates/radio-core`
  - **Depende de:** F1-01, F1-02, F0-25
  - **Detalle:** Flags `--input <wav> --metadata-db <path> --vault <path> --key-env <VAR>`; decodifica WAV 48 kHz con symphonia a PCM `f32`; parte en chunks de 64 KiB (múltiplo de 4096, alineado a `page_size`); BLAKE3 por chunk; escribe chunks + fila `media_items` en transacciones atómicas; imprime resumen JSON (id, chunks, blake3_file, duración). El colapso de canales/validación completa llega en Fase 5.
  - **Aceptación / Test:** Test de integración con WAV sintético temporal; reejecutar sobre la misma DB recupera el item; claves erróneas fallan con error tipado.

- [ ] **[F1-04]** Implementar comando `readback-wav` de `radio-cli` (bóveda → WAV) con verificación BLAKE3
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-cli/src/main.rs`, `crates/radio-cli/src/commands/readback.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-cli clap --features derive` · `cargo add -p radio-cli anyhow hound blake3 serde_json` · `cargo add -p radio-cli --path crates/radio-db` · `cargo add -p radio-cli --path crates/radio-core`
  - **Depende de:** F1-03
  - **Detalle:** `radio-cli readback-wav --metadata-db <path> --vault <path> --key-env <VAR> --out <wav>`: lee chunks por `(blake3_file, chunk_index)` ordenados, verifica BLAKE3 de cada chunk antes de concatenar y escribe WAV 24-bit/16-bit según metadato.
  - **Aceptación / Test:** WAV de entrada → ingesta → readback produce muestras idénticas (o cuantización documentada) y número de frames igual; flip de un byte en vault provoca error de integridad.

- [ ] **[F1-05]** Implementar motor mínimo de `radio-audio` con sink real (`cpal`) y sink headless a WAV
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/lib.rs`, `crates/radio-audio/src/sink/{mod.rs,cpal_sink.rs,file_sink.rs}`, `crates/radio-audio/tests/render_smoke.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio cpal rtrb` · `cargo add -p radio-audio --dev hound`
  - **Depende de:** F0-05
  - **Detalle:** Trait `AudioSink { fn start(&mut self, ...) }`; `CpalSink` (default device, 48 kHz/512) y `HeadlessSink` que escribe WAV; callback de reproducción de un buffer PCM `f32` precargado en memoria, **sin I/O, sin locks, sin allocs** en el callback (solo lectura del buffer y escritura de salida).
  - **Aceptación / Test:** Test headless renderiza 2 s de seno y el WAV resultante tiene exactamente el largo y frecuencia esperados (FFT/zero-crossings); `cargo check` en CI sin tarjeta de sonido.

- [ ] **[F1-06]** Implementar comando `render-vault-wav` de `radio-cli` (bóveda cifrada → motor headless → WAV de salida)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-cli/src/commands/render_vault.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-cli --path crates/radio-audio`
  - **Depende de:** F1-04, F1-05
  - **Detalle:** `radio-cli render-vault-wav --metadata-db <path> --vault <path> --key-env <VAR> --out <wav>`: lee chunks, decodifica a PCM f32, precarga en RAM, instancia el motor con `HeadlessSink` y renderiza la pista completa en tiempo simulado.
  - **Aceptación / Test:** Test end-to-end WAV-in → vault → WAV-out sin tarjeta de sonido; RMS y duración dentro de tolerancia 1e-3.

- [ ] **[F1-07]** Crear contrato mínimo de `radio-api` para el vertical slice
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/lib.rs`, `crates/radio-api/src/commands.rs`, `crates/radio-api/src/events.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-api serde --features derive` · `cargo add -p radio-api serde_json thiserror` · `cargo add -p radio-api --path crates/radio-core` · `cargo add -p radio-api --path crates/radio-db` · `cargo add -p radio-api --path crates/radio-audio`
  - **Depende de:** F1-03, F1-05
  - **Detalle:** Structs serializables `VerticalSliceImportRequest { input_path, metadata_db, vault, key_env }`, `VerticalSliceProgress { stage, percent, message }`, `VerticalSliceResult { media_id, chunks, duration_ms }`; servicio `RadioService` con `vs_import(path)` y `vs_play()` (estado en memoria). Eventos mediante callback/canal inyectable para desacoplar de Tauri.
  - **Aceptación / Test:** Tests unitarios de serialización y de que el servicio rechaza rutas inexistentes con error tipado.

- [ ] **[F1-08]** Conectar `src-tauri` con comandos IPC y eventos del vertical slice
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/lib.rs`, `src-tauri/src/commands/vs.rs`, `src-tauri/src/main.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-desktop --path crates/radio-api` · `cargo add -p radio-desktop --path crates/radio-core`
  - **Depende de:** F0-07, F1-07
  - **Detalle:** `manage(RadioService)`; comandos `vs_import(path)` (lanza el sidecar `radio-ingest` resuelto junto al ejecutable o `target/debug` en dev, transmite `vs://progress`) y `vs_play()`. Registrar `invoke_handler`. No mezclar lógica de negocio en los handlers.
  - **Aceptación / Test:** `cargo check -p radio-desktop` y test unitario de los handlers (sin ventana) con `RadioService` fake.

- [ ] **[F1-09]** Implementar shell mínimo de frontend Preact para importar y reproducir (vertical slice)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/src/App.tsx`, `apps/desktop/src/App.test.tsx`
  - **Comando CLI (si aplica):** `N/A` (`@tauri-apps/api` ya instalado en F0-11; usar `invoke` de `@tauri-apps/api/core` y `listen` de `@tauri-apps/api/event`)
  - **Depende de:** F0-11, F1-08
  - **Detalle:** UI mínima funcional (no es el diseño final): campo ruta WAV, botón Importar, botón Reproducir, barra de progreso y mensajes de error tipados. TypeScript estricto; sin `.js`. Estilos con utilidades Tailwind existentes.
  - **Aceptación / Test:** `pnpm --filter desktop typecheck`, `lint:ts`, `test` y `build` verdes; test con invoke mockeado verifica flujo import→play.

- [ ] **[F1-10]** Integrar el sidecar real `radio-ingest` en `build-and-package` y verificar el instalador del vertical slice
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `src-tauri/tauri.conf.json`
  - **Comando CLI (si aplica):** `N/A` (reutiliza los pasos de F0-21; verificar contenido del artefacto con `gh run download <run-id>`)
  - **Depende de:** F0-21, F1-03, F1-09
  - **Detalle:** Confirmar que el instalador descargable incluye `radio-ingest-x86_64-pc-windows-msvc.exe` y `ffmpeg-x86_64-pc-windows-msvc.exe` en recursos/sidecars; documentar en `docs/vertical-slice.md` los pasos de descarga e interacción.
  - **Aceptación / Test:** Run verde en `main`; artefacto descargado e instalado en Windows ejecuta el flujo importar → reproducir.

- [ ] **[F1-11]** Test de integración end-to-end del vertical slice en `rust-tests`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-cli/tests/vertical_slice_e2e.rs`
  - **Comando CLI (si aplica):** `cargo nextest run --workspace --profile ci --no-fail-fast` (vía CI local equivalente `cargo test -p radio-cli --test vertical_slice_e2e`)
  - **Depende de:** F1-04, F1-06
  - **Detalle:** Un solo test de integración que: genera WAV fixture en `tempfile` → ejecuta pipeline de ingesta (lib de `radio-ingest`, sin spawn) sobre `metadata.db`/`vault_0001.db` cifradas → readback y render headless → compara energía/duración y verifica BLAKE3 persistidos.
  - **Aceptación / Test:** Pasa en `windows-latest` dentro del job `rust-tests`; sirve de base a la suite de F11.

- [ ] **[F1-12]** Documentar y ejecutar la descarga del artefacto del vertical slice desde GitHub Actions
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/vertical-slice.md`
  - **Comando CLI (si aplica):** `gh run list --workflow ci-build.yml` · `gh run download <run-id> -n <artifact-name> -D dist-download`
  - **Depende de:** F1-10
  - **Detalle:** Guía paso a paso para descargar el instalador del run, instalarlo en Windows, importar un WAV y reproducirlo; incluye limitaciones conocidas del VS.
  - **Aceptación / Test:** Un usuario sin toolchain Rust puede seguir la guía y ejecutar el flujo.
