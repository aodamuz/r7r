# Fase 7 — Servicios broadcast y red (Icecast/Shoutcast, micrófono, monitoreo web, aircheck, streams externos)

> **Ubicación en el plan:** `07-broadcast-red.md` (8 de 17) · **Tareas:** 9 (F7-01 – F7-09).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/07-broadcast-red.md`.

- [ ] **[F7-01]** Implementar cliente de salida Icecast/Shoutcast con reconexión automática
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/icecast.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio tokio --features rt-multi-thread,net,time,sync,macros,io-util,process`
  - **Depende de:** F6-16, F6-20, F5-07
  - **Detalle:** Tarea asíncrona que toma PCM del bus configurado (ring buffer dedicado), codifica en streaming vía proceso FFmpeg (MP3 u Ogg/Opus según configuración) y envía por HTTP/1.1 `PUT`/`SOURCE` a Icecast2/Shoutcast con `Authorization: Basic`, `Content-Type: audio/mpeg|application/ogg`, `Ice-Name`, `Ice-Genre`; reconexión con backoff exponencial (máx. configurable) manteniendo el buffer de audio sin bloquear el motor.
  - **Aceptación / Test:** Test con servidor TCP mock local que acepta `PUT`, recibe cabeceras correctas y stream; cerrar el socket provoca reintentos con backoff; test de que un fallo de red no afecta al bus `Main`.

- [ ] **[F7-02]** Implementar actualización de metadatos *now-playing* (ICY) en streams salientes
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/metadata.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F7-01
  - **Detalle:** Soporte `icy-metaint` (configurable) para insertar bloques `StreamTitle='...'` en el stream MP3, y/o endpoint `admin/metadata` de Icecast v2 con `song=` actualizado en cambios de pista desde As-Run/estado del motor; sanitización de caracteres.
  - **Aceptación / Test:** Test con mock verifica que tras cambio de pista aparece el bloque ICY con el título correcto y el largo del bloque es válido.

- [ ] **[F7-03]** Soportar múltiples destinos de streaming configurables de forma independiente
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/manager.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F7-01
  - **Detalle:** `StreamDestination { id, name, kind: Icecast|Shoutcast, url, mount, user, password_ref (guardado cifrado/llave), codec_profile_id, bus: BusId, enabled }`; CRUD en settings/DB; cada destino corre independiente con su estado (`Connecting`, `Live`, `Reconnecting`, `Error`) consultable y eventos.
  - **Aceptación / Test:** Dos destinos mock con bitrates distintos reciben streams simultáneamente; deshabilitar uno no afecta al otro.

