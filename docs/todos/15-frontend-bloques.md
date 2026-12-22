# Fase 15 — Bloques funcionales `packages/block-*` fieles a `design.jpg` e integración en `apps/desktop`

> **Ubicación en el plan:** `15-frontend-bloques.md` (16 de 17) · **Tareas:** 21 (F15-01 – F15-21).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/15-frontend-bloques.md`.

> Reglas comunes: paquetes creados con `pnpm exec tsx scripts/new-package.ts block-<nombre> --type block`; ensamblan `ui-*` y `shared-*`; datos desde `shared-store`/`shared-ipc` (sin llamadas IPC directas dentro de `ui-*`); fidelidad a `design.jpg` en modo oscuro y claro (convención invertida `.dark`); `[ub-mode: SÍ]` en todos los archivos `.ts`/`.tsx`.

- [ ] **[F15-01]** Crear `@r7r/block-app-shell` (layout fiel a `design.jpg`)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-app-shell/src/AppShell.tsx`, `Header.tsx`, `StatusBar.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-app-shell --type block`
  - **Depende de:** F12-01, F12-15, F14-06, F14-21, F14-05
  - **Detalle:** Esqueleto visual de la app según zonas auditadas en `docs/design-audit.md`: header (logo/estado al aire/reloj?/tema), sidebar de navegación, área principal por vistas, barra de estado (CPU/GPU backend, estado motor, red, DB); slots/props para montar bloques; grid responsive; `contain` en paneles; sin animaciones fuera de canvas.
  - **Aceptación / Test:** Tests de render de zonas/slots; comparación visual vs `design.jpg` (F15-18); teclado navegable.

- [ ] **[F15-02]** Crear `@r7r/block-deck` (reproductor completo con waveform + cabezal)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-deck/src/Deck.tsx`, `Transport.tsx`, `DeckInfo.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-deck --type block` → `pnpm --filter @r7r/block-deck add @r7r/ui-waveform-svg@workspace:* @r7r/ui-waveform-playhead@workspace:* @r7r/ui-button@workspace:* @r7r/ui-icon-button@workspace:* @r7r/ui-slider@workspace:* @r7r/ui-knob@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-kbd@workspace:* @r7r/shared-store@workspace:* @r7r/shared-ipc@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-24, F14-25, F14-02, F14-03, F14-08, F14-09, F13-10
  - **Detalle:** Una instancia de deck reutilizable (`deckId`): título/artista/tiempo `tabular-nums`, waveform SVG + playhead canvas, transporte play/pause/stop/seek(botones + click/drag en waveform), cue/hot cues, loop, velocidad/pitch, volumen, estado `on-air`/`cued`/`empty` y drop zone; acciones despachadas a `playbackStore`/`shared-ipc` mediante callbacks/props (el bloque no invoca IPC directo si se inyecta como prop el cliente; patrón: usar hooks de `shared-ipc` con `transport` del contexto).
  - **Aceptación / Test:** Tests con store fake: play/pause refleja estado, click en waveform emite seek con fracción correcta, edición de volumen/hot cues, snapshot de estructura.

