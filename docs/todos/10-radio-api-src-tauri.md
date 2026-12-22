# Fase 10 — `radio-api` (contrato unificado) e integración en `src-tauri`

> **Ubicación en el plan:** `10-radio-api-src-tauri.md` (11 de 17) · **Tareas:** 14 (F10-01 – F10-14).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/10-radio-api-src-tauri.md`.

- [ ] **[F10-01]** Definir el contrato completo de comandos y eventos de `radio-api`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/contract.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-api --path crates/radio-audio` · `cargo add -p radio-api --path crates/radio-scheduler` · `cargo add -p radio-api --path crates/radio-dsp`
  - **Depende de:** F2-11, F5-12, F6-20, F9-08
  - **Detalle:** `ApiRequest` (tag `kind`): `GetState`, `ImportFile`, `ListLibrary`, `PlayMedia`, `Pause`, `Stop`, `Seek`, `LoadQueue`, `SetGain`, `Crossfade`, `GetDevices`, `GetMeters`, `GetIngestJobs`, `PauseIngest`, `ResumeIngest`, `ForceIngest`, `GetSchedule`, `SaveSchedule`, `GetAsRun`, `VerifyAsRun`, `GetSettings`, `UpdateSettings`, `ExportKeyfile`, `ImportKeyfile`, `GetNetworkStatus`, `EnableLocalServer`…; `RadioEvent` (`StateChanged`, `MetersSnapshot`, `IngestProgress`, `IngestStateChanged`, `DeviceEvent`, `NetworkStatus`, `AsRunAppended`, `Notification`, `IntegrityAlert`…); `ApiError` tipado con códigos de `RadioError`; `api_version: u32`.
  - **Aceptación / Test:** Golden snapshots JSON de cada variante y round-trip serde.

- [ ] **[F10-02]** Implementar fachada `RadioService` que orquesta repositorios, motor, scheduler e ingesta
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/service.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-01, F6-20, F5-01, F3-17, F8-05, F4-19
  - **Detalle:** `RadioService` con dependencias inyectadas (traits `StorageRepository`, `ScheduleRepository`, etc. + handle del motor + supervisor de sidecar); `handle(request) -> Result<ApiResponse, ApiError>`; suscripción de eventos con `tokio::sync::broadcast`; validación de entrada en frontera; no contiene lógica de negocio duplicada.
  - **Aceptación / Test:** Tests unitarios de la fachada con dobles (fake repo/engine) para los comandos principales y de errores tipados.

- [ ] **[F10-03]** Exportar bindings TypeScript con `ts-rs` a `packages/shared-types/src/generated`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/bindings.rs`, `crates/radio-api/tests/export_bindings.rs`, `packages/shared-types/src/generated/`
  - **Comando CLI (si aplica):** `cargo add -p radio-api ts-rs` → `TS_RS_EXPORT_DIR=../../packages/shared-types/src/generated cargo test -p radio-api export_bindings`
  - **Depende de:** F10-01
  - **Detalle:** Derivar `TS` de ts-rs en todos los tipos del contrato; test `export_bindings` que exporta (usar API vigente de ts-rs verificando su versión); en CI añadir paso que regenera y compara con `git diff --exit-code packages/shared-types/src/generated` para garantizar contrato sincronizado.
  - **Aceptación / Test:** Archivos `.ts` generados versionados; `git diff --exit-code` falla si Rust cambia sin regenerar.

- [ ] **[F10-04]** Implementar servidor local opcional WebSocket/HTTP con autenticación por token
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/server/mod.rs`, `crates/radio-api/src/server/auth.rs`, `crates/radio-api/Cargo.toml`
  - **Comando CLI (si aplica):** `cargo add -p radio-api axum --features ws --optional` · `cargo add -p radio-api tokio --features rt-multi-thread,net,time,sync,macros` · `cargo add -p radio-api subtle rand` → declarar feature propia `server = ["dep:axum"]` (campo sin CLI)
  - **Depende de:** F10-02
  - **Detalle:** Desactivado por defecto (`ServerConfig.enabled = false`); al habilitarse bind `127.0.0.1:<port>`; token aleatorio 256 bits generado al habilitar, almacenado de forma segura y comparado en tiempo constante (`subtle::ConstantTimeEq`) vía header `Authorization: Bearer`; `GET /health` sin auth solo `{ ok: true }`; `GET /ws` con auth y `POST /rpc` opcional; `command` para habilitar/deshabilitar/rotar token en caliente.
  - **Aceptación / Test:** Tests loopback: desactivado → conexión rechazada; token ausente/erróneo → 401; token correcto → upgrade WS 101; rotar token invalida el anterior.

