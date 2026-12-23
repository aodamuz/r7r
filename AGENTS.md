# AGENTS.md — R7R · Sistema Profesional de Automatización y Emisión de Radio

> **Backend:** 100 % Rust · Cargo Workspace desacoplado · Tauri v2 · SQLite + SQLCipher · symphonia + FFmpeg essentials · sidecar `radio-ingest`.
> **Frontend:** 100 % TypeScript estricto (cero JavaScript) · monorepo `pnpm` · Preact · Tailwind CSS v4 · Preact Signals (`@preact/signals`) · `<canvas>` para todo movimiento.
> **Cero Python.** Compilación pesada y tests formales delegados a GitHub Actions con `https://github.com/tauri-apps/tauri-action`.
> **Idioma:** planificación en español; identificadores de código, crates, paquetes, tipos, funciones, comandos y commits en inglés.

## Regla de lectura obligatoria — PROHIBIDO leer todos los archivos del plan

El plan está dividido por concepto en 17 archivos cortos para no saturar la ventana de contexto. **Está prohibido** leer en masa, concatenar, listar con contenido o volcar en un mismo turno varios archivos de `docs/todos/`, `docs/done/` o `docs/plan/`.

- En cada turno lee **solo** `AGENTS.md` (este archivo) y `docs/CURRENT.md`.
- `docs/todos/*.md`: **no se leen**. Un archivo de `todos/` solo se lee cuando se promueve a `docs/CURRENT.md`.
- `docs/done/*.md`: **no se releen**; solo consulta histórica puntual si el usuario lo pide.
- `docs/plan/*.md`: consulta **bajo demanda** y solo del fragmento mínimo necesario (p. ej. la fila del riesgo concreto en `riesgos.md` o los comandos clave en `convenciones.md`).
- Para saber qué sigue no hace falta abrir `docs/todos/`: el orden completo está en la tabla de este archivo.

## Estructura del plan

```
AGENTS.md                # este archivo: reglas, prohibición de lectura y orden de conceptos
docs/
  CURRENT.md             # concepto en curso: ÚNICO archivo de tareas que se lee y edita
  todos/                 # conceptos pendientes (prefijo NN = orden de ejecución)
  done/                  # conceptos completados (mismo nombre NN-concepto.md; .gitkeep inicial)
  plan/
    arquitectura.md      # mapa ASCII, flujos principales y tabla de fases
    riesgos.md           # matriz de riesgos R1–R21 y validaciones en CI
    convenciones.md      # checklist fijo, comandos clave y definición de "hecho"
```

## Ciclo de trabajo (rotación de `CURRENT.md`)

1. Ejecuta las tareas `- [ ]` de `docs/CURRENT.md` en orden de ID; marca `- [x]` solo cuando su **Aceptación / Test** esté cumplida y verificada.
2. No se avanza con checks en rojo ni se dejan tareas a medias de forma silenciosa.
3. Cuando **todas** las tareas de `docs/CURRENT.md` estén `[x]` y se cumpla la definición de "hecho" de `docs/plan/convenciones.md`:

   ```bash
   mv docs/CURRENT.md docs/done/<NN-concepto>.md      # el nombre original figura en la cabecera de CURRENT.md
   mv docs/todos/<siguiente-menor-NN>.md docs/CURRENT.md
   ```

   - `<NN-concepto>.md` es el archivo indicado en la línea "Ubicación en el plan" de la cabecera de `docs/CURRENT.md`.
   - El siguiente es el archivo de `docs/todos/` con el prefijo numérico más bajo (orden de la tabla inferior).
4. El archivo promovido conserva su contenido tal cual; solo cambia de ruta. No se renombra dentro de `docs/todos/`.
5. Nunca se trabaja en dos conceptos a la vez. No se editan archivos de `docs/todos/` que no hayan sido promovidos a `docs/CURRENT.md`.
6. Si el usuario añade o cambia requisitos de otro concepto, se anexan al archivo de `docs/todos/` correspondiente como tareas nuevas con ID único; no se ejecutan hasta que ese archivo sea `docs/CURRENT.md`.

## Orden de conceptos (estado inicial: 1 EN CURSO, 16 pendientes)

