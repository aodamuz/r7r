# Fase 0 — Cimientos CLI, workspaces, `tauri-action`, gate de tests y licencias

> **Ubicación en el plan:** `00-cimientos.md` (1 de 17) · **Estado:** EN CURSO · **Tareas:** 28 (F0-01 – F0-28).
> Al completar todas sus tareas: mover este archivo a `docs/done/00-cimientos.md` y promover el siguiente `docs/todos/NN-*.md` (menor prefijo) a `docs/CURRENT.md`.

- [x] **[F0-01]** Inicializar repositorio Git público y remoto `origin`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.gitignore` (raíz), `README.md`
  - **Ignorar:** Agregar `.agents/skills/` y `.claude/skills/` a .gitignore
  - **Comando CLI (si aplica):** `git init -b main` → `gh repo create <owner>/<repo> --public --source=. --remote=origin` (verificar con `gh auth status`; push diferido a F0-17)
  - **Depende de:** Ninguna
  - **Detalle:** Crear `.gitignore` raíz con `target/`, `node_modules/`, `dist/`, `src-tauri/binaries/`, `ci-logs/`, `.agents/`, `*.db`, `*.keyfile`; `README.md` mínimo con enlace a `AGENTS.md` y `docs/CURRENT.md`.
  - **Aceptación / Test:** `git status` limpio tras el primer commit; `git remote -v` muestra `origin`; el repo es público.

- [x] **[F0-02]** Colocar activos de diseño de entrada (`design.jpg`, `styles.css`) en la raíz
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `design.jpg`, `styles.css` (raíz)
  - **Comando CLI (si aplica):** `N/A` (copia manual del usuario)
  - **Depende de:** F0-01
  - **Detalle:** El directorio está vacío al redactar este plan. Solicitar al usuario ambos archivos en la raíz; no modificar su contenido en esta tarea. Son bloqueantes para toda la Fase 12 y para la Fase 16 (iconos).
  - **Aceptación / Test:** `test -f design.jpg && test -f styles.css` y ambos versionados en git sin estar ignorados.

- [x] **[F0-03]** Instalar toolchain Rust estable con `rustfmt` y `clippy`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** (sistema), `rust-toolchain.toml` (creado en F0-06)
  - **Comando CLI (si aplica):** `rustup toolchain install stable --profile minimal --component rustfmt --component clippy` → `rustup default stable`
  - **Depende de:** Ninguna
  - **Detalle:** Dejar toolchain global lista para desarrollo local; CI usará su propia Action (F0-18).
  - **Aceptación / Test:** `cargo --version`, `cargo fmt --version`, `cargo clippy --version` devuelven versión.

- [x] **[F0-04]** Activar pnpm vía Corepack y crear raíz del workspace JS
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `package.json` (raíz), `pnpm-workspace.yaml`
  - **Comando CLI (si aplica):** `corepack enable` → crear manualmente `package.json` mínimo (`private: true`) → `corepack use pnpm@latest` (fija `packageManager` en `package.json`)
  - **Depende de:** F0-01
  - **Detalle:** `pnpm-workspace.yaml` con `packages: ["packages/*"]`; la app frontend vive en la raíz (que actúa como workspace root y paquete frontend) y no se declara como paquete hijo. Campos de configuración sin CLI equivalente se escriben manualmente; nunca dependencias.
  - **Aceptación / Test:** `pnpm --version` coincide con `packageManager`; `pnpm install` sin errores.

- [x] **[F0-05]** Crear Cargo Workspace raíz y los 8 crates base con `cargo new`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/Cargo.toml` (workspace), `src-tauri/crates/radio-{core,db,dsp,audio,scheduler,api}` (lib), `src-tauri/crates/radio-ingest` (bin), `src-tauri/crates/radio-cli` (bin)
  - **Comando CLI (si aplica):** `cargo new --vcs none --lib src-tauri/crates/radio-core` · `cargo new --vcs none --lib src-tauri/crates/radio-db` · `cargo new --vcs none --lib src-tauri/crates/radio-dsp` · `cargo new --vcs none --lib src-tauri/crates/radio-audio` · `cargo new --vcs none --lib src-tauri/crates/radio-scheduler` · `cargo new --vcs none --bin src-tauri/crates/radio-ingest` · `cargo new --vcs none --lib src-tauri/crates/radio-api` · `cargo new --vcs none --bin src-tauri/crates/radio-cli`; crear `src-tauri/Cargo.toml` con `[workspace]` `resolver = "3"` y `members = ["crates/*"]` (el package `radio-desktop` se añade en F0-07)
  - **Depende de:** F0-03
  - **Detalle:** `radio-ingest` expone además `src/lib.rs` para reutilizar su lógica en tests; `radio-cli` depende internamente de los demás crates. Todo Cargo (workspace, crates, lockfile, target) vive bajo `src-tauri/`.
  - **Aceptación / Test:** `cargo metadata --no-deps --format-version 1 --manifest-path src-tauri/Cargo.toml` lista los 8 paquetes; `cargo check --workspace --manifest-path src-tauri/Cargo.toml` compila sin warnings.

