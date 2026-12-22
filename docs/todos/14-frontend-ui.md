# Fase 14 — Componentes atómicos `packages/ui-*`

> **Ubicación en el plan:** `14-frontend-ui.md` (15 de 17) · **Tareas:** 26 (F14-01 – F14-26).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/14-frontend-ui.md`.

> Reglas comunes a todas las tareas de esta fase: paquete independiente creado con `pnpm exec tsx scripts/new-package.ts ui-<nombre> --type ui`; un componente por paquete con su lógica, tipos, estilos (clases Tailwind estándar + tokens de `styles.css`, sin hex ad-hoc), tests y soporte claro/oscuro; `ui-*` solo importa `@r7r/shared-*`; nada de animación/movimiento salvo en `<canvas>`; accesibilidad (roles ARIA, teclado, `focus-visible` amber); aceptación transversal: `pnpm --filter @r7r/ui-<x> typecheck`, `test:ts` y verificación visual contra `design.jpg` en ambos modos.

- [ ] **[F14-01]** Crear `@r7r/ui-icon` (icono SVG tipado)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-icon/src/Icon.tsx`, `packages/ui-icon/tests/Icon.test.tsx`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-icon --type ui` → `pnpm --filter @r7r/ui-icon add lucide-preact` (o iconos SVG propios si el diseño lo exige)
  - **Depende de:** F12-11, F12-15
  - **Detalle:** `Icon { name: IconName, size?: "xs"|"sm"|"md"|"lg", className?, label? }` con mapa cerrado de iconos usados en `design.jpg`; `aria-hidden` por defecto salvo `label`; trazo `currentColor`.
  - **Aceptación / Test:** Tests de render por nombre, accesibilidad (`role="img"` con `label`), snapshot.

- [ ] **[F14-02]** Crear `@r7r/ui-button` (botón con variantes y estados)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-button/src/Button.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-button --type ui`
  - **Depende de:** F12-11, F12-15
  - **Detalle:** Variantes `primary|secondary|ghost|danger|onAir` (según auditoría), tamaños `sm|md|lg`, `loading`, `disabled`, `iconStart/iconEnd`, `fullWidth`; `type="button"` por defecto; `focus-visible` con anillo amber existente; sin transiciones de movimiento (solo color/opacidad o ninguna si reduced motion).
  - **Aceptación / Test:** Tests de variantes/estados, click/teclado, disabled no dispara `onClick`, snapshot de clases.

- [ ] **[F14-03]** Crear `@r7r/ui-icon-button`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-icon-button/src/IconButton.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-icon-button --type ui` → `pnpm --filter @r7r/ui-icon-button add @r7r/ui-icon@workspace:*`
  - **Depende de:** F14-01, F14-02
  - **Detalle:** Botón cuadrado solo icono con `aria-label` obligatorio, variantes de tamaño y estado `active`/`onAir`; opcional integración con `ui-tooltip` vía prop o composición externa.
  - **Aceptación / Test:** Tests de accesibilidad (label obligatorio exigido por tipos), teclado y estado activo.

- [ ] **[F14-04]** Crear `@r7r/ui-badge` (etiqueta/píldora de estado)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-badge/src/Badge.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-badge --type ui`
  - **Depende de:** F12-11, F12-15
  - **Detalle:** Tonos semánticos mapeados a escala Tailwind (`neutral|info|success|warning|danger|accent`), tamaños, `dot` opcional; `tabular-nums` para contadores.
  - **Aceptación / Test:** Snapshot de tonos en claro/oscuro (clases), render de cada tono.

- [ ] **[F14-05]** Crear `@r7r/ui-status-dot`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-status-dot/src/StatusDot.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-status-dot --type ui`
  - **Depende de:** F12-11
  - **Detalle:** Punto de estado con semántica (`idle|live|warning|error|off`, `pulse?` solo si se permite sin movimiento CSS: por defecto sin pulso animado; si el diseño exige latido, se hará como `<canvas>` aparte); `title`/`aria-label`.
  - **Aceptación / Test:** Render por estado, accesibilidad, sin animaciones CSS.

- [ ] **[F14-06]** Crear `@r7r/ui-panel` (contenedor con tokens de sombra)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-panel/src/Panel.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-panel --type ui`
  - **Depende de:** F12-03, F12-11
  - **Detalle:** `Panel { title?, actions?, children, padded?, elevated?: boolean }` usando `shadow-panel` y `shadow-panel-elevated` (corregidos en F12-03), `contain-layout-style`, cabecera con tipografía mono/uppercase si el diseño lo indica.
  - **Aceptación / Test:** Tests de render con/sin título/acciones; snapshot de clases (una sola clase de sombra por variante).