- [ ] **[F10-05]** Implementar protocolo WebSocket: correlación petición/respuesta y suscripción a eventos
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/server/ws.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-04
  - **Detalle:** Mensajes `{ id, request }` → `{ id, ok, response|error }`; eventos `{ event, payload }` broadcast a clientes suscritos (todos por defecto), backpressure con límite de cola por cliente (si cliente lento se cierra con código); heartbeat ping/pong; máx. tamaño de mensaje; mismo contrato `ApiRequest`/`RadioEvent` que Tauri IPC.
  - **Aceptación / Test:** Test de integración loopback con cliente WS: request/respuesta correlacionados fuera de orden, eventos recibidos, cliente lento desconectado.

- [ ] **[F10-06]** Endurecer seguridad del servidor local (binding, validación, límites)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/server/security.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-05
  - **Detalle:** Rechazo por defecto de binds no-loopback salvo opt-in explícito con advertencia en settings (futuro multi-cabina LAN); límites de payload (p. ej. 1 MiB), timeout de inactividad, límite de conexiones concurrentes; no loguear tokens; CORS cerrado; tests de rechazo de bind `0.0.0.0` sin opt-in.
  - **Aceptación / Test:** Tests unitarios de cada límite y de la política de bind; revisión de que ningún error refleja el token.

- [ ] **[F10-07]** Integrar `radio-api` en `src-tauri`: estado gestionado, comandos IPC y eventos Tauri
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/lib.rs`, `src-tauri/src/commands/mod.rs`, `src-tauri/capabilities/default.json`
  - **Comando CLI (si aplica):** `cargo add -p radio-desktop tokio --features rt-multi-thread,sync,time` · `cargo add -p radio-desktop tracing`
  - **Depende de:** F10-02, F1-08
  - **Detalle:** `app.manage(RadioServiceHandle)`; cada comando IPC (`api_get_state`, `api_import_file`, `api_play_media`, `api_get_meters`, … o un único `api_request` tipado; preferir comandos tipados por dominio que delegan en `RadioService::handle`) convertido a `tauri::command`; `tokio::spawn` de un listener de `broadcast::Receiver<RadioEvent>` que hace `app.emit("radio://event", event)`; capabilities mínimas (core, event) sin permisos innecesarios. Throttle de `MetersSnapshot` (≤ 30 Hz) en el emisor.
  - **Aceptación / Test:** `cargo check -p radio-desktop`; tests unitarios de serialización de respuestas de comandos; build Tauri en CI verde.

- [ ] **[F10-08]** Implementar supervisión del sidecar `radio-ingest` desde `src-tauri`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/sidecar.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F5-16, F3-06
  - **Detalle:** `IngestSupervisor`: resuelve ruta del binario junto al ejecutable (sufijo target triple en empaquetado; `target/debug|release` en dev), lanza `radio-ingest --ipc ...` con working dir y args de sandbox (límites RAM/tiempo, low priority, umbral CPU), lee stdout JSONL → eventos a `radio-api`; escribe comandos a stdin; crash → reinicio con backoff y reencolado de pendientes; shutdown limpio en `RunEvent::ExitRequested`.
  - **Aceptación / Test:** Test con binario fake/real en `target/debug`: handshake, envío de import, recepción de eventos, kill simulado → reinicio automático; sin procesos huérfanos tras salir.

- [ ] **[F10-09]** Resolver rutas de aplicación, inicialización de primer arranque y migraciones al inicio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/paths.rs`, `src-tauri/src/bootstrap.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-desktop --path crates/radio-db` · `cargo add -p radio-desktop --path crates/radio-dsp`
  - **Depende de:** F3-06, F3-03
  - **Detalle:** En setup de Tauri obtener `app.path().app_data_dir()/R7R`; crear `AppPaths`; primer arranque: generar/leer clave del llavero (o solicitar contraseña maestra si el usuario optó por ello), crear `metadata.db`/`vault_0001.db`, ejecutar migraciones y seed; segundo arranque: abrir y verificar versión de esquema; errores de descifrado → evento `Notification` bloqueante en UI.
  - **Aceptación / Test:** Test de bootstrap con `tempfile` (sin Tauri window) crea toda la estructura; reapertura idempotente.

