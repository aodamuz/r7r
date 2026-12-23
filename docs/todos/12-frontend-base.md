# Fase 12 — Frontend: auditoría de `design.jpg`, saneamiento de `styles.css` y configuración estricta

> **Ubicación en el plan:** `12-frontend-base.md` (13 de 17) · **Tareas:** 15 (F12-01 – F12-15).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/12-frontend-base.md`.

> A partir de aquí toda tarea `.ts`/`.tsx` lleva `[ub-mode: SÍ]` y toda tarea `.css` lleva `[ub-mode: NO]`. Prerrequisito: F0-02 completada (`design.jpg` y `styles.css` en la raíz) y skill `ub-mode` activa.

- [ ] **[F12-01]** Auditoría visual y descomposición de `design.jpg`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/design-audit.md`
  - **Comando CLI (si aplica):** `N/A` (inspección de imagen con herramienta de imagen/visor; opcional recortes de apoyo con FFmpeg `ffmpeg -i design.jpg -vf crop=...`)
  - **Depende de:** F0-02
  - **Detalle:** Descomponer `design.jpg` en: zonas/layout (header, sidebar, decks, cartwall, cola, biblioteca, panel derecho, barra de estado), grid y espaciados, jerarquía tipográfica (tamaños Manrope/JetBrains Mono), paleta (equivalencias a escala `slate`/amber/emerald/rose estándar de Tailwind), radios, sombras (referir tokens `--shadow-panel`), iconografía, estados (hover/active/disabled/on-air/recording), y **catálogo derivado** de componentes `ui-*` y `block-*` a construir con sus props esperadas. No inventar elementos ausentes: anotar ambigüedades.
  - **Aceptación / Test:** `docs/design-audit.md` contiene tabla componente→zona→clases Tailwind→tokens; revisado contra la imagen; sirve de checklist para Fases 14 y 15.

- [ ] **[F12-02]** Mapear tokens del diseño a clases estándar de Tailwind y tokens de `styles.css`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/design-tokens.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F12-01
  - **Detalle:** Tabla de cada color/uso del diseño → clase Tailwind estándar (`bg-slate-900`, `text-amber-400`, etc.) o variable CSS existente; prohibido inventar hex ad-hoc en componentes. Documentar cuáles tokens ya existen en `styles.css` y cuáles faltan como `@utility`/`@theme` (su implementación CSS va en tarea CSS aparte).
  - **Aceptación / Test:** Toda clase usada en el catálogo tiene correspondencia documentada; 0 hex nuevos listados.

- [ ] **[F12-03]** Revisar y consolidar definiciones duplicadas de `--shadow-panel` y `--shadow-panel-elevated`
  - **Ámbito / Skill:** `CSS [ub-mode: NO]`
  - **Paquete / Archivos:** `styles.css`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-02
  - **Detalle:** Inspeccionar `@theme`: existen **dos definiciones** de `--shadow-panel` y `--shadow-panel-elevated` (la segunda sobrescribe a la primera). Determinar cuál es la intencional según el diseño (comparar con `design.jpg` y con el modo invertido `.dark`), dejar una única definición documentada por comentario breve de por qué, y verificar que `shadow-panel`/`shadow-panel-elevated` se comportan bien en claro y oscuro.
  - **Aceptación / Test:** `grep -c` de cada variable en `styles.css` = 1; comparación visual de paneles en ambos modos; sin regresión de diseño.