- [ ] **[F14-07]** Crear `@r7r/ui-toggle` (switch accesible)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-toggle/src/Toggle.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-toggle --type ui`
  - **Depende de:** F12-11
  - **Detalle:** `role="switch"`, `aria-checked`, teclado Space/Enter, `label` visible u oculto (`aria-label`), tamaños; reutilizable para ajustes y para el tema (semántica del toggle documentada en `ui-theme-toggle`).
  - **Aceptación / Test:** Tests de teclado/click, `onChange`, estado deshabilitado, a11y por roles.

- [ ] **[F14-08]** Crear `@r7r/ui-slider` (fader horizontal/vertical)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-slider/src/Slider.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-slider --type ui`
  - **Depende de:** F12-11, F13-04
  - **Detalle:** Slider/fader accesible con `role="slider"`, `aria-valuenow/min/max/valuetext`, pointer capture para arrastre, teclado (flechas/Home/End/PageUp/PageDown), orientación horizontal/vertical, marcas opcionales, formato de valor delegado; apariencia según `design.jpg`; sin animaciones de movimiento.
  - **Aceptación / Test:** Tests de teclado y arrastre (pointer events), clamping, `onChange` con valores exactos.

- [ ] **[F14-09]** Crear `@r7r/ui-knob` (pomo rotativo para ganancia/EQ)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-knob/src/Knob.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-knob --type ui`
  - **Depende de:** F12-11, F13-04
  - **Detalle:** Pomo con arrastre vertical (fine-tune con Shift), `role="slider"` con valores accesibles, doble click para reset al valor por defecto, indicador de arco/valor según diseño (SVG estático o canvas estático; sin animación). Si el diseño no lo incluye, se mantiene para mezcladores.
  - **Aceptación / Test:** Tests de arrastre/teclado/reset y clamping; a11y.

- [ ] **[F14-10]** Crear `@r7r/ui-input` (texto/número)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-input/src/Input.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-input --type ui`
  - **Depende de:** F12-11
  - **Detalle:** `Input { value, onChange, type: "text"|"search"|"number"|"password", label?, error?, hint?, prefixIcon?, clearable?, mono? }`; `tabular-nums`/`font-mono` para numéricos; estados `disabled`, `invalid` (`aria-invalid` + mensaje); `<label>` asociado por id.
  - **Aceptación / Test:** Tests de tecleo, `onChange` controlado, error accesible, clearable.

- [ ] **[F14-11]** Crear `@r7r/ui-select` (listbox accesible)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-select/src/Select.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-select --type ui`
  - **Depende de:** F14-10
  - **Detalle:** Selector custom accesible (botón + listbox) con navegación por teclado (↑↓, Enter, Esc, Home/End, typeahead), `aria-activedescendant`, grupos opcionales, placeholder, valor controlado; opciones con icono/descripción.
  - **Aceptación / Test:** Tests de teclado completos, selección y cierre por click fuera; a11y por roles (`combobox`/`listbox`/`option`).

- [ ] **[F14-12]** Crear `@r7r/ui-tabs` (pestañas accesibles)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-tabs/src/Tabs.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-tabs --type ui`
  - **Depende de:** F12-11
  - **Detalle:** `role="tablist"`, roving `tabIndex`, `aria-selected`, navegación ←→/Home/End, variantes `underline|pills` según diseño; indicador activo estático (sin animación deslizante).
  - **Aceptación / Test:** Tests de teclado y cambio de panel; a11y por roles.

- [ ] **[F14-13]** Crear `@r7r/ui-tooltip`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-tooltip/src/Tooltip.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-tooltip --type ui`
  - **Depende de:** F12-11
  - **Detalle:** Tooltip accesible (`role="tooltip"`, `aria-describedby`), posiciones `top|bottom|left|right` con flip básico dentro del viewport, delay configurable, aparece también con foco de teclado, contenedor en portal; sin animaciones de movimiento (aparición inmediata o fade de opacidad respetando reduced-motion).
  - **Aceptación / Test:** Tests de hover/focus/Esc y posicionamiento con getBoundingClientRect mockeado.

- [ ] **[F14-14]** Crear `@r7r/ui-dialog` (modal accesible)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-dialog/src/Dialog.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-dialog --type ui`
  - **Depende de:** F12-11, F14-02
  - **Detalle:** `role="dialog"`, `aria-modal`, focus trap, retorno de foco al cerrar, cierre con Esc/backdrop (configurable), tamaños, header/footer con `ui-button`; montado por portal; sin animaciones de movimiento.
  - **Aceptación / Test:** Tests de focus trap, Esc, retorno de foco y aria-labelledby.