- [ ] **[F10-10]** Implementar ciclo de vida de arranque/parada con recuperación
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/bootstrap.rs`, `src-tauri/src/lifecycle.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-08, F10-09, F8-04, F8-05, F9-08
  - **Detalle:** Orden de arranque: logging → paths/migraciones → claves → hardware profile (`RuntimeSizing`) → `RadioAudioEngine` con salidas configuradas → recuperación (`RecoveryState`, `ingest_jobs`) → scheduler → supervisor de sidecar → servidor local (si habilitado) → ventana. Apagado ordenado: detener scheduler, guardar `RecoveryState` con `clean_shutdown=true`, shutdown de motor/sidecar, flush As-Run, cerrar DB.
  - **Aceptación / Test:** Test de integración headless (feature test harness) arranque→estado listo→apagado→estado persistido correcto; orden de pasos verificado con logs/eventos.

- [ ] **[F10-11]** Aplicar `HardwareProfile` al dimensionado de motor e ingesta al inicio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/src/bootstrap.rs`
  - **Comando CLI (si aplica):** `N/A` (usa `radio-core::hardware` de F2-05)
  - **Depende de:** F10-10, F2-05
  - **Detalle:** `detect()` al inicio → `RuntimeSizing` alimenta `IngestSupervisor` (límites RAM, workers) y `RadioAudioEngine` (presupuesto de caché PCM, tamaño de ring buffers); valores registrados en log y expuestos en `GetState` para diagnóstico/UI.
  - **Aceptación / Test:** Test con perfil inyectado verifica que args del sidecar y config del motor reflejan el sizing; log contiene el perfil detectado.

- [ ] **[F10-12]** Exponer medidores y estado en tiempo real hacia el frontend (eventos/polling)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-api/src/service.rs`, `src-tauri/src/commands/mod.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-07, F6-15
  - **Detalle:** `RadioEvent::MetersSnapshot` emitido a ≤ 30 Hz (o solo si cambia) con `MeterSnapshot` + estado de voces/posiciones; comando `api_get_meters` para polling puntual; sin serializar en el callback de audio (construcción del snapshot en tarea async a partir del seqlock).
  - **Aceptación / Test:** Test de que no se emite a más de la frecuencia configurada; payload conforme al tipo exportado TS.

- [ ] **[F10-13]** Escribir tests de integración headless de `src-tauri`/`RadioService`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `src-tauri/tests/service_integration.rs`, `crates/radio-api/tests/service_flow.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F10-10, F10-12
  - **Detalle:** Flujos completos sin ventana: primer arranque con claves fake → importar fixture por petición → reproducir headless (sink WAV) → consultar estado/medidores → As-Run verificado → apagado y recuperación. Usar `HeadlessFileSink` y `MockDeviceProvider`.
  - **Aceptación / Test:** Tests corren en `rust-tests` en `windows-latest` sin interacción gráfica.

- [ ] **[F10-14]** Endurecer `tauri.conf.json` (CSP, capabilities, ventana) y verificar mínimos de seguridad
  - **Ámbito / Skill:** `CI/Docs`
  - **Paquete / Archivos:** `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`
  - **Comando CLI (si aplica):** `N/A` (configuración)
  - **Depende de:** F10-07, F10-09
  - **Detalle:** `app.security.csp` restrictiva (`default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:` según necesidad real del canvas/fuentes); `withGlobalTauri: false`; capabilities mínimas (core:event, sin shell abierto); ventana inicial 1440×900, `resizable`, `minWidth/minHeight`; `identifier` estable `com.r7r.radio`; `bundle.active = true`; `bundle.externalBin` definido en F0-21.
  - **Aceptación / Test:** `pnpm tauri build` (CI) verde con CSP; sin recursos remotos (offline total) en el HTML/dist generado.