- [ ] **[F15-03]** Crear `@r7r/block-decks-grid` (Deck A/B + mezclador + master meters)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-decks-grid/src/DecksGrid.tsx`, `Mixer.tsx`, `MasterMeters.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-decks-grid --type block` → `pnpm --filter @r7r/block-decks-grid add @r7r/block-deck@workspace:* @r7r/ui-meter@workspace:* @r7r/ui-lufs-meter@workspace:* @r7r/ui-slider@workspace:* @r7r/ui-knob@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-panel@workspace:* @r7r/shared-store@workspace:*`
  - **Depende de:** F15-02, F14-22, F14-23, F13-10
  - **Detalle:** Layout de dos decks (A/B) con faders de canal, crossfader, master VU/Peak + LUFS + True Peak, indicador de limitador activo y estado de buses; datos de medidores desde `metersStore` (sin re-render por frame).
  - **Aceptación / Test:** Tests de composición: ambos decks presentes, faders emiten cambios, indicador de limitador responde a snapshot; render con store fake.

- [ ] **[F15-04]** Crear `@r7r/block-cartwall` (pads de efectos/jingles)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-cartwall/src/Cartwall.tsx`, `CartPad.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-cartwall --type block` → `pnpm --filter @r7r/block-cartwall add @r7r/ui-badge@workspace:* @r7r/ui-kbd@workspace:* @r7r/shared-utils@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-04, F14-19, F13-05
  - **Detalle:** Grid de pads por página/categoría (Efectos, Jingles), color por categoría (clases estándar), atajo visible, estados `idle/playing/disabled`, disparo a bus PFL/Main según config y botón "detener todos"; sin animaciones (estados estáticos).
  - **Aceptación / Test:** Tests de clic/teclado disparan pad correcto; filtrado por página; estado `playing` visual.

- [ ] **[F15-05]** Crear `@r7r/block-queue` (cola de emisión)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-queue/src/Queue.tsx`, `QueueRow.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-queue --type block` → `pnpm --filter @r7r/block-queue add @r7r/ui-virtual-list@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-icon-button@workspace:* @r7r/ui-dropdown@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-17, F14-15, F13-10
  - **Detalle:** Lista ordenada con item en aire destacado, tiempo restante/duración, tipo (pista/cuña/hora/jingle), reordenar (arrastrar o botones ↑↓ accesibles), quitar, ir a siguiente; virtualizada para colas largas; reloj/timeout de actualización de tiempos a baja frecuencia.
  - **Aceptación / Test:** Tests de reordenar/quitar sobre store fake; virtualización con 1.000 items; estado vacío.

- [ ] **[F15-06]** Crear `@r7r/block-library` (biblioteca virtualizada)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-library/src/Library.tsx`, `LibraryFilters.tsx`, `LibraryRow.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-library --type block` → `pnpm --filter @r7r/block-library add @r7r/ui-virtual-list@workspace:* @r7r/ui-table@workspace:* @r7r/ui-input@workspace:* @r7r/ui-select@workspace:* @r7r/ui-tabs@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-dropdown@workspace:* @r7r/ui-empty-state@workspace:* @r7r/ui-progress@workspace:* @r7r/shared-store@workspace:* @r7r/shared-utils@workspace:* @r7r/shared-ipc@workspace:*`
  - **Depende de:** F14-17, F14-18, F14-10, F14-11, F14-12, F13-11
  - **Detalle:** Búsqueda, filtros por categoría/estado, orden, selección múltiple, menú contextual (reproducir en Deck A/B, añadir a cola, re-ingestar con preset, ver detalle con waveform), acciones de importación (selección de archivos) con progreso; estados `NeedsReimport` visibles; filas virtualizadas; `tabular-nums` en duraciones.
  - **Aceptación / Test:** Tests de filtros/orden/selección con store fake; 100.000 filas virtualizadas; menú contextual ejecuta acción correcta.