| # | Archivo en `todos/` y `done/` | Concepto | Tareas | Estado |
|---|-------------------------------|----------|--------|--------|
| 1 | `00-cimientos.md` | Fase 0 — Cimientos CLI, workspaces, `tauri-action`, gate de tests y licencias | 28 (F0-01 – F0-28) | **EN CURSO** (`docs/CURRENT.md`) |
| 2 | `01-vertical-slice.md` | Fase 1 — Vertical slice mínimo extremo a extremo | 12 (F1-01 – F1-12) | Pendiente |
| 3 | `02-radio-core.md` | Fase 2 — `radio-core` (dominio, configuraciones y traits) | 15 (F2-01 – F2-15) | Pendiente |
| 4 | `03-radio-db.md` | Fase 3 — `radio-db` (SQLCipher, llaves, bóvedas, integridad, As-Run Log) | 23 (F3-01 – F3-23) | Pendiente |
| 5 | `04-radio-dsp.md` | Fase 4 — `radio-dsp` (algoritmos puros, waveform SVG, fingerprint, `wgpu`) | 22 (F4-01 – F4-22) | Pendiente |
| 6 | `05-radio-ingest.md` | Fase 5 — `radio-ingest` (sandbox, watchdogs, FFmpeg essentials, pipeline) | 17 (F5-01 – F5-17) | Pendiente |
| 7 | `06-radio-audio.md` | Fase 6 — `radio-audio` (motor tiempo real, buses, hot-plug, ASIO) | 23 (F6-01 – F6-23) | Pendiente |
| 8 | `07-broadcast-red.md` | Fase 7 — Servicios broadcast y red (Icecast/Shoutcast, mic, monitor web, aircheck, streams) | 9 (F7-01 – F7-09) | Pendiente |
| 9 | `08-continuidad-24-7.md` | Fase 8 — Continuidad 24/7 (logs rotativos, silencio muerto, recuperación, As-Run) | 7 (F8-01 – F8-07) | Pendiente |
| 10 | `09-radio-scheduler.md` | Fase 9 — `radio-scheduler` (reloj, publicidad, rotación, "dar la hora", TTS) | 9 (F9-01 – F9-09) | Pendiente |
| 11 | `10-radio-api-src-tauri.md` | Fase 10 — `radio-api` (contrato unificado) e integración en `src-tauri` | 14 (F10-01 – F10-14) | Pendiente |
| 12 | `11-suite-integral-ci.md` | Fase 11 — Suite integral de pruebas Rust y verificación en CI | 12 (F11-01 – F11-12) | Pendiente |
| 13 | `12-frontend-base.md` | Fase 12 — Frontend: auditoría `design.jpg`, `styles.css`, configuración estricta | 15 (F12-01 – F12-15) | Pendiente |
| 14 | `13-frontend-shared.md` | Fase 13 — Paquetes compartidos `packages/shared-*` | 16 (F13-01 – F13-16) | Pendiente |
| 15 | `14-frontend-ui.md` | Fase 14 — Componentes atómicos `packages/ui-*` | 26 (F14-01 – F14-26) | Pendiente |
| 16 | `15-frontend-bloques.md` | Fase 15 — Bloques funcionales `packages/block-*` + integración en la app frontend raíz | 21 (F15-01 – F15-21) | Pendiente |
| 17 | `16-release-multiplataforma.md` | Fase 16 — Empaquetado final, release, docs y activación multiplataforma | 14 (F16-01 – F16-14) | Pendiente |

**Total: 17 conceptos (Fase 0 – Fase 16), 283 tareas.** Arranque: **F0-01**, **F0-02**, **F0-03** (en `docs/CURRENT.md`).

## Estructura canónica del repositorio