- [x] **[F0-06]** Configurar `Cargo.toml` del workspace: perfiles, lints y `rust-toolchain.toml`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/Cargo.toml`, `rust-toolchain.toml`
  - **Comando CLI (si aplica):** `N/A` (campos de configuración sin CLI equivalente)
  - **Depende de:** F0-05
  - **Detalle:** `[workspace.package]` con `version`, `edition = "2024"`, `license = "MIT"` (coherente con GPLv3 del sidecar FFmpeg solo como binario separado; revisar en F0-27); `[workspace.lints.clippy]` con reglas base; `[profile.release]` `lto = "thin"`, `codegen-units = 1`, `strip = "debuginfo"`; `rust-toolchain.toml` fijando canal `stable` + componentes `rustfmt`, `clippy`.
  - **Aceptación / Test:** `cargo fmt --all --check --manifest-path src-tauri/Cargo.toml` y `cargo clippy --workspace --all-targets --manifest-path src-tauri/Cargo.toml -- -D warnings` pasan en el esqueleto vacío.

- [x] **[F0-07]** Inicializar Tauri v2 en la raíz (`src-tauri`) con el CLI oficial
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/` (generado), `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`
  - **Comando CLI (si aplica):** `pnpm add -D -w @tauri-apps/cli` → `pnpm tauri init --help` para confirmar flags → `pnpm tauri init --ci --app-name r7r-radio --window-title "R7R Radio" --frontend-dist ../dist --dev-url http://localhost:1420 --before-dev-command "pnpm dev" --before-build-command "pnpm build"`
  - **Depende de:** F0-04, F0-05
  - **Detalle:** Añadir `[workspace]` (`resolver = "3"`, `members = ["crates/*"]`), `[workspace.package]`, `[workspace.lints.clippy]` y `[profile.release]` en `src-tauri/Cargo.toml` junto al package `radio-desktop`; fijar el nombre del crate a `radio-desktop` (campo sin CLI). No tocar dependencias a mano. `frontendDist` apunta a `../dist` (frontend en la raíz).
  - **Aceptación / Test:** `cargo check -p radio-desktop --manifest-path src-tauri/Cargo.toml` compila; `src-tauri/tauri.conf.json` contiene `frontendDist`, `devUrl` y `beforeBuildCommand` correctos.

- [x] **[F0-08]** Scaffold del frontend con Vite + Preact TS en la raíz
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** raíz (`index.html`, `src/main.tsx`, `src/App.tsx`, `vite.config.ts`, `tsconfig.json`, `package.json`, `public/`)
  - **Comando CLI (si aplica):** `pnpm create vite@latest . --template preact-ts` (scaffold temporal y traslado a la raíz) → `pnpm install`
  - **Depende de:** F0-04
  - **Detalle:** En `vite.config.ts` fijar `server.port = 1420`, `strictPort: true`, `clearScreen: false`, `host: TAURI_DEV_HOST || false`, HMR condicional y `watch.ignored: ["**/src-tauri/**"]`. Eliminar cualquier archivo `.js`/`.cjs` generado (solo `.ts`/`.tsx`). No usar `ub-mode` en CSS.
  - **Aceptación / Test:** `pnpm build` genera `dist/`; `pnpm dev` sirve en `http://localhost:1420`; `git ls-files "*.js" "*.cjs" "*.mjs"` vacío.