- [ ] **[F15-07]** Crear `@r7r/block-ingest-monitor` (monitor de ingesta y backend de cómputo)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-ingest-monitor/src/IngestMonitor.tsx`, `IngestJobRow.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-ingest-monitor --type block` → `pnpm --filter @r7r/block-ingest-monitor add @r7r/ui-progress@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-button@workspace:* @r7r/ui-status-dot@workspace:* @r7r/ui-empty-state@workspace:* @r7r/ui-panel@workspace:* @r7r/shared-store@workspace:*`
  - **Depende de:** F14-16, F14-04, F13-11
  - **Detalle:** Lista de trabajos con estado (`pending/processing/valid/retrying/failed/quarantined/needs_reimport`), etapa y porcentaje, intentos, error; controles pausar/reanudar/forzar globales y por trabajo según IPC; indicador de backend activo (CPU SIMD/GPU) y uso de CPU/RAM del sidecar; avisos de paquetes en cuarentena.
  - **Aceptación / Test:** Tests de render por estado y de callbacks de control; estado vacío.

- [ ] **[F15-08]** Crear `@r7r/block-devices` (dispositivos USB/audio y configuración de salida)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-devices/src/Devices.tsx`, `DeviceRouting.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-devices --type block` → `pnpm --filter @r7r/block-devices add @r7r/ui-select@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-status-dot@workspace:* @r7r/ui-panel@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-11, F14-05, F13-12
  - **Detalle:** Lista de dispositivos con hot-plug (eventos `DeviceEvent`), asignación por bus (`Main`, `PFL/Auriculares`, `Monitor`, auxiliares), selección de sample rate (44.1/48 kHz) y buffer (256/512/1024/2048, default 48k/512), estado de stream (`active/reconnecting/error`), indicador de fallback activo.
  - **Aceptación / Test:** Tests con store fake: cambio de dispositivo emite acción; muestra desconexión y fallback; validación de combinaciones.

- [ ] **[F15-09]** Crear `@r7r/block-scheduler` (programador: parrilla, publicidad, rotación, dar la hora)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-scheduler/src/Scheduler.tsx`, `ClockTemplateEditor.tsx`, `AdRulesEditor.tsx`, `RotationEditor.tsx`, `HourAnnounceConfig.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-scheduler --type block` → `pnpm --filter @r7r/block-scheduler add @r7r/ui-tabs@workspace:* @r7r/ui-input@workspace:* @r7r/ui-select@workspace:* @r7r/ui-toggle@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-dialog@workspace:* @r7r/ui-dropdown@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-12, F14-10, F14-11, F13-12, F13-02
  - **Detalle:** Editor de bloques horarios y plantillas de reloj (slots con offset y tipo), reglas publicitarias (vigencia, franjas, topes día/hora, separación, prioridad), rotación (ventana sin repetición, cuotas), configuración de "dar la hora" (clips por hora/minuto, fallback) y vista previa de próxima hora; guardado vía IPC con estado dirty/validación.
  - **Aceptación / Test:** Tests de edición y validación (solapes, offsets) sobre store fake; guardado emite payload válido.

- [ ] **[F15-10]** Crear `@r7r/block-codec-settings` (perfiles de códec, estimador de disco y recetas)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-codec-settings/src/CodecSettings.tsx`, `CodecProfileTable.tsx`, `StorageEstimatorBar.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-codec-settings --type block` → `pnpm --filter @r7r/block-codec-settings add @r7r/ui-table@workspace:* @r7r/ui-select@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-panel@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-utils@workspace:* @r7r/shared-types@workspace:* @r7r/shared-store@workspace:*`
  - **Depende de:** F14-18, F14-11, F13-03, F13-02
  - **Detalle:** Tabla de los ≥ 8 perfiles (lossless/lossy, bitrate, sample rate, canales), asignación opcional por categoría (8 categorías + personalizadas), estimador de peso (MB/hora y GB/1.000 canciones) calculado con `formatStorageEstimate`, edición de receta DSP por preset (JSON validado en backend).
  - **Aceptación / Test:** Tests: todos los perfiles renderizan con estimaciones; cambio de perfil por categoría emite payload; formato de unidades.

- [ ] **[F15-11]** Crear `@r7r/block-vault-security` (llaves, bóvedas e integridad)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-vault-security/src/VaultSecurity.tsx`, `IntegrityAlerts.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-vault-security --type block` → `pnpm --filter @r7r/block-vault-security add @r7r/ui-dialog@workspace:* @r7r/ui-input@workspace:* @r7r/ui-button@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-table@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-14, F14-10, F14-18, F14-04
  - **Detalle:** Estado del llavero del SO, exportar/importar keyfile (diálogo con contraseña y confirmación, nunca muestra la clave), configuración de contraseña maestra, lista de bóvedas con tamaño/máximo, acción de verificar integridad y lista de medios `NeedsReimport` conservando metadatos/carátula/waveform.
  - **Aceptación / Test:** Tests de flujo de diálogo (éxito/error de contraseña con transport fake); render de alertas de integridad.

