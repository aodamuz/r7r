# Plan R7R — Matriz de riesgos técnicos y validaciones en CI

> **Consulta bajo demanda.** Leer solo las filas de riesgo relacionadas con la tarea en curso (p. ej. `R14` para `radio-audio`, `R4` para TS/CSS).

## 8. Matriz de riesgos técnicos y validaciones en CI

| # | Riesgo | Impacto | Mitigación / Validación | Tareas / CI |
|---|--------|---------|--------------------------|-------------|
| R1 | **SQLCipher/OpenSSL en Windows**: `bundled-sqlcipher-vendored-openssl` requiere Perl/NASM y compila lento | Bloqueo de build / timeouts | Validar temprano en `windows-latest` con `Swatinem/rust-cache`; medir tiempos; ADR con plan B (proveedor cripto alternativo o prebuilt) | F0-24, F3-01 |
| R2 | **`externalBin` target triple** mal nombrado o sidecar no empaquetado | Instalador roto en runtime | Nombres `radio-ingest-<triple>.exe` y `ffmpeg-<triple>.exe` exactos; validación temprana con sidecar real (F1-10) y final (F16-04); verificación de contenido del artefacto | F0-21, F1-10, F16-04 |
| R3 | **Licencias FFmpeg essentials** (GPLv3 vs LGPL) en repo público | Riesgo legal | Auditar `ffmpeg -L` del zip descargado, pinear SHA, actualizar `THIRD_PARTY_NOTICES.md`, sidecar separado vía `externalBin` | F0-27, F16-13 |
| R4 | **`ub-mode` mal aplicado** (en CSS) o TS sin él | Inconsistencia de flujo | Etiquetado explícito `[ub-mode: SÍ/NO]` por tarea; prerrequisito de skill instalada; revisión en PR | Todas Fases 11–15, F12 |
| R5 | **Preact Signals mal usado** (señales recreadas por render, suscripciones sin limpieza o derivaciones costosas) | Re-renders innecesarios / fugas de UI | Spike documentado antes de stores; `signal`/`computed` a nivel de módulo, `useSignal` para estado local, `useSignalEffect` con limpieza y `batch` en actualizaciones múltiples; tests de conteo de renders y medidores fuera de señales reactivas | F12-13, F13-09, F13-10 |
| R6 | **Duplicación `--shadow-panel*` y convención `.dark` invertida** | Diseño incorrecto / toggle invertido | Tarea CSS dedicada para consolidar sombras; documentación + test E2E del tema (`Light` ⇒ `.dark` en `<html>`) | F12-03, F12-04, F15-21 |
| R7 | **Ausencia de GPU en CI para `wgpu`** | Falsos negativos o bloqueo | `try_new() -> Option`, tests GPU `#[ignore]`, CI sin adapter exige fallback CPU y pasa | F4-18, F4-19 |
| R8 | **Logs de fallo truncados en CI** | Diagnóstico pobre | `tee` a archivos + `failure-diagnosis.md` + `$GITHUB_STEP_SUMMARY` + artefacto `ci-logs`; simulación verificada con `simulate_failure` | F0-22, F0-23, F11-09 |
| R9 | **Tests headless sin tarjeta de sonido** | Imposibilidad de probar audio en CI | `HeadlessFileSink` + `MockDeviceProvider` + render WAV-in→WAV-out + `cpal` solo en `CpalSink` | F1-05, F6-02, F6-21, F11-08 |
| R10 | **`hot-plug` USB no simulable en CI** | Cobertura nula de desconexión | Abstracción `AudioDeviceProvider` con `MockDeviceProvider` y suite determinista de secuencias | F6-17, F11-06 |
| R11 | **ASIO propietario** | Compilación rota / problema legal | Feature `asio` opt-in solo Windows, sin SDK en repo público, nunca activa en CI; documentar build local | F0-26, F6-18 |
| R12 | **Opus no soportado por symphonia** (decode) | Perfiles Opus no reproducibles | Detección en F0-25 y fallback `FfmpegDecoder` en `radio-audio` y `radio-ingest` | F0-25, F6-07, F5-08 |
| R13 | **Memoria en pistas largas** (preload indiscriminado) | OOM / inestabilidad 24/7 | Umbral híbrido 5 min configurable; streaming por ring buffer; test de RSS acotado | F2-11, F6-06, F5-17 |
| R14 | **Allocs/locks/panics en callback** | Glitches en el aire (Prioridad #1) | Harness de contador de allocs + `catch_unwind`, ejecutado obligatoriamente en CI; revisión de código | F6-19, F11-07 |
| R15 | **Fallo del sistema de diagnóstico en CI** | Pérdida de logs útiles | Prueba real con input `simulate_failure` y descarga de artefacto | F11-09 |
| R16 | **Director ausente `design.jpg`/`styles.css`** | Bloqueo de fases de frontend | Prerrequisito F0-02 bloqueante; auditoría visual como primera tarea de Fase 12 | F0-02, F12-01 |
| R17 | **Vite/Vitest/oxlint con archivos `.js` generados** | Violación de "cero JavaScript" | Revisión en CI (`git ls-files` + lint de fronteras) y templates TS-only | F0-08, F0-12, F12-10 |
| R18 | **Coste/tiempo de CI con matrix UNIX** | Minutos de Actions | Matrix desactivada por defecto tras `enable_unix`; solo se activa al final; cache de Rust/pnpm | F0-17, F16-11, F16-12 |
| R19 | **Llavero del SO no disponible en CI** | Tests de claves imposibles | `KeyProvider` abstracto con fake para CI; test nativo `#[ignore]` local | F3-03, F11-01 |
| R20 | **`ts-rs` desincronizado con contrato** | Frontend con tipos obsoletos | Test de exportación + `git diff --exit-code` en CI | F10-03, F13-01 |
| R21 | **Regresión de rendimiento frontend** (listas, canvas) | Mala experiencia / Prioridad #2 | Virtualización probada, bundler budget script, medicióne fps Playwright, auditoría `contain` | F15-19 |