- [x] **[F0-09]** Instalar Tailwind CSS v4 (`@tailwindcss/vite`) y registrar el plugin en Vite
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `vite.config.ts`, `package.json` (raíz)
  - **Comando CLI (si aplica):** `pnpm add -D @tailwindcss/vite tailwindcss`
  - **Depende de:** F0-08
  - **Detalle:** Añadir `tailwindcss()` al array `plugins` de `vite.config.ts`; no crear `tailwind.config.js` (configuración en CSS por v4).
  - **Aceptación / Test:** `pnpm build` compila sin errores; no existe ningún `tailwind.config.*`.

- [x] **[F0-10]** Conectar `styles.css` raíz como entrada de Tailwind sin perder sus tokens
  - **Ámbito / Skill:** `CSS [ub-mode: NO]`
  - **Paquete / Archivos:** `styles.css` (raíz)
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-02, F0-09
  - **Detalle:** Al inicio de `styles.css` añadir `@import "tailwindcss";`, `@custom-variant dark (&:where(.dark, .dark *));`, `@source "./src";`, `@source "./packages/ui-*/src";`, `@source "./packages/block-*/src";`, `@source not "./src-tauri";`, `@source not "./.agents";`, `@source not "./docs";` (rutas relativas a la raíz donde vive `styles.css`). Preservar íntegro el resto del archivo.
  - **Aceptación / Test:** El CSS generado en `dist/assets/*.css` contiene utilidades Tailwind y la variante `.dark`; no se pierde ningún token existente.

- [x] **[F0-11]** Importar `styles.css`, instalar `@preact/signals` (Preact Signals) y `@tauri-apps/api`, y validar el pipeline CSS
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `src/main.tsx`, `vite.config.ts`
  - **Comando CLI (si aplica):** `pnpm add @preact/signals @tauri-apps/api`
  - **Depende de:** F0-10
  - **Detalle:** Importar `../styles.css` desde `src/main.tsx`; configurar en `vite.config.ts` el servidor para Tauri (`port: 1420`, `strictPort: true`, `host: TAURI_DEV_HOST || false`, HMR condicional y `watch.ignored: ["**/src-tauri/**"]`; ya no hace falta `server.fs.allow` al vivir el frontend en la raíz); añadir un `<div class="hidden dark:block">` de prueba temporal. La librería de estado es `@preact/signals`; **Zustand prohibido**.
  - **Aceptación / Test:** `pnpm build` genera CSS con la utilidad de prueba y el `.dark` resuelto; dev server sirve sin errores de fs.

- [x] **[F0-12]** Configurar TypeScript 100 % estricto (base compartida) y script `typecheck`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `tsconfig.base.json`, `tsconfig.json` (frontend raíz), `tsconfig.scripts.json` (scripts/CI), `package.json` (raíz)
  - **Comando CLI (si aplica):** `pnpm add -D -w typescript` (tsconfig se escribe manualmente: son campos sin CLI)
  - **Depende de:** F0-08
  - **Detalle:** `tsconfig.base.json` con `strict: true`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `jsxImportSource: "preact"`, `noEmit: true`. `tsconfig.json` extiende la base para `src/` y configs de Vite/Vitest; `tsconfig.scripts.json` cubre `scripts/**/*.ts` y `vitest.scripts.config.ts`. Cada paquete extiende la base. Prohibido `.js`.
  - **Aceptación / Test:** `pnpm typecheck` (`tsc --noEmit` + `tsc --noEmit -p tsconfig.scripts.json`) pasa; inyectar `const x: any` produce error de lint/ts.