- [ ] **[F12-04]** Verificar y documentar la convención invertida de `.dark` (color-scheme y escala `slate`)
  - **Ámbito / Skill:** `CSS [ub-mode: NO]`
  - **Paquete / Archivos:** `styles.css`, `docs/theme-conventions.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-02
  - **Detalle:** Dejar explícito en `styles.css` (comentario) que `:root` declara `color-scheme: dark` y `.dark` invierte la escala canónica `slate` con `color-scheme: light` (la clase `.dark` activa la **apariencia clara invertida**; el estado por defecto sin clase es la apariencia oscura). Documentar en `docs/theme-conventions.md` la semántica para que la UI no invierta el toggle por accidente: setting `ThemeMode::Dark` → sin `.dark`; `ThemeMode::Light` → con `.dark`; `System` → `prefers-color-scheme`. Validar `@custom-variant dark` y `prefers-reduced-motion`.
  - **Aceptación / Test:** Documento + comentario en CSS; prueba manual cambiando la clase en `<html>` confirma que "Dark" y "Light" se ven como se espera.

- [ ] **[F12-05]** Empaquetar fuentes `Manrope` y `JetBrains Mono` localmente (100 % offline)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/src/main.tsx`, `apps/desktop/package.json`
  - **Comando CLI (si aplica):** `pnpm --filter desktop add @fontsource-variable/manrope @fontsource-variable/jetbrains-mono`
  - **Depende de:** F0-11, F12-04
  - **Detalle:** Importar los CSS de fontsource en `main.tsx` (pesos variables, subset latin); confirmar que `--font-sans: "Manrope"` y `--font-mono: "JetBrains Mono"` de `styles.css` resuelven a las fuentes locales; eliminar cualquier `@import url(https://...)` o `<link>` externo.
  - **Aceptación / Test:** Build de producción sin URLs `http(s)` externas en CSS/HTML (`grep`); fuentes renderizan offline (devtools sin red).

- [ ] **[F12-06]** Sanear `styles.css`: `@source`, `@source not`, `@custom-variant`, `@theme`, `@utility`
  - **Ámbito / Skill:** `CSS [ub-mode: NO]`
  - **Paquete / Archivos:** `styles.css`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F0-10, F12-03
  - **Detalle:** Verificar rutas reales `@source "./packages/ui-*/src"` y `@source "./packages/block-*/src"` (o `../packages/...` si se decide ubicar `styles.css` un nivel dentro; coherencia con F0-10), `@source not "./.agents"`, `@source not "./docs"`; revisar `@utility` propios y tokens `@theme` (fuentes, sombras, radios) sin romper la escala `slate` invertida; validar scrollbar, `focus-visible` amber, `prefers-reduced-motion`. No mezclar lógica TS aquí.
  - **Aceptación / Test:** Clases usadas en un componente de prueba dentro de `packages/ui-probe/src` aparecen en el CSS generado; build verde en ambos modos.