- [ ] **[F14-15]** Crear `@r7r/ui-dropdown` (menú contextual / desplegable)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-dropdown/src/Dropdown.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-dropdown --type ui`
  - **Depende de:** F12-11
  - **Detalle:** `Menu` con `role="menu"`, `menuitem`, navegación teclado, separadores, iconos, `destructive`, alineación, apertura por trigger o por posición (context menu), cierre por click fuera/Esc.
  - **Aceptación / Test:** Tests de teclado, selección, cierre y click derecho si aplica.

- [ ] **[F14-16]** Crear `@r7r/ui-progress` (barra de progreso estática)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-progress/src/Progress.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-progress --type ui`
  - **Depende de:** F12-11
  - **Detalle:** `role="progressbar"` con `aria-valuenow/min/max`, modos `determinate|indeterminate` (indeterminada **sin** animación CSS: usar render estático o variante `<canvas>` si el diseño exige barrido), tonos, `tabular-nums` para porcentaje.
  - **Aceptación / Test:** Tests de atributos ARIA y render en 0/50/100%.

- [ ] **[F14-17]** Crear `@r7r/ui-virtual-list` (lista virtualizada)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-virtual-list/src/VirtualList.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-virtual-list --type ui` → `pnpm --filter @r7r/ui-virtual-list add @r7r/shared-utils@workspace:*`
  - **Depende de:** F13-06, F12-14
  - **Detalle:** Virtualización con `computeVirtualRange`, `rowHeight` fijo o `estimateHeight` + `prefixSums` para filas variables; scroll container con `contain-layout-style` y `overflow-anchor-none`; render props `renderRow(item, index)`; `role="listbox"`/`grid` configurable; scroll a índice (`scrollToIndex`); cabecera sticky opcional; sin re-renders innecesarios (memoización de filas).
  - **Aceptación / Test:** Tests con 100.000 items: solo se montan filas visibles + overscan; `scrollToIndex` funciona; memoria de nodos acotada.

- [ ] **[F14-18]** Crear `@r7r/ui-table` (tabla con cabecera sticky y filas virtualizables)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-table/src/Table.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-table --type ui` → `pnpm --filter @r7r/ui-table add @r7r/ui-virtual-list@workspace:*`
  - **Depende de:** F14-17
  - **Detalle:** Columnas tipadas `{ key, header, width?, align?, render?, mono? }`, ordenación controlada (indicador estático), selección de fila, cabecera sticky, variante virtualizada para > N filas; números con `tabular-nums`.
  - **Aceptación / Test:** Tests de render de celdas, ordenación emitida, virtualización heredada.

- [ ] **[F14-19]** Crear `@r7r/ui-kbd` (chip de atajo de teclado)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-kbd/src/Kbd.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-kbd --type ui` → `pnpm --filter @r7r/ui-kbd add @r7r/shared-utils@workspace:*`
  - **Depende de:** F13-05
  - **Detalle:** Renderiza atajo desde string (`"Ctrl+Shift+K"`) usando `parseKeybinding`/`formatKeybinding`, con glifos por plataforma (⌘/Ctrl); `font-mono`, `<kbd>`.
  - **Aceptación / Test:** Tests de formateo por plataforma.

- [ ] **[F14-20]** Crear `@r7r/ui-empty-state`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-empty-state/src/EmptyState.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-empty-state --type ui`
  - **Depende de:** F14-01
  - **Detalle:** Estado vacío con icono, título, descripción y acción opcional; usado en biblioteca, cola, As-Run filtrado, etc.
  - **Aceptación / Test:** Snapshot y render con/sin acción.