- [x] **[F0-13]** Configurar lint de TypeScript con `oxlint`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `package.json` (raíz), `.oxlintrc.json`
  - **Comando CLI (si aplica):** `pnpm add -D -w oxlint` → verificar flags con `pnpm oxlint --help`
  - **Depende de:** F0-08
  - **Detalle:** Reglas: denegar `no-explicit-any`, `no-console` (permitido `error`/`warn`), `eqeqeq`, `import/no-duplicates` si soportada; script raíz `lint:ts` sobre `src packages scripts`.
  - **Aceptación / Test:** `pnpm lint:ts` pasa en el scaffold y falla ante un `any` introducido a propósito.

- [x] **[F0-14]** Configurar Vitest + jsdom + Testing Library para el frontend
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `vitest.config.ts` (raíz), `src/setupTests.ts`, `src/App.test.tsx`
  - **Comando CLI (si aplica):** `pnpm add -D vitest jsdom @testing-library/preact`
  - **Depende de:** F0-12
  - **Detalle:** `environment: "jsdom"`, `setupFiles`, `include: ["src/**/*.test.{ts,tsx}"]`, `globals: false`; script raíz `test` con `vitest run`. Test smoke que monta `App`.
  - **Aceptación / Test:** `pnpm test` pasa en verde y falla si el test se rompe.

- [x] **[F0-15]** Definir scripts raíz de `package.json` (dev, build, typecheck, lint, test, tauri)
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `package.json` (raíz)
  - **Comando CLI (si aplica):** `N/A` (campos sin CLI equivalente)
  - **Depende de:** F0-07, F0-12, F0-13, F0-14
  - **Detalle:** Scripts raíz: `dev` (`vite`), `build` (`tsc --noEmit && vite build`), `preview` (`vite preview`), `typecheck` (`tsc --noEmit && tsc --noEmit -p tsconfig.scripts.json`), `lint:ts` (`oxlint src packages scripts`), `test` (`vitest run`), `test:scripts` (`vitest run --config vitest.scripts.config.ts`), `test:ts` (`pnpm test && pnpm test:scripts`), `tauri` (`tauri`). Todos los comandos usados por CI deben existir aquí. (`pnpm -r --if-present` falla mientras `packages/*` esté vacío; se reintroducirá cuando existan paquetes en F12–F13.)
  - **Aceptación / Test:** Ejecutar cada script localmente sin errores; CI los invocará tal cual.

- [x] **[F0-16]** Verificar y fijar por SHA la última versión de `tauri-apps/tauri-action` y Actions auxiliares
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/versions.md`
  - **Comando CLI (si aplica):** `gh api repos/tauri-apps/tauri-action/releases/latest --jq '.tag_name'` · `gh api repos/tauri-apps/tauri-action/git/ref/tags/<tag> --jq '.object.sha'` · repetir para `actions/checkout`, `actions/setup-node`, `actions/upload-artifact`, `pnpm/action-setup`, `dtolnay/rust-toolchain`, `Swatinem/rust-cache`, `taiki-e/install-action`
  - **Depende de:** F0-01
  - **Detalle:** Registrar fecha, tag y SHA de cada Action en `docs/versions.md`. **No** hardcodear versiones sin verificarlas; los workflows usarán `@<SHA> # <tag>`.
  - **Aceptación / Test:** `docs/versions.md` contiene SHA verificables con `gh api` a la fecha de creación.

- [x] **[F0-17]** Crear workflow `.github/workflows/ci-build.yml` con gate estricto y matriz Windows activa
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** `N/A` (YAML; validar sintaxis con el propio run de GitHub o `pnpm dlx yaml-lint`)
  - **Depende de:** F0-15, F0-16
  - **Detalle:** `on: push, pull_request, workflow_dispatch` con inputs `enable_unix` (default `false`) y `simulate_failure` (default `false`). `permissions: contents: read` global. `concurrency` por ref. Jobs: `lint-and-typecheck` → `rust-tests` (`needs: [lint-and-typecheck]`) → `build-and-package` (`needs: [lint-and-typecheck, rust-tests]`), todos `runs-on: windows-latest`. Jobs `build-linux`/`build-macos` (`x86_64` + `aarch64`) preparados con `if: inputs.enable_unix == true` (placeholder hasta F16-11).
  - **Aceptación / Test:** Push a `main` dispara el workflow; los 3 jobs aparecen en orden de dependencia (aunque el build aún sea esqueleto).