- **Frontend en la raíz** (la raíz es a la vez paquete frontend y workspace root de `pnpm`): `index.html`, `src/`, `public/`, `dist/`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.scripts.json`, `vitest.scripts.config.ts`, `package.json`, `pnpm-workspace.yaml`, `styles.css`.
- **Monorepo del frontend:** `packages/*` (`shared-*`, `ui-*`, `block-*`); `pnpm-workspace.yaml` declara solo `packages/*`.
- **Backend y Cargo en `src-tauri/`:** `src-tauri/Cargo.toml` contiene el package `radio-desktop` y el `[workspace]` con `members = ["crates/*"]`; ahí viven `Cargo.lock`, `crates/radio-*`, `target/`, `.config/nextest.toml` (JUnit en `src-tauri/target/nextest/ci/junit.xml`), `binaries/`, `gen/` e `icons/`.
- **Estado frontend:** `@preact/signals` (Preact Signals: `signal`, `computed`, `useSignal`, `useSignalEffect`, `batch`). **Zustand está prohibido.**
- **Scripts raíz:** `pnpm dev`, `pnpm build`, `pnpm typecheck`, `pnpm lint:ts`, `pnpm test`, `pnpm test:scripts`, `pnpm test:ts`, `pnpm tauri`. Todo comando Cargo desde la raíz usa `--manifest-path src-tauri/Cargo.toml` (o se ejecuta con cwd `src-tauri`).

Los archivos históricos `docs/todos/*`, `docs/plan/*`, `docs/adr/*` y `docs/done/*` pueden citar la estructura anterior; se interpretan con este mapeo:

| Referencia heredada | Ruta canónica actual |
|---|---|
| `apps/desktop/<archivo>` | `<archivo>` en la raíz (p. ej. `apps/desktop/src/App.tsx` → `src/App.tsx`) |
| `Cargo.toml` / `Cargo.lock` (raíz) | `src-tauri/Cargo.toml` / `src-tauri/Cargo.lock` |
| `crates/<crate>` | `src-tauri/crates/<crate>` |
| `.config/nextest.toml` | `src-tauri/.config/nextest.toml` |
| `target/...` | `src-tauri/target/...` |
| `pnpm --filter desktop <script>` | `pnpm <script>` |
| `zustand` / `Zustand` | `@preact/signals` (Preact Signals) |

## Reglas maestras (obligatorias en toda tarea)

1. **CLI-first estricto:** toda acción con CLI oficial se ejecuta con ese CLI (`cargo new`, `cargo add`, `pnpm create`, `pnpm add`, `pnpm tauri init`, `gh api`, `tauri icon`, `cargo deny`, etc.). Prohibido editar `package.json`/`Cargo.toml` para añadir dependencias o versiones a mano; solo campos sin CLI equivalente (workspace, scripts, perfiles, features propias).
2. **Atomicidad:** una tarea = una responsabilidad. Nunca mezclar SQL + DSP + Rust + IPC + TS + CSS + CI en el mismo checkbox. Cada `Ámbito / Skill` es único: `Rust` | `TS [ub-mode: SÍ]` | `CSS [ub-mode: NO]` | `CI/Docs`.
3. **Skill `ub-mode`:** obligatoria en todo archivo `.ts`/`.tsx` (etiqueta `TS [ub-mode: SÍ]`); prohibida en CSS (etiqueta `CSS [ub-mode: NO]`).
4. **Prioridades:** #1 reproducción al aire sin interrupciones (callback de audio libre de I/O, locks, logs y allocs), #2 rendimiento extremo, #3 instalador integral sin servicios externos, #4 CI con gate estricto `lint-and-typecheck` → `rust-tests` → `build-and-package` y diagnóstico automático de fallos.
5. **Orden de dependencias:** no se avanza de fase con checks en rojo. Las dependencias de cada tarea se listan por ID.
6. **Cero Python:** ningún script auxiliar, test o tooling en Python; scripts de CI en TypeScript ejecutados con Node/`tsx`.
7. **Nombres en inglés** para crates, módulos, paquetes, tipos, funciones, variables, comandos y commits; documentación y archivos del plan en español.
8. **Offline total:** ningún recurso remoto en runtime (fuentes, CSS, JS); FFmpeg y sidecars empaquetados.
9. **CI remoto:** no ejecutar compilaciones pesadas ni la suite formal en la PC local del usuario; delegar en GitHub Actions y descargar artefactos/logs con `gh`. Procedimiento **obligatorio** en la skill `github-actions-ci` (`.github/skills/github-actions-ci/SKILL.md`): cómo localizar/instalar/autenticar `gh`, lanzar el workflow `ci-build.yml`, esperar, leer logs y descargar artefactos, además de alternativa REST (`curl`/Node) si `gh` no está disponible. Está prohibido que un agente se niegue a consultar GitHub Actions porque no tenga `gh` o credenciales: debe seguir la skill (instalar `gh` portable o usar la API REST y pedir solo la aprobación del login por dispositivo/token).
10. **Licencias y versiones:** nunca fijar versiones a mano; Actions fijadas por SHA verificado (F0-16); no subir el SDK propietario ASIO al repositorio público (feature `asio` opt-in solo Windows).
11. **Internacionalización obligatoria (`__()`):** **todo** texto que aparezca en pantalla (etiquetas, botones, encabezados, `placeholder`, `title`/tooltips, `aria-label`, `alt` significativo, notificaciones, toasts, mensajes de estado/error, opciones de menú, diálogos y confirmaciones) debe pasar por `__()` de `@app/localization`; prohibidos los literales visibles en JSX/TS. Las claves de `__()` son el texto fuente en inglés y se traducen en `packages/locales/<bcp47>.json` (p. ej. `es.json`); los placeholders `:name`/`:Name`/`:NAME` deben conservarse en cada traducción. Ejemplo:
    ```ts
    showNotice(
      next
        ? __('Duck enabled (:db dB).', { db: audioSettings.duckLevelDb })
        : __('Duck disabled; full volume restored.'),
    );
    ```
    La app inicializa el locale con `initLocale()` antes de renderizar (`src/main.tsx` → `src/studio/i18n.ts`, con `@app/localization` y `@app/locales`); la integración de esos paquetes está planificada en F12-16.

## Prerrequisitos externos e incidencias conocidas

- **Activos de diseño:** `design.jpg` y `styles.css` ya están colocados en la raíz (F0-02); son bloqueantes para la Fase 12 y la Fase 16.
- **Skill `ub-mode`:** no figura en la lista de skills instaladas en el entorno actual; antes del primer archivo `.ts`/`.tsx` debe instalarse/activarse (p. ej. vía `/find-extensions` o `skill-creator`). Todas las tareas TS llevan su etiqueta `[ub-mode: SÍ]`.
- **Formato de cada tarea:** `ID`, título, `Ámbito / Skill`, `Paquete / Archivos`, `Comando CLI (si aplica)`, `Depende de`, `Detalle`, `Aceptación / Test`.

## Referencias (consulta bajo demanda, nunca lectura completa)

- **Arquitectura y mapa ASCII, flujos y tabla de fases:** `docs/plan/arquitectura.md`
- **Matriz de riesgos técnicos R1–R21 y validaciones en CI:** `docs/plan/riesgos.md`
- **Checklist fijo antes de marcar tareas, comandos clave y definición de "hecho":** `docs/plan/convenciones.md`
