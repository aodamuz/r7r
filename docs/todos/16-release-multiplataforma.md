# Fase 16 — Empaquetado final (`tauri-action`), documentación del binario y activación multiplataforma

> **Ubicación en el plan:** `16-release-multiplataforma.md` (17 de 17) · **Tareas:** 14 (F16-01 – F16-14).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/16-release-multiplataforma.md`.

- [ ] **[F16-01]** Generar iconos de la aplicación a partir del activo de diseño con el CLI de Tauri
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `app-icon.png` (raíz, 1024×1024), `src-tauri/icons/*`, `src-tauri/tauri.conf.json`
  - **Comando CLI (si aplica):** `ffmpeg -i design.jpg -vf "crop=<lado>:<lado>:<x>:<y>,scale=1024:1024" -frames:v 1 app-icon.png` (recorte cuadrado del motivo según `design.jpg`; alternativa si el diseño ya trae icono: usar ese activo) → `pnpm tauri icon app-icon.png`
  - **Depende de:** F0-02, F0-07
  - **Detalle:** Configurar `bundle.icon` en `tauri.conf.json` con el set generado (ico, icns, pngs); verificar que el icono se vea en instalador NSIS/MSI.
  - **Aceptación / Test:** Build de CI genera instalador con icono; archivos `src-tauri/icons` versionados.

- [ ] **[F16-02]** Implementar job de release en `ci-build.yml`: *draft GitHub Release* con `tauri-action` solo en tags
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** Paso `tauri-apps/tauri-action@<SHA>` con `tagName`, `releaseName`, `releaseBody`, `releaseDraft: true`, `prerelease: false`; `permissions: contents: write` solo en `build-and-package` y solo condicionado a `startsWith(github.ref, 'refs/tags/v')`
  - **Depende de:** F0-21, F15-17, F11-12
  - **Detalle:** En push/PR sigue subiendo artefactos sin crear release; en tag `v*` publica *draft release* con instaladores Windows (NSIS/MSI) adjuntos y cuerpo generado con notas; mantiene gate estricto previo; nunca se ejecuta release si fallan lint o tests.
  - **Aceptación / Test:** Push de tag de prueba crea draft release descargable con instalador; push normal no crea release.

- [ ] **[F16-03]** Generar y publicar checksums SHA-256 de todos los artefactos de release
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `SHA256SUMS.txt` (artefacto/release)
  - **Comando CLI (si aplica):** En Windows PowerShell: `Get-FileHash -Algorithm SHA256 <archivos> | ForEach-Object { "{0}  {1}" -f $_.Hash.ToLower(), (Split-Path $_.Path -Leaf) } | Set-Content SHA256SUMS.txt` (o script TS `scripts/ci/checksums.ts` con `node:crypto` si se prefiere portable)
  - **Depende de:** F16-02
  - **Detalle:** Subir `SHA256SUMS.txt` como artefacto y adjuntarlo al draft release; documentar verificación en Windows (`certutil -hashfile`) y Linux/macOS (`sha256sum -c`).
  - **Aceptación / Test:** Checksums coinciden con los archivos descargados; documento de verificación enlazado en F16-06.

- [ ] **[F16-04]** Integrar definitivamente `FFmpeg essentials` y `radio-ingest` en el empaquetado final (gate completo)
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `src-tauri/tauri.conf.json`, `THIRD_PARTY_NOTICES.md`
  - **Comando CLI (si aplica):** `N/A` (orquesta F0-20 `fetch-ffmpeg.ts`, `cargo build --release -p radio-ingest --target x86_64-pc-windows-msvc`, copia a `src-tauri/binaries/radio-ingest-<triple>.exe`, `tauri-action`)
  - **Depende de:** F16-02, F0-27, F10-08, F15-17
  - **Detalle:** Verificar versión/hash pineados de FFmpeg, presencia de licencia en `THIRD_PARTY_NOTICES.md` y en recursos del instalador, que el sidecar arranca desde la ruta empaquetada y que el instalador final contiene todos los binarios; cachear descarga/compilación para no exceder tiempos.
  - **Aceptación / Test:** Instalador descargado en Windows: instalar → importar un archivo real (MP3/FLAC) → reproducir → verificar sidecar/ffmpeg en `Program Files`/app dir.

- [ ] **[F16-05]** Completar `docs/architecture.md` (diagramas y mapa de crates/paquetes definitivos)
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/architecture.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F15-17, F16-04
  - **Detalle:** Actualizar con la estructura real final (crates, paquetes `packages/*`, flujos de datos/control, layout de archivos de usuario, modelo de seguridad, puntos de extensión TTS/LAN); enlazar ADRs y este TODO.
  - **Aceptación / Test:** Documento coherente con el árbol real (`cargo metadata`, `pnpm -r list`).

- [ ] **[F16-06]** Escribir `docs/ci-and-artifacts.md`: descargar, ejecutar e interactuar con el binario compilado en la nube
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/ci-and-artifacts.md`
  - **Comando CLI (si aplica):** `gh run list --workflow ci-build.yml` · `gh run download <run-id> -D dist` · `gh release download <tag>` (ejemplos documentados)
  - **Depende de:** F16-03, F16-04
  - **Detalle:** Guía exhaustiva sin compilar Rust local: cómo se dispara el pipeline (push/PR/tag/`workflow_dispatch` con `enable_unix`/`simulate_failure`), cómo descargar artefactos y releases, requisitos de Windows, instalación, primer arranque (llavero/contraseña), verificación de checksums, recogida de logs (`%APPDATA%/.../logs`), interpretación de fallos de CI (`ci-logs`, `failure-diagnosis.md`) y cómo reproducir localmente con `radio-cli`.
  - **Aceptación / Test:** Un usuario externo sin Rust sigue la guía de principio a fin.

- [ ] **[F16-07]** Escribir `docs/ipc-contract.md`: comandos IPC, eventos y tipos
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/ipc-contract.md`, `docs/examples/ipc-client.ts` (ejemplo TS compilable si aplica)
  - **Comando CLI (si aplica):** `TS_RS_EXPORT_DIR=... cargo test -p radio-api export_bindings` (referencia de regeneración)
  - **Depende de:** F10-03, F15-17
  - **Detalle:** Tabla completa de comandos Tauri (`api_*`), petición/respuesta, errores tipados por código, lista de eventos (`radio://event`) con esquema `RadioEvent` y frecuencia; ejemplos de uso desde `@tauri-apps/api` y desde WebSocket local; versionado `api_version`.
  - **Aceptación / Test:** Cada tipo documentado existe en `packages/shared-types/src/generated` (verificación manual/CI de enlaces).

- [ ] **[F16-08]** Escribir `docs/cli-and-local-api.md`: flags de `radio-ingest` y `radio-cli` + servidor local opcional
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/cli-and-local-api.md`
  - **Comando CLI (si aplica):** `radio-ingest --help` · `radio-cli --help` (salidas volcadas al doc)
  - **Depende de:** F5-02, F1-06, F10-04, F10-05, F11-08
  - **Detalle:** Referencia de flags y códigos de salida de ambos binarios con ejemplos reales; documentación del servidor WebSocket/HTTP local opcional (activar, token, `ws://127.0.0.1:<port>/ws`, mensajes request/response/eventos, ejemplo con `websocat` o script TS), dejando claro que está desactivado por defecto.
  - **Aceptación / Test:** Ejemplos verificados contra los binarios reales descargados de CI.

- [ ] **[F16-09]** Escribir `docs/user-guide.md`: operación diaria de la radio
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/user-guide.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F15-17
  - **Detalle:** Flujo de trabajo: importar biblioteca, categorías, perfiles de códec y estimación de disco, crear programación/parrilla/reglas de publicidad/rotación/dar la hora, operación con decks y cartwall, salidas (dispositivos, Icecast, monitor remoto, micrófono, aircheck), failover y recuperación, respaldo/exportación de keyfile, consulta/verificación/exportación del As-Run Log.
  - **Aceptación / Test:** Guía revisada contra la UI real; capturas de `docs/visual-reference/`.

- [ ] **[F16-10]** Auditoría de portabilidad del código (`#[cfg(...)]`, APIs de SO, rutas)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/**/src/**`, `docs/portability.md`
  - **Comando CLI (si aplica):** `N/A` (revisión de código; futura comprobación real con matrix de F16-11)
  - **Depende de:** F7-09, F8-07, F9-08, F10-14
  - **Detalle:** Revisar que todo código específico de SO esté aislado con `#[cfg(windows)]`/`#[cfg(unix)`/`#[cfg(target_os = ...)]` (prioridad del sidecar, keyring features, WASAPI vs CoreAudio/PulseAudio vía cpal, bloqueo de archivos, separadores de rutas con `PathBuf`, nombres de binarios con `.exe` por target); sin dependencias de APIs solo-Linux; documentar supuestos y pendientes por SO en `docs/portability.md`.
  - **Aceptación / Test:** Revisión con checklist completada; búsqueda de `std::os::unix`/`windows` fuera de módulos `#[cfg]` vacía.

- [ ] **[F16-11]** Activar la matriz multiplataforma (Linux `x86_64`/`ARM64`, macOS `x86_64`/`ARM64`) tras input `enable_unix`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `scripts/ci/fetch-ffmpeg.ts`, `scripts/ci/ffmpeg.lock.json`
  - **Comando CLI (si aplica):** Jobs `runs-on: [ubuntu-22.04, macos-14, macos-13]` con `if: inputs.enable_unix == true`; `rustup target add aarch64-apple-darwin` / `aarch64-unknown-linux-gnu` (cross-compile con `cross` si necesario); ampliar `fetch-ffmpeg.ts` con URLs/SHA por SO; instalación de dependencias de sistema Linux (webkit2gtk, libsoup, openssl/build-essential según Tauri v2 docs)
  - **Depende de:** F16-10, F16-04
  - **Detalle:** Dejar la matriz escrita y desactivada por defecto (coste/tiempo); los binarios sidecar deben seguir la convención de target triple por plataforma; builds sin firma.
  - **Aceptación / Test:** `workflow_dispatch` con `enable_unix=true` ejecuta lint/tests/build en Linux y macOS y produce instaladores (o deja documentados bloqueos concretos por plataforma para iterar).

- [ ] **[F16-12]** Validar activación multiplataforma con un `workflow_dispatch` real y documentar resultados
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/portability.md`, `docs/ci-and-artifacts.md`
  - **Comando CLI (si aplica):** `gh workflow run ci-build.yml -f enable_unix=true` → `gh run watch` → `gh run download <run-id>`
  - **Depende de:** F16-11
  - **Detalle:** Ejecutar la matriz UNIX al final del proyecto, corregir incompatibilidades (`cfg`, dependencias nativas, ffmpeg por SO) y documentar en `docs/ci-and-artifacts.md` cómo activarla/desactivarla; confirmar que el flujo Windows por defecto no cambia.
  - **Aceptación / Test:** Al menos un run UNIX verde (o issues documentados con causa); Windows sigue verde y activo por defecto.

- [ ] **[F16-13]** Auditoría final de licencias y cierre de `THIRD_PARTY_NOTICES.md`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `THIRD_PARTY_NOTICES.md`, `docs/licenses/`
  - **Comando CLI (si aplica):** `cargo deny check licenses` · `cargo about generate about.hbs > docs/licenses/rust-deps.html` (si se instala `cargo install cargo-about --locked`) · `pnpm dlx license-checker --json > docs/licenses/js-deps.json` (o herramienta equivalente para workspace)
  - **Depende de:** F16-04
  - **Detalle:** Inventario final: crates Rust, paquetes TS (incluidas fuentes `@fontsource` OFL/Apache-2.0), FFmpeg essentials (licencia real verificada, GPLv3 o LGPL, encoder AAC nativo, ausencia de SDK ASIO), textos de licencia referenciados y estrategia de distribución (sidecars separados).
  - **Aceptación / Test:** `cargo deny` verde; `THIRD_PARTY_NOTICES.md` completo para el release.

- [ ] **[F16-14]** Checklist final de aceptación integral del proyecto
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/release-checklist.md`
  - **Comando CLI (si aplica):** `gh run list --workflow ci-build.yml --limit 1` (último run verde)
  - **Depende de:** F16-01, F16-02, F16-03, F16-04, F16-05, F16-06, F16-07, F16-08, F16-09, F16-12, F16-13
  - **Detalle:** Verificar y firmar: gate `lint-and-typecheck` → `rust-tests` → `build-and-package` verde; vertical slice reproducible; instalador final con sidecars; release draft + checksums; documentación completa; vertical slice + E2E visual; riesgos residuales aceptados.
  - **Aceptación / Test:** Checklist completada en el release `v0.1.0`.