- [x] **[F0-18]** Implementar job `lint-and-typecheck`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** `N/A` (pasos: `actions/checkout@<SHA>`, `pnpm/action-setup@<SHA>`, `actions/setup-node@<SHA>` node 24 cache pnpm, `dtolnay/rust-toolchain@<SHA>` stable + rustfmt + clippy, `Swatinem/rust-cache@<SHA>` con `workspaces: src-tauri -> target`, `pnpm install --frozen-lockfile`)
  - **Depende de:** F0-17
  - **Detalle:** Pasos obligatorios: `cargo fmt --all --check --manifest-path src-tauri/Cargo.toml`, `cargo clippy --workspace --all-targets --manifest-path src-tauri/Cargo.toml -- -D warnings`, `pnpm typecheck`, `pnpm lint:ts`, `pnpm build`. Cualquier fallo bloquea `rust-tests`.
  - **Aceptación / Test:** Run verde; forzar un warning de clippy debe hacer fallar el job y detener la cadena.

- [x] **[F0-19]** Implementar job `rust-tests` con `cargo nextest` + JUnit + backtrace completo
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `src-tauri/.config/nextest.toml`
  - **Comando CLI (si aplica):** Paso `taiki-e/install-action@<SHA>` con tool `nextest` → `cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml --profile ci --no-fail-fast` con env `RUST_BACKTRACE=full`
  - **Depende de:** F0-18
  - **Detalle:** `src-tauri/.config/nextest.toml` con perfil `ci`: `fail-fast = false`, `slow-timeout = { period = "60s", terminate-after = 3 }`, sección `[profile.ci.junit] path = "junit.xml"` (relativo a la raíz del workspace `src-tauri`, por lo que el informe queda en `src-tauri/target/nextest/ci/junit.xml`). Este job es gate obligatorio del build.
  - **Aceptación / Test:** El run produce `src-tauri/target/nextest/ci/junit.xml`; un test fallido en `radio-core` impide ejecutar `build-and-package`.