- [ ] **[F15-12]** Crear `@r7r/block-asrun-log` (historial legal As-Run virtualizado)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-asrun-log/src/AsRunLog.tsx`, `AsRunFilters.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-asrun-log --type block` → `pnpm --filter @r7r/block-asrun-log add @r7r/ui-virtual-list@workspace:* @r7r/ui-table@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-input@workspace:* @r7r/ui-button@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-17, F14-18, F13-12, F13-03
  - **Detalle:** Tabla virtualizada de entradas inmutables (`seq`, hora, tipo, título, planificado vs real, duración), filtros por fecha/tipo/búsqueda, carga incremental con paginación, acción "verificar cadena" mostrando resultado y punto roto si existe, exportación (delegada a backend) sin edición/borrado.
  - **Aceptación / Test:** Tests de filtros y paginación con store fake; 100.000 entradas virtualizadas; resultados de verificación de cadena mostrados.

- [ ] **[F15-13]** Crear `@r7r/block-network-outputs` (Icecast/Shoutcast, streams externos, monitor remoto)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-network-outputs/src/NetworkOutputs.tsx`, `StreamDestinationForm.tsx`, `ExternalStreams.tsx`, `RemoteMonitorPanel.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-network-outputs --type block` → `pnpm --filter @r7r/block-network-outputs add @r7r/ui-dialog@workspace:* @r7r/ui-input@workspace:* @r7r/ui-select@workspace:* @r7r/ui-toggle@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-status-dot@workspace:* @r7r/ui-table@workspace:* @r7r/ui-empty-state@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-14, F14-10, F14-11, F14-07, F13-12
  - **Detalle:** CRUD de destinos streaming (tipo, URL, mount, codec/bitrate, bus, credenciales enmascaradas), estado en vivo (Connecting/Live/Reconnecting/Error, bitrate, último error), flujo de streams externos con reconexión, panel de monitoreo remoto web (toggle, puerto, token con botón copiar/rotar, URL de escucha) y estado del aircheck (archivo actual, retención).
  - **Aceptación / Test:** Tests de formularios (validación, secretos enmascarados) y estados con store fake.

- [ ] **[F15-14]** Crear `@r7r/block-mic-aircheck` (micrófono en vivo + estado de grabación legal)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-mic-aircheck/src/MicPanel.tsx`, `AircheckPanel.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-mic-aircheck --type block` → `pnpm --filter @r7r/block-mic-aircheck add @r7r/ui-meter@workspace:* @r7r/ui-toggle@workspace:* @r7r/ui-slider@workspace:* @r7r/ui-badge@workspace:* @r7r/ui-button@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-22, F14-07, F14-08, F13-10
  - **Detalle:** Control de micrófono (abrir/cerrar, nivel de entrada en `<canvas>`, ganancia, enrutamiento Main/PFL/Monitor), indicador de ducking activo y parámetros básicos; panel aircheck con estado grabando/archivo actual/tamaño/duración y retención configurable.
  - **Aceptación / Test:** Tests de toggles y lectura de medidores sin re-render por frame; estados visuales.

