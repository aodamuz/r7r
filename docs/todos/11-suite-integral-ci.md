# Fase 11 — Suite integral de pruebas Rust y verificación en CI

> **Ubicación en el plan:** `11-suite-integral-ci.md` (12 de 17) · **Tareas:** 12 (F11-01 – F11-12).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/11-suite-integral-ci.md`.

- [ ] **[F11-01]** Configurar perfiles y organización de `nextest` para la suite completa
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.config/nextest.toml`, `docs/testing.md`
  - **Comando CLI (si aplica):** `cargo nextest --version` (instalado en F0-19 vía CI; local `cargo install cargo-nextest --locked`)
  - **Depende de:** F0-19
  - **Detalle:** Perfiles `ci` (timeouts agresivos, `fail-fast=false`, JUnit en `target/nextest/ci/junit.xml`) y `stress` (tests lentos con más timeout); grupos por crate; `#[ignore]` solo para hardware (keyring nativo, GPU real, ASIO); documentar en `docs/testing.md` cómo ejecutar todo local y en CI.
  - **Aceptación / Test:** `cargo nextest list --workspace` lista el catálogo esperado; CI usa `--profile ci`.

- [ ] **[F11-02]** Pruebas end-to-end de corrupción de chunks, purga y `needs_reimport`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/tests/corruption_e2e.rs`, `crates/radio-cli/tests/corruption_e2e.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-14, F5-13, F8-05
  - **Detalle:** Escenario completo: ingestar 2 medios → corromper 1 chunk del medio A vía SQL directo → `verify_media` → chunks de A purgados físicamente en todas las bóvedas, fila `media_items` con `state=NeedsReimport`, metadatos/carátula/waveform/marcadores intactos, evento `IntegrityAlert` emitido, medio B reproducible sin afectación; reintento de importación repara a `Valid`.
  - **Aceptación / Test:** Test verde en CI; asserts sobre tamaño de bóveda tras purga y sobre estado de ambos medios.