- [x] **[F0-20]** Implementar script TS `scripts/ci/fetch-ffmpeg.ts` para compilar/verificar FFmpeg audio-only (LGPL)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `scripts/ci/fetch-ffmpeg.ts`, `scripts/ci/ffmpeg.lock.json`, `scripts/ci/fetch-ffmpeg.test.ts`, `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** job `build-ffmpeg` en `ubuntu-24.04` (`apt-get install binutils-mingw-w64-x86-64 g++-mingw-w64-x86-64 gcc-mingw-w64-x86-64 libz-mingw-w64-dev make nasm pkg-config win-iconv-mingw-w64-dev xz-utils`) → `node scripts/ci/fetch-ffmpeg.ts --target x86_64-pc-windows-msvc`
  - **Depende de:** F0-12, F0-13
  - **Detalle:** Descarga fuentes fijadas por URL + SHA-256 en `ffmpeg.lock.json` (FFmpeg 9.1, LAME 3.100, libogg 1.3.6, libvorbis 1.3.7, Opus 1.6), verifica cada hash y compila estáticamente con mingw-w64 **sin `--enable-gpl`** (`--enable-cross-compile`, `--pkg-config=pkg-config`, `--pkg-config-flags=--static`, `--extra-libs=-liconv`). Configure audio-first orientado a offline: `--disable-everything --disable-network --disable-autodetect`; protocolos solo `file,pipe`; decoders `mp3*,aac*,flac,alac,vorbis,opus,pcm*,ac3,eac3,wavpack,wmav1,wmav2,mjpeg,png,webp,bmp`; encoders `aac,flac,alac,pcm*,libmp3lame,libopus,libvorbis,mjpeg,png`; parsers `aac,flac,mpegaudio,opus,vorbis,mjpeg,png`; demuxers `mp3,aac,flac,ogg,matroska,mov,wav,aiff,caf,asf,ffmetadata,image2,mjpeg,image_png_pipe`; muxers `mp3,adts,flac,ogg,opus,matroska,mp4,ipod,wav,aiff,caf,ffmetadata,image2,mjpeg,null`; bsf `aac_adtstoasc`; filtros `aresample,aformat,anull,atrim,afade,volume,loudnorm,dynaudnorm,pan,channelmap,channelsplit,amerge,showwavespic,showspectrumpic,scale,format,null`; `--enable-ffmpeg --enable-ffprobe --enable-swresample --enable-swscale --enable-avfilter --enable-zlib --enable-iconv`. Ajustes de compatibilidad con FFmpeg 9.1 respecto a la línea de configure investigada: el demuxer `png_pipe` se llama `image_png_pipe` en configure (en CLI sigue siendo `png_pipe`) y el BSF `mp3_header_decompress` ya no existe. Instala `src-tauri/binaries/ffmpeg-<triple>.exe` (stripped) y `ffmpeg-LICENSE.txt` con avisos LGPL/BSD de FFmpeg, LAME, libogg, libvorbis y Opus. Sustituye al binario GyanD essentials de 105 MB para reducir el peso del instalador y distribución.
  - **Aceptación / Test:** `pnpm test:scripts` verde (tests de hash, parseo, lock y flags de configure); job `build-ffmpeg` verde en `ubuntu-24.04` (los paquetes mingw `libz`/`win-iconv` no existen en Ubuntu 26.04); en Windows, `Verify FFmpeg audio-only sidecar` valida versión, encoders (`libmp3lame`, `libopus`, `libvorbis`, `aac`, `flac`, `alac`, `mjpeg`, `png`), decoders (audio + `mjpeg`/`png`/`webp`/`bmp`), filtros (`aresample`, `loudnorm`, `dynaudnorm`, `showwavespic`, `showspectrumpic`, `scale`) y protocolos `file`/`pipe`, y transcodifica+decodifica realmente MP3, Opus, Vorbis, AAC y FLAC desde un WAV sintético, además de renderizar `wave.png` con `showwavespic`.

- [x] **[F0-21]** Implementar job `build-and-package` con `tauri-action`, sidecar target-triple y artefactos descargables
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`, `src-tauri/tauri.conf.json`
  - **Comando CLI (si aplica):** `cargo build --release -p radio-ingest --target x86_64-pc-windows-msvc --manifest-path src-tauri/Cargo.toml` → `cp src-tauri/target/x86_64-pc-windows-msvc/release/radio-ingest.exe src-tauri/binaries/radio-ingest-x86_64-pc-windows-msvc.exe` → descarga del artefacto `ffmpeg-x86_64-pc-windows-msvc` del job `build-ffmpeg` → verificación PowerShell del sidecar FFmpeg → `tauri-apps/tauri-action@<SHA>` con `args: --target x86_64-pc-windows-msvc` (la acción detecta `src-tauri` y su workspace; `rust-cache` usa `workspaces: src-tauri -> target`)
  - **Depende de:** F0-19, F0-20
  - **Detalle:** `tauri.conf.json` con `bundle.externalBin: ["binaries/radio-ingest", "binaries/ffmpeg"]`. El job `build-and-package` depende de `lint-and-typecheck`, `rust-tests` y `build-ffmpeg`; verifica el FFmpeg audio-first en Windows (versión, encoders/decoders/filtros, protocolos `file`/`pipe`, transcodificación+decodificación real MP3/Opus/Vorbis/AAC/FLAC y render `showwavespic`); empaqueta instaladores NSIS/MSI, asienta exactamente 5 archivos sueltos en `windows-x64` (`radio-desktop.exe`, `radio-ingest-<triple>.exe`, `ffmpeg-<triple>.exe`, `r7r-radio_<ver>_x64-setup.exe`, `r7r-radio_<ver>_x64_en-US.msi`) y los sube con `actions/upload-artifact` en cada push/PR; *draft release* solo en tags (`permissions: contents: write` acotado al job). Build sin firma en dev.
  - **Aceptación / Test:** Run verde en `main` (run `51248834183`); el artefacto descargado `windows-x64` contiene exactamente 5 archivos: instaladores NSIS/MSI + `radio-desktop.exe` + binarios sidecar con sufijo target triple (`ffmpeg-x86_64-pc-windows-msvc.exe` 9.136.640 B ≈ 9,14 MB, ~91 % menor que los 105 MB del build GyanD essentials).