- [ ] **[F12-07]** Configurar aliases de workspace y resolución Preact en Vite/TypeScript
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/vite.config.ts`, `tsconfig.base.json`, `apps/desktop/tsconfig.json`
  - **Comando CLI (si aplica):** `N/A` (campos de configuración)
  - **Depende de:** F0-12, F0-15
  - **Detalle:** Convención de nombres `@r7r/<pkg>` (p. ej. `@r7r/shared-types`, `@r7r/ui-button`, `@r7r/block-deck`); `resolve.alias` o `package.json` `exports` por paquete (preferir workspaces + exports nativos con `workspace:*`); `resolve.dedupe: ["preact", "preact/compat", "preact/hooks"]`; `optimizeDeps` si procede.
  - **Aceptación / Test:** Un import de prueba `@r7r/shared-utils` (cuando exista F13) resuelve en Vite y `tsc --noEmit` sin errores; build verde.

- [ ] **[F12-08]** Establecer tsconfig estricto por paquete con project references y typecheck recursivo
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `tsconfig.base.json`, `tsconfig.json` (raíz con `references`), `packages/*/tsconfig.json`, `apps/desktop/tsconfig.json`
  - **Comando CLI (si aplica):** `pnpm add -D -w typescript` (ya instalado en F0-12)
  - **Depende de:** F12-07, F0-12
  - **Detalle:** Plantilla de `tsconfig.json` de paquete (composite si se usa `tsc -b`, `include: ["src", "tests"]`, `noEmit`/`emitDeclarationOnly` coherente con Vite); script raíz `typecheck` que recorra todos los paquetes y la app; prohibido `.js` (comprobar también archivos de config).
  - **Aceptación / Test:** `pnpm typecheck` en raíz verifica todos los paquetes; añadir un error de tipo en cualquier paquete hace fallar el comando.

- [ ] **[F12-09]** Configurar Vitest workspace + mocks de `<canvas>`, `matchMedia` y `devicePixelRatio`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `vitest.workspace.ts`, `apps/desktop/src/setupTests.ts`, `packages/shared-*/vitest.setup.ts`
  - **Comando CLI (si aplica):** `pnpm add -D -w vitest jsdom @testing-library/preact @testing-library/jest-dom` (verificar compatibilidad con Preact; si no, usar `@testing-library/preact` solo)
  - **Depende de:** F0-14, F12-08
  - **Detalle:** Setup compartido con: stub de `HTMLCanvasElement.prototype.getContext` (contexto 2D fake con espiás de `clearRect/fillRect/stroke/moveTo/lineTo/arc`), `ResizeObserver` stub, `matchMedia` controlable (para `prefers-reduced-motion` y `prefers-color-scheme`), `devicePixelRatio`, `requestAnimationFrame` con fake timers (o polyfill controlado); proyecto por paquete en `vitest.workspace.ts`.
  - **Aceptación / Test:** `pnpm test:ts` en raíz ejecuta tests de la app y de workspace; mocks disponibles desde cualquier paquete.

- [ ] **[F12-10]** Configurar reglas de lint TS definitivas en `oxlint`
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `.oxlintrc.json`
  - **Comando CLI (si aplica):** `pnpm lint:ts`
  - **Depende de:** F0-13
  - **Detalle:** Reglas: `typescript/no-explicit-any: error`, `no-unused-vars` (ignorar prefijo `_`), `eqeqeq`, `no-console: warn` (permitido `error`/`warn`), `prefer-const`, `no-var`; incluir `apps`, `packages`, `scripts`; excluir `dist`, `node_modules`, `.agents`, `docs`, `src-tauri`, archivos `*.generated.ts` si ruido.
  - **Aceptación / Test:** `pnpm lint:ts` verde en el estado actual y falla ante violaciones inyectadas.

- [ ] **[F12-11]** Crear script generador de paquetes del monorepo (`scripts/new-package.ts`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `scripts/new-package.ts`, `scripts/new-package.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-button --type ui` (tipos: `shared|ui|block`)
  - **Depende de:** F12-07, F12-08
  - **Detalle:** Genera `packages/<name>/` con `package.json` (`name: @r7r/<name>`, `exports`, `scripts.typecheck`, `scripts.test`), `tsconfig.json` extendido, `src/index.ts`, `src/<Component>.tsx` mínimos para `ui`/`block`, `tests/*.test.ts(x)`, `vitest.config.ts`/setup compartido; actualiza referencias si aplica; sin dependencias innecesarias. Idempotencia/errores si el paquete existe.
  - **Aceptación / Test:** Test unitario del generador; crear un paquete temporal y ejecutar `pnpm install && pnpm typecheck && pnpm test:ts` verdes.

- [ ] **[F12-12]** Crear verificador CI de fronteras de dependencias entre paquetes
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `scripts/ci/check-boundaries.ts`, `scripts/ci/check-boundaries.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/ci/check-boundaries.ts` (añadir a job `lint-and-typecheck`)
  - **Depende de:** F12-11
  - **Detalle:** Reglas: `packages/ui-*` solo pueden importar `@r7r/shared-*` (nunca otros `ui-*`, `block-*` ni `apps/*`); `packages/block-*` pueden importar `ui-*` y `shared-*`; `apps/*` pueden importar todo; ningún paquete importa `src-tauri` ni `apps/*`; ninguna utilidad usada por ≥ 2 componentes puede duplicarse (heurística: detectar helper declarado en 2+ `ui-*`/`block-*` con mismo nombre exportado fuera de `shared-*` → advertencia/error). Escanea imports estáticos con regex/AST simple sobre `packages/*/src`.
  - **Aceptación / Test:** Test con fixtures de imports legales/ilegales; CI falla si se viola una frontera.

- [ ] **[F12-13]** Validar Preact Signals (`@preact/signals`) con Preact y fijar patrón de consumo
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `docs/adr/0007-preact-signals.md`, `packages/shared-store/src/probe.test.ts`
  - **Comando CLI (si aplica):** `pnpm list @preact/signals preact`
  - **Depende de:** F0-11, F12-09
  - **Detalle:** Spike: verificar que `signal`/`computed` y `useSignal`/`useSignalEffect` de `@preact/signals` funcionan con Preact sin re-renders innecesarios; usar `batch` en actualizaciones múltiples y liberar suscripciones en efectos; documentar patrón (signals de módulo para estado compartido, `useSignal` para estado local) + versión verificada en el ADR. Zustand queda prohibido.
  - **Aceptación / Test:** Test: suscripción con selector solo re-renderiza cuando cambia el valor seleccionado (contador de renders); test de actualización inmutable.

- [ ] **[F12-14]** Añadir utilidades CSS de rendimiento y containment en `styles.css`
  - **Ámbito / Skill:** `CSS [ub-mode: NO]`
  - **Paquete / Archivos:** `styles.css`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F12-06
  - **Detalle:** Definir `@utility` (o utilidades Tailwind equivalentes) para `contain: layout style` (`contain-layout-style`), `overflow-anchor: none` (`overflow-anchor-none`), `tabular-nums` (si no existe ya en el archivo), scrollbars finos con variables de tema y respeto a `prefers-reduced-motion` (transiciones CSS desactivadas solo como refuerzo; el movimiento real siempre en `<canvas>`). Evitar duplicar definiciones existentes.
  - **Aceptación / Test:** Utilidades generadas en el CSS final; inspección en devtools muestra `contain: layout style` y `overflow-anchor: none` aplicados.

- [ ] **[F12-15]** Documentar el sistema de diseño y las reglas de movimiento (solo `<canvas>`)
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `docs/design-system.md`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F12-01, F12-02, F12-04, F12-14
  - **Detalle:** Guía para componentes: uso de tokens/clases estándar, modos claro/oscuro (convención invertida `.dark`), tipografía, sombras, focus-visible amber, regla de que **todo movimiento** (medidores, playhead, progreso, espectro) se dibuja en `<canvas>` con `shared-canvas` y escala `devicePixelRatio`; forma de onda estática es SVG; checklist de rendimiento (memoización selectiva, `contain`, virtualización, `tabular-nums`).
  - **Aceptación / Test:** Documento enlazado desde `README.md`; componentes de Fases 14-15 lo referencian en su aceptación.

- [ ] **[F12-16]** Integrar localización (`@app/localization` + `@app/locales`) y proveedores `@app/ui-context-menu` / `@app/ui-tooltip` en la app raíz
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `src/studio/i18n.ts`, `src/main.tsx`, `src/App.tsx`, `package.json`, `pnpm-lock.yaml`
  - **Comando CLI (si aplica):** `pnpm add "@app/localization@workspace:*" "@app/locales@workspace:*" "@app/ui-context-menu@workspace:*" "@app/ui-tooltip@workspace:*"` (registrar dependencias workspace en la app raíz) → `pnpm build` → `pnpm test`
  - **Depende de:** F12-15
  - **Detalle:** Los paquetes `@app/locales` (`es.json` + `validateLocalePack`), `@app/localization` (`__()`, `loadLocale`, `getLocale`, `getLocaleOptions`, `detectSystemLocale`, `subscribeLocale`), `@app/tsconfig`, `@app/ui-icons`, `@app/ui-primitives`, `@app/ui-context-menu` (proveedor + `useContextMenu`) y `@app/ui-tooltip` (`TooltipProvider` que intercepta atributos `title`) ya son miembros del workspace `packages/*`: dependencias internas en `workspace:*`, Preact 11 y TypeScript alineados con la raíz, typecheck recursivo en `pnpm typecheck`, tests sumados a `vitest.config.ts` y `@app/localization` declara `ImportMeta.glob` globalmente para poder consumirse desde cualquier paquete. Queda la integración en la app raíz: añadir `src/studio/i18n.ts` con `initLocale`, `changeLocale` y `useLocale`, persistencia en `localStorage` (clave `corestack.locale`) y arranque `void initLocale().finally(() => render(<App />, root))` en `src/main.tsx` (usar `id="root"` en `index.html`); montar `TooltipProvider` y `ContextMenuProvider` en la app. Regla obligatoria (`AGENTS.md`): todo texto visible debe pasar por `__()`; las claves son el texto fuente en inglés y se traducen en `packages/locales/<bcp47>.json` conservando placeholders `:placeholder`.
  - **Aceptación / Test:** `pnpm install --frozen-lockfile`, `pnpm typecheck`, `pnpm lint:ts`, `pnpm build` y tests (root + paquetes: 36) verdes; la app arranca con el idioma detectado/persistido y el selector traduce en caliente; `es.json` pasa `validateLocalePack`; no quedan literales visibles sin `__()` en la UI.