- [ ] **[F14-21]** Crear `@r7r/ui-theme-toggle` (toggle claro/oscuro con convención invertida)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-theme-toggle/src/ThemeToggle.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-theme-toggle --type ui` → `pnpm --filter @r7r/ui-theme-toggle add @r7r/ui-toggle@workspace:* @r7r/shared-store@workspace:* @r7r/ui-icon@workspace:*`
  - **Depende de:** F14-07, F13-12, F12-04
  - **Detalle:** Conectado a `themeStore`: muestra/etiqueta el modo actual (`Dark`/`Light`/`System` según diseño); **respeta la convención invertida** (no aplica `.dark` para "oscuro"); icono sol/luna coherente con el estado real.
  - **Aceptación / Test:** Test: seleccionar "Light" añade clase `.dark` a `<html>`; "Dark" la quita; "System" sigue `matchMedia`.

- [ ] **[F14-22]** Crear `@r7r/ui-meter` (medidor VU/Peak en `<canvas>`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-meter/src/Meter.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-meter --type ui` → `pnpm --filter @r7r/ui-meter add @r7r/shared-canvas@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F13-13, F13-14, F13-15, F13-16
  - **Detalle:** `Meter { source: MeterSource, orientation: "vertical"|"horizontal", channels: 1|2, scale?: "dbfs"|"vu", peakHold?: boolean }`; el componente **no** usa estado de React por frame: lee el último snapshot de `metersStore`/`source` en el draw del `CanvasLoop`; escala DPR; balística suavizada; `aria-label` con valor accesible actualizado a baja frecuencia (p. ej. 4 Hz); en `prefers-reduced-motion` dibuja frame estático al cambiar datos.
  - **Aceptación / Test:** Tests con ctx fake y fake timers: dibuja sin montar/desmontar en cada frame, respeta DPR, `dispose` desuscribe del loop; verificación de fps en F15-19.

- [ ] **[F14-23]** Crear `@r7r/ui-lufs-meter` (LUFS/True Peak con histórico en `<canvas>`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-lufs-meter/src/LufsMeter.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-lufs-meter --type ui` → `pnpm --filter @r7r/ui-lufs-meter add @r7r/shared-canvas@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-22, F13-16
  - **Detalle:** Muestra LUFS momentary/short-term/integrated y True Peak con hold; histórico de short-term como línea (buffer circular preasignado) o barras según `design.jpg`; valores numéricos legibles fuera del canvas con `tabular-nums` actualizados a baja frecuencia.
  - **Aceptación / Test:** Tests con snapshot fake: texto accesible actualizado, dibujo sin allocs por frame, reduced-motion estático.

- [ ] **[F14-24]** Crear `@r7r/ui-waveform-svg` (forma de onda estática SVG ligera)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-waveform-svg/src/WaveformSvg.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-waveform-svg --type ui` → `pnpm --filter @r7r/ui-waveform-svg add @r7r/shared-types@workspace:*`
  - **Depende de:** F13-01, F13-04
  - **Detalle:** Renderiza el SVG generado por `radio-ingest`/`radio-dsp` (`WaveformPayload`/svg string saneado) de forma segura (sin `dangerouslySetInnerHTML` con datos no confiables: construir `<path>` con `d` desde peaks normalizados o sanitizar SVG); `preserveAspectRatio="none"`, `vector-effect="non-scaling-stroke"`, `aria-hidden` + descripción accesible; colores por clase `currentColor`/tokens; tamaño fiel a los 200–600 puntos.
  - **Aceptación / Test:** Tests con payload de 200/400/600 puntos generan `<svg><path>`; sin HTML sin escapar; snapshot.

- [ ] **[F14-25]** Crear `@r7r/ui-waveform-playhead` (capa `<canvas>` de playhead/progreso sobre la forma de onda)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-waveform-playhead/src/WaveformPlayhead.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-waveform-playhead --type ui` → `pnpm --filter @r7r/ui-waveform-playhead add @r7r/shared-canvas@workspace:*`
  - **Depende de:** F14-24, F13-13, F13-14, F13-15
  - **Detalle:** Canvas superpuesto (posicionado sobre el SVG estático) que dibuja cabezal móvil, región reproducida y marcadores (`cue_in`/`mix_point`/`cue_out`/hot cues); la posición proviene de una fuente externa (snapshot del motor o store) leída en el rAF sin re-render de React; interpolación opcional entre snapshots si la frecuencia es < 60 Hz; **hit-testing de click/drag para seek** emitiendo `onSeek(fraction)`; reduced motion: dibuja posición sin suavizado animado.
  - **Aceptación / Test:** Tests con ctx fake: posición → x correcta según fracción; click calcula fracción con rects mockeados; cleanup del loop.

- [ ] **[F14-26]** Crear `@r7r/ui-spectrum` (espectro animado en `<canvas>`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/ui-spectrum/src/Spectrum.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts ui-spectrum --type ui` → `pnpm --filter @r7r/ui-spectrum add @r7r/shared-canvas@workspace:*`
  - **Depende de:** F13-15, F13-16
  - **Detalle:** Barras desde un `Float32Array` de magnitudes provisto por el backend (evento/telemetría) reutilizado por frame; solo se muestra si `design.jpg`/arquitectura lo requieren (p. ej. panel de monitoreo); reduced-motion → barras estáticas.
  - **Aceptación / Test:** Tests con magnitudes fake dibujan N barras; reducir-motion no anima; dispose correcto.