- [x] **[F0-22]** Implementar script TS `scripts/ci/failure-report.ts` (diagnóstico automático de fallos para IA)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `scripts/ci/failure-report.ts`, `scripts/ci/failure-report.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/ci/failure-report.ts --job <job> --logs-dir ci-logs --junit <ruta> --commands "<comandos>"`
  - **Depende de:** F0-12, F0-13
  - **Detalle:** Genera `ci-logs/<job>/`: salida cruda (`rust-tests.log`, etc.), `metadata.json` (commit SHA, OS, rama, comandos exactos, fecha) y `failure-diagnosis.md` listo para pegar a un agente de IA (test fallido, archivo:línea, fragmento de pánico/backtrace, comando de reproducción). Escribe resumen legible en `$GITHUB_STEP_SUMMARY`. Parsear JUnit XML y salida de nextest sin dependencias pesadas.
  - **Aceptación / Test:** Tests unitarios con JUnit y log de ejemplo generan `failure-diagnosis.md` con nombre del test y comando de reproducción.

- [ ] **[F0-23]** Integrar captura automática `if: failure()` y subida de `ci-logs/` en los tres jobs
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.github/workflows/ci-build.yml`
  - **Comando CLI (si aplica):** Pasos con `if: failure()`: `actions/upload-artifact@<SHA>` (`name: ci-logs-${{ github.job }}`, `path: ci-logs/`, `retention-days: 14`)
  - **Depende de:** F0-21, F0-22
  - **Detalle:** Los comandos de test/lint/build escriben simultáneamente a consola y a `ci-logs/` (`bash` con `set -o pipefail` y `tee`, o `$LASTEXITCODE` en PowerShell). Si el job falla: ejecutar `failure-report.ts`, publicar `$GITHUB_STEP_SUMMARY` y subir artefacto. Aplicar en `lint-and-typecheck`, `rust-tests` y `build-and-package`.
  - **Aceptación / Test:** Revisión de YAML + verificación real en F11-09 (`simulate_failure`).

- [ ] **[F0-24]** Validación temprana de SQLCipher + OpenSSL vendored en `windows-latest`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/crates/radio-db/Cargo.toml`, `src-tauri/crates/radio-db/src/lib.rs`, `src-tauri/crates/radio-db/tests/sqlcipher_smoke.rs`, `docs/adr/0002-sqlcipher-windows.md`
  - **Comando CLI (si aplica):** `cargo add -p radio-db rusqlite --features bundled-sqlcipher-vendored-openssl --manifest-path src-tauri/Cargo.toml`
  - **Depende de:** F0-05, F0-19
  - **Detalle:** Test mínimo: abrir DB cifrada con `PRAGMA key`, crear tabla, insertar, cerrar, reabrir con clave correcta (ok) y con clave errónea (error). Medir tiempo de compilación en CI y documentar decisión (vendored-openssl vs alternativa) en el ADR. Riesgo conocido: OpenSSL vendored necesita Perl/NASM en el runner (presentes en `windows-latest`); si falla, evaluar y documentar plan B antes de continuar.
  - **Aceptación / Test:** Job `rust-tests` verde con el test pasando y caché de compilación funcionando entre runs.

