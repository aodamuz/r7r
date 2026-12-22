# Fase 9 — `radio-scheduler` (reloj exacto, publicidad, rotación, "dar la hora", trait TTS)

> **Ubicación en el plan:** `09-radio-scheduler.md` (10 de 17) · **Tareas:** 9 (F9-01 – F9-09).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/09-radio-scheduler.md`.

- [ ] **[F9-01]** Implementar reloj de eventos exacto con compensación de deriva
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/clock.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-scheduler --path crates/radio-core` · `cargo add -p radio-scheduler time --features serde,formatting,parsing,local-offset`
  - **Depende de:** F2-11
  - **Detalle:** `SchedulerClock` con `ClockSource` trait (`SystemClock` real basado en `Instant` + hora local; `FakeClock` para tests); eventos programados por instante absoluto, hilo dedicado con espera hasta `deadline - now` y recálculo tras despertar (sin acumular drift), resolución configurable (≤ 10 ms), cambios de hora/DST manejados documentadamente.
  - **Aceptación / Test:** Test con `FakeClock`: N eventos a intervalos exactos se disparan en orden y en el instante esperado; test real dispara 10 eventos a 100 ms con jitter medio documentado (< 5 ms en CI holgado).

- [ ] **[F9-02]** Modelar programación: bloques horarios, plantillas de reloj y slots
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/schedule.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F2-02, F2-11
  - **Detalle:** `ScheduleBlock { id, name, days_of_week, start_time_local, end_time_local }`; `ClockTemplate { id, name, slots: Vec<ClockSlot> }`; `ClockSlot { offset_secs, kind: SlotKind { FixedMedia(media_id), CategoryRotation(category_id), Playlist(id), LiveExternal(source_id), HourAnnounce, AdBreak(ad_block_id) }, params }`; validación de no solapamiento de bloques y offsets crecientes dentro de la hora.
  - **Aceptación / Test:** Tests de validación (solapes, offsets fuera de rango) y serde.

- [ ] **[F9-03]** Implementar motor de reglas publicitarias (vigencia, dayparts, topes, separación, prioridad)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/ads.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F9-02, F3-09
  - **Detalle:** `AdRule { media_id, valid_from, valid_to, dayparts, max_per_day, max_per_hour, min_separation_secs, priority }`; `AdSelector::select(block, now, history_counters, last_played) -> Result<SelectedAd, NoAdAvailable>`; orden por prioridad y rotación equitativa; tests exhaustivos de casos borde: campaña expirada, fuera de franja, tope alcanzado, separación insuficiente, empates de prioridad, sin anuncios disponibles (el bloque se acorta con jingle/pisador según config).
  - **Aceptación / Test:** Matriz de tests con reloj fake covering cada regla y combinaciones; determinismo con semilla.

- [ ] **[F9-04]** Implementar rotación musical (ventana sin repetición, cuotas, pesos)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/rotation.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F9-02, F2-02
  - **Detalle:** `RotationPolicy { no_repeat_window: usize, max_per_artist_per_hour, category_weights, excluded_media }`; `RotationEngine::next(category_id, context) -> MediaId` evitando las últimas N pistas y respetando cuotas; persistencia del historial reciente; tests deterministas con RNG con semilla.
  - **Aceptación / Test:** 1.000 extracciones no repiten dentro de la ventana; cuotas de artista se cumplen; categoría vacía → error tipado `NoCandidates`.

- [ ] **[F9-05]** Implementar selección de clips de voz para "dar la hora"
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/hour_announce.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F9-02, F2-02
  - **Detalle:** Convención de nombres/metadatos de clips pregrabados en la categoría `HourClips` (p. ej. `hora_00..23`, `minuto_00..59` opcionales, `intro_hora`, `despedida_hora`); `HourAnnounceSelector::clips_for(datetime_local) -> Vec<MediaId>` combinando piezas existentes (hora exacta + minutos si aplica) y reglas de precedencia; si no hay clip de la hora → fallback configurable (silencio o jingle).
  - **Aceptación / Test:** Tests con catálogo mock de clips: 13:00 → `hora_13`; 13:30 sin minuto → solo `hora_13`; sin clips → fallback.

- [ ] **[F9-06]** Definir trait `TimeAnnouncer` y `TtsProvider` (futuro TTS local offline) con implementación por clips
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/announcer.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F9-05
  - **Detalle:** `trait TtsProvider { fn synthesize(&self, text: &str, lang: &str) -> Result<AudioBuffer, RadioError>; fn is_available(&self) -> bool }` (sin implementación concreta aún; solo contrato extensible); `trait TimeAnnouncer { fn announce_plan(&self, datetime_local) -> AnnouncePlan }`; `ClipTimeAnnouncer` implementa el plan usando clips; `TtsTimeAnnouncer` futuro queda como struct no-op que devuelve `Unsupported` documentado.
  - **Aceptación / Test:** Trait object-safe; tests del `ClipTimeAnnouncer` con catálogo fake; documentar extensión futura en `docs/adr/0006-tts-local.md`.

- [ ] **[F9-07]** Implementar compilador de parrilla → cola de emisión con validación de bóveda
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/compiler.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F9-02, F9-03, F9-04, F9-05, F2-06
  - **Detalle:** `compile_queue(now, horizon) -> Vec<QueueItem>` (pista/hora anuncio/bloque ads/jingle) con `planned_start`; valida existencia y estado `Valid` en `StorageRepository` (medios `NeedsReimport`/`Failed` se reemplazan o se marca `Missing`); recorta/recalcula duraciones; salida serializable para UI y motor.
  - **Aceptación / Test:** Test con programación de 2 horas y catálogo fake: cola ordenada, offsets correctos, hueco cubierto por fallback si falta un medio.

- [ ] **[F9-08]** Integrar scheduler → `radio-audio` (disparo de cola, skip por disponibilidad y registro As-Run)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-scheduler/src/runner.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-scheduler --path crates/radio-audio`
  - **Depende de:** F9-07, F6-20, F8-05
  - **Detalle:** `SchedulerRunner` consume la cola compilada y ejecuta comandos del motor (`load`, `crossfade_to`, `play`) respetando `planned_start` con margen de anticipación para precargar (según híbrido < 5 min); si un medio falla al cargar → skip con evento `MissingMedia` y siguiente; pausa/reanudación manual (modo live-assist) sin romper el reloj.
  - **Aceptación / Test:** Test end-to-end headless: cola de 3 pistas arranca cada una en su instante planificado (fake clock), fallo de la 2.ª se salta y registra evento.

- [ ] **[F9-09]** Persistir programación y contadores publicitarios en `radio-db`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/schedule_repo.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-09, F9-03, F2-07
  - **Detalle:** Implementación de `ScheduleRepository`: CRUD de bloques/plantillas/listas/reglas; `increment_ad_counter(media_id, day)` atómico y `get_counters(media_id, range)`; `list_played_since(media_id, instant)`; reset lógico diario por fecha local; tests de atomicidad y de reinicio (persistencia entre aperturas).
  - **Aceptación / Test:** Tests de conteo concurrente y de consulta por rango; contadores sobreviven a reapertura de DB.