- [ ] **[F7-04]** Implementar entrada de micrófono en vivo con canal de baja latencia y activación de ducking
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/input/microphone.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio cpal` (ya presente; usar `build_input_stream`)
  - **Depende de:** F6-13, F6-16
  - **Detalle:** Trait `AudioInputDevice` + `CpalInputProvider` + `MockInputProvider` para tests; stream de entrada 48 kHz/512 con ring buffer hacia una voz de bus dedicada (ruteable a Main/Monitor/PFL); al activarse (gate por niveles configurable) genera señal clave para ducking de música; medidor de nivel de entrada; sin allocs en callback de entrada.
  - **Aceptación / Test:** Test con `MockInputProvider` inyecta seno y verifica que sale en Main y activa ducking sobre el deck; sin dispositivo de entrada → error tipado sin panic.

- [ ] **[F7-05]** Implementar monitoreo remoto web por HTTP con audio Opus/OGG autenticado por token
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/web_monitor.rs`, `crates/radio-audio/src/net/web_player.html`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio axum --features ws` · `cargo add -p radio-audio tower-http --features cors` (opcional, evaluar)
  - **Depende de:** F7-01, F6-05
  - **Detalle:** Servidor HTTP embebido (solo activo si `web_monitor.enabled`), bind `127.0.0.1` por defecto, endpoint `GET /monitor?token=...` (o header) que sirve un HTML mínimo con `<audio>` apuntando a `GET /monitor/stream` que entrega Ogg/Opus (o MP3) codificado desde el bus configurado (default `Main` o `PFL`); token de alta entropía comparado en tiempo constante; desactivado por defecto.
  - **Aceptación / Test:** Test loopback: sin token → 401; con token → 200 con `Content-Type` correcto y bytes de stream decodificables (primeros KB con cabecera Ogg); desactivado → conexión rechazada.

- [ ] **[F7-06]** Implementar monitoreo WebRTC opcional tras feature flag `webrtc` (experimental)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/webrtc.rs`, `crates/radio-audio/Cargo.toml`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio str0m --optional` → declarar feature propia `webrtc = ["dep:str0m"]` (campo sin CLI)
  - **Depende de:** F7-05
  - **Detalle:** Pista de audio sendonly Opus desde el bus de monitoreo con `str0m` (ICE/DTLS/SRTP loopback), señalización ofrecida por el servidor HTTP local; **default feature off** para no comprometer el build ni el gate. Documentar estado experimental.
  - **Aceptación / Test:** `cargo check -p radio-audio --features webrtc` compila en CI, y test de loopback ICE/DTLS con dos instancias en `127.0.0.1` recibe paquetes RTP (gateado si inestable en CI; documentar).

- [ ] **[F7-07]** Implementar *aircheck*/logger legal 24/7 con rotación de archivos
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/aircheck.rs`, `crates/radio-db/migrations/0006_aircheck.sql`
  - **Comando CLI (si aplica):** `N/A` (usa `tokio::process` para FFmpeg de F5-07 para MP3/Opus/FLAC)
  - **Depende de:** F6-14, F6-05, F7-03
  - **Detalle:** Consume copia del bus `Main` post-limitador vía ring buffer; escribe archivos rotativos por duración (p. ej. cada 60 min) o tamaño máximo, nombre UTC (`aircheck_YYYYMMDD_HHMMSS.{mp3|ogg|flac}`), registro en tabla `aircheck_files(path, started_at, ended_at, size_bytes, duration_ms, codec)`; política de retención configurable (días/GB) con purga; nunca bloquea el callback.
  - **Aceptación / Test:** Test con reloj/tiempo simulado y sink headless: genera ≥ 2 archivos rotados con duración correcta y filas en DB; retención borra los más antiguos.

- [ ] **[F7-08]** Implementar entrada de streams externos HTTP/Icecast con reconexión y jitter buffer
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/input/external_stream.rs`
  - **Comando CLI (si aplica):** `N/A` (cliente HTTP con `tokio` o `reqwest` si se añade: `cargo add -p radio-audio reqwest --features stream,rustls-tls`)
  - **Depende de:** F7-01, F6-07, F6-04
  - **Detalle:** `ExternalStreamSource { url, codec_hint, buffer_ms }`: conexión HTTP GET streaming, buffer de jitter circular, decode (symphonia o FFmpeg fallback) y reproducción en voz/ bus configurable (fuente en vivo); reconexión automática con backoff y estado; metadatos ICY opcionales.
  - **Aceptación / Test:** Test con servidor mock local sirve bytes OGG/MP3 y el motor reproduce en bus Main sin underrun; cortar el servidor → estado `Reconnecting` y recuperación al volver.

- [ ] **[F7-09]** Exponer telemetría y salud de conexiones de red hacia la API
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/net/status.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F7-03, F7-05, F7-07, F7-08
  - **Detalle:** `NetworkStatusSnapshot` con estado/bitrate/buffering/último error por destino, monitor remoto, aircheck (archivo actual, tamaño) y streams externos; publicación por snapshots y eventos de cambio de estado; consumido por `radio-api`/UI.
  - **Aceptación / Test:** Test unitario de construcción de snapshot y de emisión de eventos al cambiar estado mock.
