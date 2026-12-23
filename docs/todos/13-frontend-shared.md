# Fase 13 — Paquetes compartidos `packages/shared-*`

> **Ubicación en el plan:** `13-frontend-shared.md` (14 de 17) · **Tareas:** 16 (F13-01 – F13-16).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/13-frontend-shared.md`.

> Todos los paquetes se crean con `pnpm exec tsx scripts/new-package.ts <nombre> --type shared` (F12-11), usan TypeScript estricto y llevan `[ub-mode: SÍ]`.

- [ ] **[F13-01]** Crear `@r7r/shared-types` consumiendo los bindings generados de `radio-api`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-types/src/generated/*.ts` (de F10-03), `packages/shared-types/src/index.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts shared-types --type shared` → `TS_RS_EXPORT_DIR=... cargo test -p radio-api export_bindings`
  - **Depende de:** F12-11, F10-03
  - **Detalle:** Re-exportar los tipos generados (`ApiRequest`, `RadioEvent`, `ApiError`, `AppSettings`, `CodecProfile`, `IngestState`, `MeterSnapshot`, `NetworkStatusSnapshot`, …) sin redefinirlos a mano; `generated/` es de solo lectura para TS (solo lo escribe ts-rs); añadir `typecheck` y verificación de que el paquete no contiene tipos duplicados del contrato.
  - **Aceptación / Test:** `pnpm --filter @r7r/shared-types typecheck` verde; CI falla si `generated/` difiere de regenerar.