- [ ] **[F15-15]** Crear `@r7r/block-continuity` (panel de continuidad 24/7)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-continuity/src/ContinuityPanel.tsx`, `EmergencyPlaylistEditor.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-continuity --type block` → `pnpm --filter @r7r/block-continuity add @r7r/ui-badge@workspace:* @r7r/ui-status-dot@workspace:* @r7r/ui-toggle@workspace:* @r7r/ui-input@workspace:* @r7r/ui-button@workspace:* @r7r/ui-panel@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:*`
  - **Depende de:** F14-04, F14-05, F14-07, F13-12
  - **Detalle:** Estado del detector de silencio muerto (umbral/duración), estado de failover y playlist de emergencia (lista editable de medios), estado de recuperación tras apagón (`clean_shutdown`, última sesión), heartbeat de subsistemas y enlaces/registro de logs.
  - **Aceptación / Test:** Tests de edición de playlist de emergencia y estados de heartbeat con store fake.

- [ ] **[F15-16]** Crear `@r7r/block-general-settings` (ajustes generales, servidor local opcional, tema)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `packages/block-general-settings/src/GeneralSettings.tsx`, `LocalServerPanel.tsx`, tests
  - **Comando CLI (si aplica):** `pnpm exec tsx scripts/new-package.ts block-general-settings --type block` → `pnpm --filter @r7r/block-general-settings add @r7r/ui-tabs@workspace:* @r7r/ui-toggle@workspace:* @r7r/ui-input@workspace:* @r7r/ui-select@workspace:* @r7r/ui-button@workspace:* @r7r/ui-kbd@workspace:* @r7r/ui-theme-toggle@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:* @r7r/shared-utils@workspace:*`
  - **Depende de:** F14-12, F14-07, F14-10, F14-11, F14-21, F13-12
  - **Detalle:** Selector de tema (usando `ui-theme-toggle` con la convención invertida documentada), umbral de precarga híbrida, umbral CPU de ingesta/límites sandbox, perfil de almacenamiento HDD/SSD, perfil de hardware detectado (solo lectura), y panel de servidor local WebSocket/HTTP **desactivado por defecto** con bind loopback, puerto, token (mostrar/copiar/rotar) y advertencia explícita al habilitar bind no-loopback.
  - **Aceptación / Test:** Tests de validaciones de ajustes y de que el servidor arranca desactivado; semántica del toggle de tema verificada.

- [ ] **[F15-17]** Integrar la aplicación raíz `apps/desktop` ensamblando shell, bloques, stores y transporte real
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts`, `apps/desktop/tests/app.test.tsx`
  - **Comando CLI (si aplica):** `pnpm --filter desktop add @r7r/shared-ipc@workspace:* @r7r/shared-store@workspace:* @r7r/shared-types@workspace:* @r7r/shared-utils@workspace:* @r7r/block-app-shell@workspace:* @r7r/block-decks-grid@workspace:* @r7r/block-cartwall@workspace:* @r7r/block-queue@workspace:* @r7r/block-library@workspace:* @r7r/block-ingest-monitor@workspace:* @r7r/block-devices@workspace:* @r7r/block-scheduler@workspace:* @r7r/block-codec-settings@workspace:* @r7r/block-vault-security@workspace:* @r7r/block-asrun-log@workspace:* @r7r/block-network-outputs@workspace:* @r7r/block-mic-aircheck@workspace:* @r7r/block-continuity@workspace:* @r7r/block-general-settings@workspace:*` (verificar sintaxis workspace con pnpm)
  - **Depende de:** F15-01, F15-03, F15-04, F15-05, F15-06, F15-07, F15-08, F15-09, F15-10, F15-11, F15-12, F15-13, F15-14, F15-15, F15-16, F13-08
  - **Detalle:** `App` conecta `TauriTransport` real → suscripción de `RadioEvent` que despacha a los slices (`applyEngineEvent`, `ingestStore`, `devicesStore`, `asrunStore`, `settingsStore`) y sincroniza estado inicial (`api_get_state`); layout de vistas fiel a `design.jpg` (vista "Operación" con decks+cartwall+cola, "Biblioteca", "Programador", etc. según auditoría); elimina el shell mínimo del VS; manejo de errores de conexión IPC.
  - **Aceptación / Test:** Tests con `Transport` fake: evento `MetersSnapshot` no re-renderiza la app completa; navegación entre vistas; `typecheck`, `lint:ts`, `test`, `build` verdes.