- [ ] **[F11-03]** Ampliar pruebas de propiedades (`proptest`) sobre modelos, DSP y recetas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/*/tests/proptest_*.rs`
  - **Comando CLI (si aplica):** `cargo add --dev proptest -p radio-ingest` (y en crates que falten)
  - **Depende de:** F2-15, F4-22, F5-12
  - **Detalle:** Propiedades de `IngestState` (nunca transiciones ilegales), `AppSettings::validate`, `DspRecipe` parse, `MediaMarker::validate`, `ChunkRef` hex, `LoudnessReport` rangos, robustez de `radio-ingest` protocol decoder ante líneas aleatorias.
  - **Aceptación / Test:** Todos los tests de propiedades pasan con ≥ 256 casos en CI.

- [ ] **[F11-04]** Pruebas tipo *fuzzing* ligero (corpus + proptest) de protocolos y parsers
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-ingest/tests/fuzz_protocol.rs`, `crates/radio-core/tests/fuzz_parsers.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-01, F11-03
  - **Detalle:** Sin nightly: proptest con estrategias de "JSONL corrupto/truncado/gigante", recetas DSP con campos extra/faltantes, configs con números extremos; todos deben devolver `Err` limpio sin panic ni alloc descontrolada (límite de línea). Documentar `cargo-fuzz` como opcional futuro.
  - **Aceptación / Test:** 1.000+ iteraciones rápidas en CI sin crash ni hang.

- [ ] **[F11-05]** Pruebas de concurrencia y lock-free bajo estrés
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/lockfree_stress.rs`, `crates/radio-db/tests/concurrency_ext.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-01, F3-21, F6-20
  - **Detalle:** N productores de comandos hacia el motor con consumidor único (orden FIFO y sin corrupción); tormenta de comandos play/seek/crossfade mientras corre audio headless; lectores/escritores DB concurrentes con `busy_timeout`. Opcional: feature `loom` para modelos pequeños de las primitivas (si se añade, documentar y no bloquear CI).
  - **Aceptación / Test:** Stress tests verdes y repetibles en CI; contadores de underrun/errores dentro de lo esperado.

- [ ] **[F11-06]** Suite de simulación de *hot-plug* (desconexión/reconexión/fallback)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/hotplug_simulation.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-17, F6-23
  - **Detalle:** Secuencias con `MockDeviceProvider`: quitar dispositivo activo → fallback; quitar fallback → `PausedSafe`; volver dispositivo → reanudación opcional; cambio de dispositivo por defecto; múltiples salidas con distinto destino; asserts de eventos emitidos, ausencia de panic y continuidad del audio en salidas restantes.
  - **Aceptación / Test:** Todos los escenarios verdes sin hardware.

- [ ] **[F11-07]** Verificación obligatoria en CI de *zero-panic / zero-alloc* en el callback de audio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/rt_safety.rs` (ampliado), `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** `cargo nextest run -p radio-audio --profile ci -E 'test(rt_safety)'` (usar filtro de nextest)
  - **Depende de:** F6-19, F0-19
  - **Detalle:** Asegurar que el harness de F6-19 corre en cada CI (sin `#[ignore]`), con 10 s simulados cubriendo todas las rutas (crossfade, loop, ducking, limitador, medidores, comandos); fallo explícito del test si `alloc_count > 0` o se captura pánico.
  - **Aceptación / Test:** Test presente en el reporte JUnit del job `rust-tests`.

- [ ] **[F11-08]** Catálogo de pruebas *headless* WAV-in → WAV-out con métricas golden
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-cli/tests/headless_suite.rs`, `crates/radio-cli/tests/golden/*.json`
  - **Comando CLI (si aplica):** `radio-cli render --input <wav> --recipe <preset> --out <wav>` (comando a añadir en `crates/radio-cli/src/commands/render.rs` si no existe ya)
  - **Depende de:** F4-20, F1-06, F6-21
  - **Detalle:** Casos: mono/estéreo 44.1/48 kHz, silencios iniciales/finales, clipping, pista larga en streaming, cada preset por categoría, cada perfil de códec (decode→render). Golden con duración, RMS, loudness y true peak con tolerancias documentadas; `insta` para snapshots.
  - **Aceptación / Test:** Suite verde en CI y reproducible; nuevos casos se añaden con un fixture generado.

- [ ] **[F11-09]** Verificar el sistema de reporte automático de fallos en CI (`simulate_failure`)
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `docs/ci-failure-diagnostics.md`
  - **Comando CLI (si aplica):** `gh workflow run ci-build.yml -f simulate_failure=true` → `gh run watch` → `gh run download <run-id> -n ci-logs-rust-tests`
  - **Depende de:** F0-23, F11-01
  - **Detalle:** Implementar input `simulate_failure`: inyecta un test ignorado que falla a propósito (p. ej. `R7R_SIMULATE_FAILURE=1` hace fallar un test de humo en `radio-cli`) y ejecuta el flujo real: log + JUnit + `failure-diagnosis.md` + `$GITHUB_STEP_SUMMARY` + artefacto `ci-logs-*`; documento con capturas/enlaces del run de prueba.
  - **Aceptación / Test:** Run con `simulate_failure=true` produce artefacto descargable con `failure-diagnosis.md` nombrando el test fallido y comando de reproducción; run normal sigue verde.

- [ ] **[F11-10]** Reporte de cobertura con `cargo-llvm-cov` y umbrales por crate
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `docs/testing.md`
  - **Comando CLI (si aplica):** `cargo install cargo-llvm-cov --locked` (local) / paso en CI con `taiki-e/install-action@<SHA>` tool `cargo-llvm-cov` → `cargo llvm-cov nextest --workspace --profile ci --lcov --output-path lcov.info`
  - **Depende de:** F11-01
  - **Detalle:** Subir `lcov.info` como artefacto y resumen en step summary; umbral mínimo acordado (p. ej. ≥ 70 % líneas en `radio-core`, `radio-db`, `radio-dsp`; resto informativo) verificado por script TS o `cargo llvm-cov report --fail-under-lines`.
  - **Aceptación / Test:** CI genera reporte y falla si un crate baja del umbral configurado.

- [ ] **[F11-11]** Pruebas de regresión con snapshots (`insta`)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/*/tests/snapshots/`, `crates/radio-api/tests/contract_snapshots.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-api --dev insta --features json` (y en crates con snapshots)
  - **Depende de:** F10-01, F4-11, F2-15
  - **Detalle:** Congelar contrato JSON (`ApiRequest`, `RadioEvent`), XML/JSON de waveform SVG, diagnósticos de errores tipados y salida de `failure-report.ts` (en TS). Revisión obligatoria de snapshots en PR.
  - **Aceptación / Test:** `cargo insta test --check` en CI falla ante cambios no aprobados.

- [ ] **[F11-12]** Revisión final del gate CI y documentación de checks obligatorios
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `docs/ci-gate.md`
  - **Comando CLI (si aplica):** `gh api repos/<owner>/<repo>/branches/main/protection` (verificación; configuración manual en GitHub UI documentada)
  - **Depende de:** F11-02, F11-04, F11-05, F11-06, F11-07, F11-08, F11-09, F11-10, F11-11
  - **Detalle:** Confirmar orden estricto `lint-and-typecheck` → `rust-tests` → `build-and-package`; documentar required checks recomendados para `main`; asegurar que `build-and-package` nunca se ejecuta si falla cualquier test; revisar que los jobs UNIX sigan gated por `enable_unix`.
  - **Aceptación / Test:** `docs/ci-gate.md` refleja la configuración real; un fallo deliberado en cualquier job bloquea build.
