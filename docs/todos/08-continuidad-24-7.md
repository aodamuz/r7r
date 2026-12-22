# Fase 8 — Continuidad 24/7 (logs rotativos, silencio muerto, recuperación tras apagón, As-Run consolidado)

> **Ubicación en el plan:** `08-continuidad-24-7.md` (9 de 17) · **Tareas:** 7 (F8-01 – F8-07).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/08-continuidad-24-7.md`.

- [ ] **[F8-01]** Implementar logging rotativo 24/7 de la aplicación
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/logging.rs`, `src-tauri/src/logging.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-audio tracing tracing-subscriber --features tracing-subscriber/env-filter` · `cargo add -p radio-audio tracing-appender`
  - **Depende de:** F6-23
  - **Detalle:** `tracing-appender` rolling diario por tamaño (p. ej. 50 MB) en `logs/`, retención configurable (p. ej. 14 días), un archivo de error separado; **nunca** logger en callback de audio; panic hook global que registra backtrace y marca `clean_shutdown=false`.
  - **Aceptación / Test:** Test con writer temporal rota al superar tamaño y respeta retención; verificar que `radio-audio` no usa `tracing` dentro del callback.

- [ ] **[F8-02]** Implementar detector de silencio muerto (dead air) sobre el bus maestro
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/continuity/dead_air.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F6-15, F6-20
  - **Detalle:** `DeadAirDetector { threshold_dbfs: -50, duration_ms: 2000 }`: hilo de control lee niveles/posición del bus Main (no en callback; el cálculo por bloque deja un contador atómico de muestras bajo umbral); si supera duración emite `DeadAirDetected { duration }`; reset al detectar señal; histéresis.
  - **Aceptación / Test:** Test headless: pausar todas las fuentes 3 s dispara evento una sola vez; reanudar resetea; no se dispara en silencios musicales bajo umbral de duración.

- [ ] **[F8-03]** Implementar playlist de emergencia con *failover* automático y retorno
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/continuity/emergency.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F8-02, F6-20
  - **Detalle:** `EmergencyPlaylist` configurable (IDs de medios en bóveda, en loop); al recibir `DeadAirDetected` (o error fatal de cola) el `FailoverController` carga/precarga y reproduce la playlist de emergencia con crossfade de entrada; registra As-Run `EmergencyStart`; retorna a la programación normal con comando manual o cuando la cola se recupera; notifica a la UI.
  - **Aceptación / Test:** Test headless: silencio forzado en Deck → tras umbral suena pista de emergencia en Main (energía detectada); retorno manual restaura programación original.

- [ ] **[F8-04]** Implementar recuperación automática tras apagón/reinicio del sistema
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/continuity/recovery.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-20, F6-20, F2-13
  - **Detalle:** Periodically (p. ej. cada 5 s y en cambios de pista) guardar `RecoveryState` (medio en aire, posición, cola, configuración de decks); al arrancar: si `clean_shutdown == false` → reconstruir cola, reposicionar pista en el punto guardado (o al inicio si el punto inválido) y reanudar reproducción tras pausa de seguridad configurable; registrar evento `RecoveredAfterCrash` en As-Run.
  - **Aceptación / Test:** Test: simular estado guardado y reinicio del motor → reproduce desde la posición esperada y emite evento; con `clean_shutdown=true` no reanuda automáticamente.

- [ ] **[F8-05]** Consolidar el As-Run Log legal inmutable desde los eventos del motor
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/continuity/asrun_writer.rs`
  - **Comando CLI (si aplica):** `N/A` (usa `AsRunRepository` de F3-18)
  - **Depende de:** F3-18, F6-20, F7-04
  - **Detalle:** Suscriptor de eventos del motor (`TrackStarted`, `TrackEnded`, `CrossfadeStarted`, `AdPlayed`, `HourAnnounced`, `ManualStart`, `EmergencyStart`, `MicOpened`, `StreamStatusChange`) → `AsRunEntry` en cola persistente (si DB ocupada, buffer en memoria con reintento; nunca bloquea audio) → `append`; metadata JSON con perfiles/duración real/tiempo planificado vs real.
  - **Aceptación / Test:** Test headless: reproducir 2 pistas + 1 cuña genera 3+ entradas correctas, cadena `verify_chain` válida; caída simulada de DB no pierde eventos tras reconectar.

- [ ] **[F8-06]** Implementar heartbeat y auto-reinicio de subsistemas críticos con backoff
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/src/continuity/supervisor.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F7-09, F8-03
  - **Detalle:** Cada subsistema (motor, destino Icecast, aircheck, monitor web, scheduler) publica heartbeat (contador/último timestamp); supervisor en hilo de control detecta tareas muertas y las reinicia con backoff exponencial y límite de intentos; eventos `SubsystemRestarted/SubsystemFailed` hacia la API; sin tocar el hilo de audio.
  - **Aceptación / Test:** Test con subsistema fake que "muere": se reinicia N veces con backoff y luego notifica `SubsystemFailed`; el bus Main sigue sonando durante el fallo.

- [ ] **[F8-07]** Pruebas de estrés de continuidad 24/7 en tiempo acelerado
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-audio/tests/continuity_stress.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F8-03, F8-04, F8-05, F8-06, F6-21
  - **Detalle:** Simulación de varias horas (tiempo simulado acelerado con sink headless): cola larga, crossfades, silencio inducido, desconexión mock de red, re-renders; invariantes: underrun total = 0 (o contado y acotado en escenarios de stress controlado de streaming), sin crecimiento monotónico de memoria (RSS estable entre ciclos), As-Run íntegro y cadena válida, sin panic.
  - **Aceptación / Test:** Test cabe en tiempo razonable de CI (< 60 s) con escala configurable; verde en `windows-latest`.