- [ ] **[F15-18]** Verificación visual contra `design.jpg` (capturas automatizadas y checklist manual)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/tests/visual.spec.ts`, `playwright.config.ts`, `docs/visual-checklist.md`
  - **Comando CLI (si aplica):** `pnpm add -D -w @playwright/test` → `pnpm exec playwright install chromium` → `pnpm exec playwright test`
  - **Depende de:** F15-17
  - **Detalle:** Levantar `pnpm --filter desktop preview` (con `Transport` fake/mock en modo demo `?demo=1` con datos representativos) y capturar vistas principales en modo oscuro y claro (clase `.dark`); comparar contra `design.jpg` (checklist manual lado a lado + capturas versionadas como referencia en `docs/visual-reference/`); detectar desbordes/scroll horizontal; verificar tipografías locales cargadas.
  - **Aceptación / Test:** Suite Playwright headless verde en CI (o job dedicado) y checklist firmado en el PR contra `design.jpg` en ambos modos.

- [ ] **[F15-19]** Verificación de rendimiento del frontend (virtualización, `<canvas>` 60 fps, bundle)
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/tests/perf.spec.ts`, `scripts/ci/check-bundle-size.ts`
  - **Comando CLI (si aplica):** `pnpm exec playwright test apps/desktop/tests/perf.spec.ts` · `pnpm exec tsx scripts/ci/check-bundle-size.ts`
  - **Depende de:** F15-17, F15-18
  - **Detalle:** Medir con Playwright/DevTools protocol: (a) 4 decks + 8 medidores canvas activos durante 10 s → fps medio ≥ 55 en headless con GPU software o documentar umbral realista por entorno; (b) biblioteca con 100.000 filas: solo ~filas visibles montadas, scroll fluido; (c) presupuesto de bundle (JS gzip inicial y chunk de cada bloque) comprobado por script; (d) auditoría de `contain-layout-style`/`overflow-anchor-none`/`tabular-nums` en bloques clave. Documentar resultados en `docs/perf-frontend.md`.
  - **Aceptación / Test:** Scripts fallan si se supera el umbral de bundle o si el DOM monta más filas que el límite; reporte de fps adjunto como artefacto CI.

- [ ] **[F15-20]** Auditoría final de accesibilidad del frontend
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/tests/a11y.spec.ts`, `docs/a11y-report.md`
  - **Comando CLI (si aplica):** `pnpm add -D -w @axe-core/playwright` → `pnpm exec playwright test apps/desktop/tests/a11y.spec.ts`
  - **Depende de:** F15-18
  - **Detalle:** Escaneo axe en vistas principales (modo oscuro y claro), verificación de navegación completa por teclado (foco visible amber, orden lógico, modales con focus trap, atajos no atrapan al usuario), contraste de tokens en ambos modos, `prefers-reduced-motion` en canvas (frame estático).
  - **Aceptación / Test:** Sin violaciones críticas/serias en axe; checklist de teclado documentado en `docs/a11y-report.md`.

- [ ] **[F15-21]** Prueba E2E del cambio de tema respetando la convención invertida `.dark`
  - **Ámbito / Skill:** `TS [ub-mode: SÍ]`
  - **Paquete / Archivos:** `apps/desktop/tests/theme.spec.ts`
  - **Comando CLI (si aplica):** `pnpm exec playwright test apps/desktop/tests/theme.spec.ts`
  - **Depende de:** F15-17, F14-21, F12-04
  - **Detalle:** E2E: estado inicial por `ThemeMode`; cambiar a "Light" añade `.dark` a `<html>` y la apariencia coincide con el diseño claro; cambiar a "Dark" lo quita; "System" sigue `prefers-color-scheme` emulado por Playwright; persistencia tras recarga; sin flash de tema incorrecto (captura de fondo en primer paint documentada).
  - **Aceptación / Test:** Test Playwright verde; capturas adjuntas a `docs/visual-reference/`.
