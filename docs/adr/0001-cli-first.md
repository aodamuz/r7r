# ADR 0001 — CLI-first estricto

- **Estado:** Aceptado
- **Fecha:** 2026-12-22
- **Ámbito:** todo el repositorio

## Contexto

El proyecto mezcla Rust (Cargo workspace), Node/pnpm (monorepo TS) y Tauri v2. Editar a
mano versiones, dependencias o ficheros generados provoca deriva entre `Cargo.lock`,
`pnpm-lock.yaml` y la configuración real, y dificulta auditorías de licencias y
suministro.

## Decisión

- Toda acción con CLI oficial se ejecuta con ese CLI: `cargo new`, `cargo add`,
  `pnpm create`, `pnpm add`, `pnpm tauri init`, `gh api`, `tauri icon`, `cargo deny`,
  `pnpm approve-builds`, etc.
- Prohibido editar `package.json` o `Cargo.toml` para añadir dependencias o versiones a
  mano. Solo se escriben a mano campos sin CLI equivalente: `[workspace]`, scripts,
  perfiles, `[features]`, herencia `workspace = true`, `allowBuilds`, `packageManager`.
- Las Actions se fijan por SHA verificado y los artefactos externos por URL + SHA-256
  (ver `scripts/ci/ffmpeg.lock.json`).

## Consecuencias

- Los cambios de dependencias quedan reflejados en los lockfiles por construcción.
- Los comandos CLI quedan documentados en las tareas del plan y reproducidos por CI.
- Cualquier excepción debe justificarse como "campo sin CLI equivalente".