- [ ] **[F0-25]** Validación temprana de `symphonia` (decodificación nativa) en CI
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/crates/radio-dsp/Cargo.toml`, `src-tauri/crates/radio-dsp/tests/symphonia_smoke.rs`, `src-tauri/crates/radio-dsp/tests/fixtures/`
  - **Comando CLI (si aplica):** `cargo add -p radio-dsp symphonia --features aac,mp3,flac,wav,ogg,vorbis,isomp4,pcm,adpcm --manifest-path src-tauri/Cargo.toml` (confirmar nombres con `cargo add symphonia -p radio-dsp --features` si difieren)
  - **Depende de:** F0-05, F0-19
  - **Detalle:** Fixtures pequeños y licenciables (WAV generado en test; uno de MP3/FLAC/OGG/Opus). Confirmar en test que Opus **no** está soportado por symphonia y dejarlo documentado para el fallback por FFmpeg (F6-07). Test decodifica al menos WAV + un formato comprimido.
  - **Aceptación / Test:** `rust-tests` verde; el test reporta sample rate, canales y frames decodificados.

- [x] **[F0-26]** Declarar feature flag `asio` aislado (sin romper el build por defecto)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/crates/radio-audio/Cargo.toml`, `src-tauri/crates/radio-audio/src/lib.rs`, `docs/adr/0005-asio.md`
  - **Comando CLI (si aplica):** `N/A` (`[features] asio = []` es campo de configuración sin CLI; se conectará a `cpal/asio` en F6-18)
  - **Depende de:** F0-05
  - **Detalle:** Módulo `asio` vacío con `#[cfg(feature = "asio")]`; documentar que el SDK propietario Steinberg **no** se sube al repo público y que la feature es opt-in y solo Windows.
  - **Aceptación / Test:** `cargo check -p radio-audio --manifest-path src-tauri/Cargo.toml` y `cargo check -p radio-audio --features asio --manifest-path src-tauri/Cargo.toml` compilan; el job por defecto nunca activa `asio`.

- [ ] **[F0-27]** Auditoría de licencias: `cargo-deny`, evidencia de licencia de FFmpeg audio-only y `THIRD_PARTY_NOTICES.md`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `deny.toml`, `THIRD_PARTY_NOTICES.md`, `docs/licenses/ffmpeg-evidence.txt`
  - **Comando CLI (si aplica):** `cargo install cargo-deny --locked` → `cargo deny init` → `cargo deny check licenses` (desde `src-tauri/` o con `--manifest-path src-tauri/Cargo.toml`) · `ffmpeg -L` / `ffmpeg -version` / `ffmpeg -encoders` (grep `aac`) volcados a `docs/licenses/ffmpeg-evidence.txt`
  - **Depende de:** F0-20, F0-24, F0-25
  - **Detalle:** Documentar que el sidecar FFmpeg audio-only se compila sin `--enable-gpl` (LGPLv2.1+), con LAME 3.100 (LGPLv2.0), libogg 1.3.6, libvorbis 1.3.7 y Opus 1.6 (BSD-3-Clause), según las fuentes/hashes de `scripts/ci/ffmpeg.lock.json` y el `ffmpeg-LICENSE.txt` generado; confirmar encoder `aac` nativo, ausencia del SDK ASIO en el repo, y política de distribución (sidecar separado vía `externalBin`, no enlazado). Añadir paso `cargo deny check licenses` (o adjudicación) al job lint cuando esté estable.
  - **Aceptación / Test:** `cargo deny check licenses` pasa; `THIRD_PARTY_NOTICES.md` incluye versión/hashes de las fuentes FFmpeg y libs, conclusión de licencia LGPL y texto/ubicación de las licencias.

- [x] **[F0-28]** Documentar arquitectura base y ADRs iniciales
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/architecture.md`, `docs/adr/0001-cli-first.md`, `docs/adr/0003-codecs-symphonia-ffmpeg.md`, `docs/adr/0004-state-storage.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-26
  - **Detalle:** `docs/architecture.md` replica el diagrama y flujos de `docs/plan/arquitectura.md` con enlaces a ADRs; ADR 0003 documenta symphonia nativo + FFmpeg solo desde `radio-ingest` + fallback de decode Opus; ADR 0004 documenta layout de datos (`metadata.db`, `vault_NNNN.db`, `covers/`, `logs/`).
  - **Aceptación / Test:** Documentos revisados y enlazados desde `README.md`.
