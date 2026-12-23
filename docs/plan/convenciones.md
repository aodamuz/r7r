# Plan R7R — Convenciones de ejecución

> **Consulta bajo demanda.** Checklist fijo, comandos clave y definición de "hecho"; leer antes de cerrar una fase o cuando una tarea indique comando/validación.

## 9. Convenciones de ejecución

### 9.1 Checklist fijo antes de marcar cualquier tarea

- [ ] **CLI-first:** si existe CLI oficial para crear/instalar/añadir, se usa ese comando (`cargo new/add`, `pnpm create/add`, `pnpm tauri init/icon`, `gh api`, `cargo deny`, etc.). No se editan `package.json`/`Cargo.toml` para dependencias o versiones a mano.
- [ ] **Una responsabilidad por tarea:** no mezclar SQL + DSP + Rust + IPC + TS + CSS + CI en un mismo checkbox.
- [ ] **`ub-mode`:** aplicado y etiquetado solo en archivos `.ts`/`.tsx`; nunca en `.css` (`[ub-mode: NO]`).
- [ ] **Tests antes de build:** ningún cambio llega a `build-and-package` si `lint-and-typecheck` o `rust-tests` fallan (gate de `needs`).
- [ ] **CI remoto:** no ejecutar compilaciones pesadas ni la suite formal en la PC local del usuario; delegar en GitHub Actions y descargar artefactos/logs con `gh`.
- [ ] **Sin avanzar de fase con checks rojos:** cada fase cierra con su(s) job(s) en verde y sus criterios de aceptación verificados.
- [ ] **Cero Python:** ningún script auxiliar, test o tooling en Python; scripts de CI en TypeScript ejecutados con Node/`tsx`.
- [ ] **Nombres en inglés** para crates, módulos, paquetes, tipos, funciones, variables, comandos y commits; documentación y los archivos del plan en español.
- [ ] **Offline total:** ningún recurso remoto en runtime (fuentes, CSS, JS); FFmpeg y sidecars empaquetados.
- [ ] **Prioridad #1:** cualquier cambio en `radio-audio` debe demostrar con el harness `rt_safety` (F6-19/F11-07) que el callback sigue libre de I/O, locks, logs y allocs dinámicas.

### 9.2 Comandos clave de referencia

```bash
# Repositorio y CI
git status
gh run list --workflow ci-build.yml
gh run watch <run-id>
gh run download <run-id> -n <artifact> -D dist

# Rust (local ligero; la suite formal corre en CI; todo Cargo vive en src-tauri/)
cargo new --vcs none --lib src-tauri/crates/<crate>
cargo add -p <crate> <dep> [--features ...] --manifest-path src-tauri/Cargo.toml
cargo check --workspace --manifest-path src-tauri/Cargo.toml
cargo fmt --all --check --manifest-path src-tauri/Cargo.toml
cargo clippy --workspace --all-targets --manifest-path src-tauri/Cargo.toml -- -D warnings
cargo nextest run --workspace --manifest-path src-tauri/Cargo.toml --profile ci --no-fail-fast   # CI / con nextest instalado

# Frontend (app en la raíz + paquetes en packages/*)
pnpm create vite@latest . --template preact-ts
pnpm --filter <pkg> add [--save-dev] <dep...>
pnpm exec tsx scripts/new-package.ts <nombre> --type <shared|ui|block>
pnpm typecheck && pnpm lint:ts && pnpm test:ts && pnpm build

# Contrato Rust → TS
TS_RS_EXPORT_DIR=packages/shared-types/src/generated cargo test -p radio-api export_bindings --manifest-path src-tauri/Cargo.toml

# Release
gh workflow run ci-build.yml -f enable_unix=true
```

### 9.3 Definición de "hecho" por fase

1. Tareas de la fase marcadas `[x]` y con su comando CLI documentado.
2. Tests nuevos/actualizados verdes en `rust-tests` y/o `pnpm test:ts`.
3. `lint-and-typecheck` verde (fmt, clippy `-D warnings`, `tsc --noEmit`, `oxlint`, build).
4. `build-and-package` verde con artefacto descargable cuando aplique.
5. Documentación de la fase actualizada (`docs/*`, ADR si hubo decisión).
6. Sin regresiones en el vertical slice ni en el harness de audio en tiempo real.