- [ ] **[F13-02]** Definir tipos de vista UI derivados del contrato (`view-models.ts`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-types/src/view-models.ts`, `packages/shared-types/tests/view-models.test.ts`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-01
  - **Detalle:** Tipos solo-UI que transforman el contrato: `DeckViewState`, `QueueItemView`, `LibraryRowView`, `IngestJobView`, `DeviceView`, `ScheduleSlotView`, `AsRunRowView`, `CodecProfileOptionView` (incluye `mbPerHour`/`gbPer1000` preformateables), `CategoryView`; funciones puras de mapeo `fromXDto(dto): View` cuando proceda; discriminantes exhaustivos (usar `never` checks).
  - **Aceptación / Test:** Tests de mapeo con fixtures DTO; `tsc` valida exhaustividad.

- [ ] **[F13-03]** Implementar `@r7r/shared-utils`: formateadores (tiempo, LUFS, dBFS, bytes, bitrate, fechas)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-utils/src/format.ts`, `packages/shared-utils/tests/format.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts shared-utils --type shared`
  - **Depende de:** F12-11
  - **Detalle:** `formatTime(ms, { showMs })` (mm:ss / hh:mm:ss), `formatLufs`, `formatDbfs` (manejo `-Infinity` como `-∞` o `—`), `formatBytes`, `formatBitrate`, `formatStorageEstimate(mbPerHour, gbPer1000)`, `formatDurationLong`; locale español por defecto; funciones puras sin dependencias de DOM.
  - **Aceptación / Test:** Tests con casos límite (0, negativos, NaN, Infinity, 1000000 ms).

- [ ] **[F13-04]** Implementar `@r7r/shared-utils`: helpers matemáticos/audio de cliente
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-utils/src/audio-math.ts`, `packages/shared-utils/tests/audio-math.test.ts`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-03
  - **Detalle:** `clamp`, `lerp`, `dbToLinear`, `linearToDb`, `peakToDbfs`, `rmsFromPeaks`, `normalizePeaksForCanvas`, `smoothMeterValue(prev, next, coeff)` (para balística visual en canvas), `curveInterpolate(points, x)`; sin estado global.
  - **Aceptación / Test:** Tests numéricos con tolerancias y valores borde (0, 1, -Infinity).

- [ ] **[F13-05]** Implementar `@r7r/shared-utils`: `cx`, parser/formateador de atajos e IDs
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-utils/src/cx.ts`, `packages/shared-utils/src/keybindings.ts`, `packages/shared-utils/src/ids.ts`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-03
  - **Detalle:** `cx(...parts)` (strings/falsy/objetos) sin dependencias; `parseKeybinding("Ctrl+Shift+K") -> { ctrl, shift, alt, meta, key }`, `formatKeybinding(parsed)` y `matchesKeyboardEvent(binding, event)` respetando `event.code/key`; `createStableId(prefix)` incremental determinista por sesión; `dataAttr` helpers si necesarios.
  - **Aceptación / Test:** Tests de plataformas (Ctrl vs Meta) y de `cx` con anidamientos.

- [ ] **[F13-06]** Implementar `@r7r/shared-utils`: cálculo puro de virtualización
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-utils/src/virtual.ts`, `packages/shared-utils/tests/virtual.test.ts`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-03
  - **Detalle:** `computeVirtualRange({ scrollTop, viewportHeight, rowHeight, totalCount, overscan }) -> { startIndex, endIndex, offsetTop, totalHeight }` con filas fijas y variantes con offset dinámico; búsqueda binaria para alturas variables (`prefixSums`); sin DOM.
  - **Aceptación / Test:** Tests con 100.000 filas: rango correcto en top/medio/final, overscan acotado, O(log n) para variables.

- [ ] **[F13-07]** Implementar `@r7r/shared-ipc`: cliente `invoke` tipado y normalización de errores
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-ipc/src/client.ts`, `packages/shared-ipc/src/errors.ts`, `packages/shared-ipc/tests/client.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts shared-ipc --type shared` → `pnpm --filter @r7r/shared-ipc add @r7r/shared-types@workspace:*` → `pnpm --filter @r7r/shared-ipc add @tauri-apps/api` (verificar sintaxis `workspace:*` con pnpm)
  - **Depende de:** F12-11, F13-01
  - **Detalle:** Mapa `CommandMap` (nombre de comando → { request, response }) derivado del contrato de `radio-api`; `invokeCommand<K extends keyof CommandMap>(name, request)` que llama a `invoke` de `@tauri-apps/api/core`; `toRadioError(unknown) -> RadioErrorView { code, message }` normalizando errores Tauri; timeout opcional por comando.
  - **Aceptación / Test:** Tests mockeando `@tauri-apps/api/core`; nombres de comando verificados contra `docs/ipc-contract.md`.

- [ ] **[F13-08]** Implementar `@r7r/shared-ipc`: suscripción tipada a eventos y abstracción `Transport`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-ipc/src/events.ts`, `packages/shared-ipc/src/transport.ts`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-07
  - **Detalle:** `interface Transport { request<K>(...); subscribe(handler: (event: RadioEvent) => void): () => void }`; `TauriTransport` usando `invoke` + `listen("radio://event")` de `@tauri-apps/api/event`; `WebSocketTransport` futuro/opcional compatible con el servidor local (F10-05) seleccionable por config de entorno; `subscribeEvent<K extends RadioEvent["kind"]>(kind, cb)` con filtrado y unsubscribe seguro; tolerancia a eventos desconocidos (ignorar con warning).
  - **Aceptación / Test:** Tests con transporte fake: filtrado por tipo, doble unsubscribe, evento malformado no rompe suscriptores.

- [ ] **[F13-09]** Implementar `@r7r/shared-store`: signals de Preact + hooks con selectores atómicos
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-store/src/createStore.ts`, `packages/shared-store/src/hooks.ts`, `packages/shared-store/tests/store.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts shared-store --type shared` → `pnpm --filter @r7r/shared-store add @preact/signals@latest @r7r/shared-types@workspace:*` (verificar `workspace:*`)
  - **Depende de:** F12-11, F12-13, F13-04
  - **Detalle:** Stores basados en `signal`/`computed` de `@preact/signals` (nunca Zustand): `createRadioStore<T>(initializer)` expone signals de estado y un `computed` por selector memoizable; `useRadioStore(store, selector, isEqual?)` consume el signal con `useComputed`/`useSignal` (patrón fijado en ADR F12-13) y comparador por defecto `Object.is`; helpers `selectShallow`; sin re-renders si el selector devuelve el mismo valor.
  - **Aceptación / Test:** Test de renders (solo re-renderiza al cambiar lo seleccionado); test de `isEqual` custom para arrays/objetos derivados.

- [ ] **[F13-10]** Implementar slices `playbackStore` (decks, transporte, cola) y `metersStore`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-store/src/playbackStore.ts`, `packages/shared-store/src/metersStore.ts`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-09, F13-02
  - **Detalle:** `playbackStore`: estado de cada deck (medio, estado, posición, duración, ganancia, speed, loop, cue activo), cola de emisión (`QueueItemView[]`), acciones puras (`setDeckState`, `applyEngineEvent`, `moveQueueItem`, `removeQueueItem`) y selectores atómicos (por `deckId`). `metersStore`: **no** dispara renders por frame: recibe `MeterSnapshot` (≤ 30 Hz) y lo guarda en un buffer externo mutable + contador de versión; expone `subscribeFrame` para que `shared-canvas` lea el último snapshot en el bucle rAF; selectores de estado lento (p. ej. `clipping`, `limiterActive` en umbrales).
  - **Aceptación / Test:** Test: actualizaciones de medidores no incrementan el contador de renders de componentes suscritos solo al estado lento; acciones de cola inmutables correctas.

- [ ] **[F13-11]** Implementar slices `libraryStore` (búsqueda, filtros, paginación) e `ingestStore`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-store/src/libraryStore.ts`, `packages/shared-store/src/ingestStore.ts`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-09, F13-02
  - **Detalle:** `libraryStore`: filtros (texto, categoría, estado), orden, ventana de paginación/carga incremental, selección múltiple, acciones y selectores derivados memoizables. `ingestStore`: mapa de trabajos `IngestJobView` por id con updates por evento `IngestProgress`/`IngestStateChanged`, contadores por estado, acciones `pause/resume/force`.
  - **Aceptación / Test:** Tests de reducers y de memoización (selector no recalcula si el estado no cambia).

- [ ] **[F13-12]** Implementar slices `devicesStore`, `scheduleStore`, `asrunStore`, `settingsStore` y `themeStore`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-store/src/{devicesStore,scheduleStore,asrunStore,settingsStore,themeStore}.ts`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-09, F13-02, F12-04
  - **Detalle:** `devicesStore` (lista dispositivos, asignación por bus, hot-plug); `scheduleStore` (bloques, plantillas, reglas ads con edición local + dirty flag); `asrunStore` (paginación/append incremental, filtros, verificación de cadena); `settingsStore` (AppSettings + validación de cambios); `themeStore` con semántica correcta de la convención invertida (F12-04): `themeMode: "dark" | "light" | "system"` ↔ clase `.dark` en `<html>` (Light ⇒ clase presente; Dark ⇒ ausente; System ⇒ `prefers-color-scheme`), persistido en `AppSettings`/localStorage y aplicado con efecto sin parpadeo.
  - **Aceptación / Test:** Tests de `themeStore` (los 3 modos y cambio de sistema), reducers de cada slice y selectores.

- [ ] **[F13-13]** Implementar `@r7r/shared-canvas`: `CanvasLoop` único centralizado (`requestAnimationFrame`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-canvas/src/CanvasLoop.ts`, `packages/shared-canvas/tests/CanvasLoop.test.ts`
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts shared-canvas --type shared`
  - **Depende de:** F12-11, F12-09
  - **Detalle:** Singleton con un solo `requestAnimationFrame` para toda la app; `subscribe(draw: (frame: FrameInfo) => void) -> unsubscribe`; `FrameInfo { timestampMs, deltaMs, elapsedMs }`; pausa automática con `document.visibilitychange` (oculto ⇒ sin rAF) y reanudación; auto-stop cuando no hay suscriptores; orden determinista (prioridad opcional); protección contra `draw` lento (sin acumular callbacks) y excepciones aisladas por suscriptor (se desuscribe el fallido, loguea, no rompe el resto).
  - **Aceptación / Test:** Tests con rAF/fake timers: un solo rAF aunque haya N suscriptores; pausa/reanudación por visibilidad; unsubscribe detiene el loop; excepción en un draw no afecta a otros.

- [ ] **[F13-14]** Implementar `@r7r/shared-canvas`: escalado `devicePixelRatio` y `ResizeObserver`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-canvas/src/surface.ts`, `packages/shared-canvas/tests/surface.test.ts`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-13
  - **Detalle:** `createCanvasSurface(canvas, opts)`: gestiona `width/height` físicos = CSS × DPR (cap configurable p. ej. 2–3), `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` una vez por cambio de tamaño, redimensionado vía `ResizeObserver` (debounced a un frame, sin leer layout en cada frame → cero *layout thrashing*), escucha cambios de DPR (`matchMedia(resolution)`), `dispose()` limpio; helpers de coordenadas CSS→canvas y `clear()`.
  - **Aceptación / Test:** Tests con DPR 1/2 y ResizeObserver stub: tamaño físico correcto, transform aplicado, dispose libera observers.

- [ ] **[F13-15]** Implementar `@r7r/shared-canvas`: hook `usePrefersReducedMotion` y política de movimiento reducido
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-canvas/src/reducedMotion.ts`, `packages/shared-canvas/tests/reducedMotion.test.ts`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-13, F12-09
  - **Detalle:** `usePrefersReducedMotion(): boolean` suscrito a `matchMedia("(prefers-reduced-motion: reduce)")` (compat `addEventListener`/`addListener`); `subscribeWithReducedMotion(loop, drawDynamic, drawStatic)`: con motion reducido dibuja un **frame estático** en cada cambio de datos (sin animar interpolaciones ni barrido); los componentes de medidores deben renderizar valores discretos actualizándose con snapshot pero sin animación continua.
  - **Aceptación / Test:** Test con matchMedia mock: cambia entre dinámico y estático; sin rAF continuo activo en modo reducido salvo cambios de datos.

- [ ] **[F13-16]** Implementar `@r7r/shared-canvas`: primitivas de dibujo sin allocs por frame
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/shared-canvas/src/draw/{meters.ts,playhead.ts,spectrum.ts,waveform.ts,path.ts}`, tests
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F13-14, F13-04
  - **Detalle:** Funciones de dibujo sobre `CanvasRenderingContext2D`: `drawBarMeter`, `drawPeakHoldMarker`, `drawVuArc` (si diseño lo pide), `drawLufsHistory` (línea con buffer circular preasignado), `drawPlayhead(x, y0, y1)`, `drawProgressOverlay`, `drawSpectrumBars` (barras desde `Float32Array` reutilizado), `drawPeaksPath` (desde `WaveformPayload` a path cacheado por tamaño); **cero** creación de arrays/objetos por frame (buffers reutilizados pasados por parámetro), colores tomados de CSS variables/tokens resueltos una vez o por tema.
  - **Aceptación / Test:** Tests con ctx fake: secuencia de llamadas esperada, ningún `new Array`/alloc en el bucle caliente (test por diseño/inspección y contador opcional), cambio de tamaño recalcula caché.
