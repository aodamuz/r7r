# Fase 3 — `radio-db` (SQLCipher, llaves, bóvedas particionadas, integridad, As-Run Log)

> **Ubicación en el plan:** `03-radio-db.md` (4 de 17) · **Tareas:** 23 (F3-01 – F3-23).
> Se trabaja sobre este contenido únicamente cuando está promovido a `docs/CURRENT.md`; al completar todas sus tareas se archiva como `docs/done/03-radio-db.md`.

- [ ] **[F3-01]** Implementar módulo de conexión SQLCipher con PRAGMAs base
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/connection.rs`
  - **Comando CLI (si aplica):** `N/A` (`rusqlite` con `bundled-sqlcipher-vendored-openssl` ya añadido en F0-24)
  - **Depende de:** F1-01, F2-01
  - **Detalle:** `DbKey` (32 bytes, zeroize) aplicar con `PRAGMA key = "x'<hex>'"` antes de cualquier otra PRAGMA; `foreign_keys=ON`, `busy_timeout=5000`, `journal_mode=WAL`, `synchronous=NORMAL`; verificación de clave con `SELECT count(*) FROM sqlite_master` tipada como `RadioError::Crypto`. Separar `open_metadata` y `open_vault` (este con `page_size` y `cipher_page_size` iguales).
  - **Aceptación / Test:** Tests: archivo en disco no contiene cabecera `SQLite format 3`; clave errónea devuelve `Crypto`; reapertura correcta.

- [ ] **[F3-02]** Implementar sistema de migraciones versionadas e idempotentes
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/migrations.rs`, `crates/radio-db/migrations/*.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-01
  - **Detalle:** Tabla interna `schema_migrations(version, applied_at)`; cada migración en archivo `.sql` embebido con `include_str!`; transacción por migración; prohibido downgrade; ejecución automática al abrir.
  - **Aceptación / Test:** Test: DB vacía → última versión; ejecutar dos veces es idempotente; migración fallida hace rollback y no avanza versión.

- [ ] **[F3-03]** Implementar `KeyProvider` con llavero nativo del SO para arranque automático 24/7
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/keyring_provider.rs`, `crates/radio-db/src/keys.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db keyring --features windows-native,apple-native,sync-secret-service` (confirmar nombres de features con `cargo add keyring --help`; si Linux falla, usar `linux-native`)
  - **Depende de:** F1-02, F2-01
  - **Detalle:** Trait `KeyProvider { store_master, load_master, delete_master }`; implementación `OsKeyringProvider` con servicio `r7r-radio` y cuenta `master-key`; generación aleatoria inicial con `rand::rngs::OsRng`; borrado seguro con zeroize. En primer arranque: si no existe, genera y guarda.
  - **Aceptación / Test:** Tests con `FakeKeyProvider` para la lógica; test de integración con keyring nativo marcado `#[ignore]` para ejecución manual local (CI no tiene llavero).

- [ ] **[F3-04]** Implementar exportación/importación de *keyfile* cifrado
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/keyfile.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db chacha20poly1305` · `cargo add -p radio-db zeroize --features derive` · `cargo add -p radio-db rand` · `cargo add -p radio-db serde --features derive`
  - **Depende de:** F3-03
  - **Detalle:** Formato `KeyfileEnvelope { version, kdf: argon2id, salt, nonce, ciphertext, tag, created_at }` (JSON con blobs base64 o binario versionado); `export_keyfile(master_key, passphrase) -> Vec<u8>` y `import_keyfile(bytes, passphrase) -> DbKey`; parámetros Argon2id documentados y almacenados en el sobre.
  - **Aceptación / Test:** Round-trip; passphrase errónea → `RadioError::Crypto`; modificación de un byte → fallo de autenticación; versión desconocida rechazada.

- [ ] **[F3-05]** Implementar derivación y verificación de contraseña maestra con Argon2id
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/master_password.rs`
  - **Comando CLI (si aplica):** `N/A` (`argon2` ya instalado en F1-02)
  - **Depende de:** F1-02, F3-01
  - **Detalle:** `MasterPasswordConfig { m_kib: 65536, t: 3, p: 1 }` (mínimos OWASP verificados); `derive_master_key(password, salt) -> DbKey`; verificación mediante intento de apertura de `metadata.db` (no almacenar la contraseña); salt por instalación en archivo `salt.bin` junto a la DB.
  - **Aceptación / Test:** Test determinista con vector propio; cambio de parámetros cambia la clave; test de que la clave derivada abre la DB real creada por Fase 1.

- [ ] **[F3-06]** Implementar layout de datos y resolución de rutas (`AppPaths`)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/paths.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db --path crates/radio-core`
  - **Depende de:** F3-01
  - **Detalle:** `AppPaths { root, metadata_db, vaults_dir, covers_dir, logs_dir, aircheck_dir, cache_dir }` con constructor `from_root(root)` que crea directorios; `vault_path(n) -> vault_NNNN.db` con formato de 4 dígitos (`vault_0001.db`); resolución del directorio de datos por plataforma se delega al host (src-tauri, F10-09).
  - **Aceptación / Test:** Tests con `tempfile`: creación idempotente de directorios y numeración de bóvedas.

- [ ] **[F3-07]** Migración v1: tablas de medios, marcadores, loudness, waveforms, fingerprints y carátulas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/migrations/0001_media.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-02
  - **Detalle:** `media_items(id PK, title, artist, album, year, genre, file_hash BLOB, codec_profile_id, duration_ms, sample_rate, channels, state, revision, source_path, created_at, updated_at)`, índices por `file_hash` y `state`; `media_markers`, `media_loudness`, `media_waveforms (svg TEXT, points INTEGER)`, `media_fingerprints (data BLOB, algorithm_ver)`, `media_covers (hash BLOB, mime, width, height, data BLOB)` con FKs `ON DELETE CASCADE`.
  - **Aceptación / Test:** Test de aplicación de migración + inserciones con FK; `PRAGMA foreign_key_check` vacío.

- [ ] **[F3-08]** Migración v2: categorías, perfiles de códec y recetas DSP JSON
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/migrations/0002_catalog.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-02
  - **Detalle:** `categories(id PK, kind, name, dsp_preset_id, codec_profile_id, color_token, is_builtin)`, `codec_profiles(id PK, params_json)`, `dsp_presets(id PK, name, recipe_json TEXT CHECK(json_valid(recipe_json)), version, created_at)`; seed idempotente de las 8 categorías base y perfiles desde `radio-core` (el seeding de recetas se hace en F3-19).
  - **Aceptación / Test:** Migración + seed sin duplicados al re-ejecutar; constraints JSON validados.

- [ ] **[F3-09]** Migración v3: programación, parrilla, reglas publicitarias, listas y contadores
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/migrations/0003_scheduler.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-02
  - **Detalle:** `schedule_blocks`, `clock_templates` (slots con offset de segundo y referencia a categoría/lista), `ad_rules (media_id, valid_from, valid_to, dayparts_json, max_per_day, max_per_hour, min_separation_secs, priority)`, `ad_counters(media_id, day, plays)` con PK compuesta, `playlists`, `playlist_items(position)`.
  - **Aceptación / Test:** Inserciones de prueba, borrado en cascada de lista→ítems, unicidad de `ad_counters`.

- [ ] **[F3-10]** Migración v4: As-Run Log, estado de recuperación, trabajos de ingesta y ajustes
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/migrations/0004_ops.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-02
  - **Detalle:** `asrun_log(seq INTEGER PRIMARY KEY AUTOINCREMENT, timestamp_utc, kind, media_id, title, planned_start, actual_start, duration_ms, metadata_json, prev_hash BLOB, entry_hash BLOB UNIQUE)` + triggers `BEFORE UPDATE`/`BEFORE DELETE` que abortan (`RAISE(ABORT, 'asrun_log is append-only')`); `recovery_state(id=1, payload_json, saved_at_utc, clean_shutdown)`; `ingest_jobs(id, media_id, state, attempts, last_error, source_path, progress_json, updated_at)`; `settings(key PK, value_json)`.
  - **Aceptación / Test:** Test de que UPDATE/DELETE sobre `asrun_log` fallan con error SQLite; resto de tablas operativas.

- [ ] **[F3-11]** Migración v1 de bóveda: tabla `chunks` alineada a páginas
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/migrations/vault_0001.sql`, `crates/radio-db/src/vault.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-01, F3-02
  - **Detalle:** `chunks(hash BLOB NOT NULL, chunk_index INTEGER NOT NULL, len INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY(hash, chunk_index)) WITHOUT ROWID`; `vault_meta(key, value)` con `page_size`, `schema_version`; validación en código de que `len <= CHUNK_SIZE_DEFAULT` y que `CHUNK_SIZE_DEFAULT % page_size == 0`; `PRAGMA cipher_page_size = page_size` y `PRAGMA page_size = page_size`.
  - **Aceptación / Test:** Test round-trip de chunks binarios; test de alineación (page_size 4096 → chunk 65536); `PRAGMA integrity_check` ok.

- [ ] **[F3-12]** Implementar `VaultManager` con particionado automático por tamaño máximo
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/vault_manager.rs`, `crates/radio-db/migrations/0005_vaults.sql`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-06, F3-11, F2-06
  - **Detalle:** Tabla `vaults(id INTEGER PK, filename TEXT UNIQUE, max_size_bytes, size_bytes, created_at)` en metadata; `VaultManager::new(paths, key, max_size_mb)`: al escribir un chunk elige la bóveda activa, y si `size_bytes + len > max_size_bytes` crea `vault_NNNN.db` siguiente; dedupe físico: si `(hash, chunk_index)` ya existe en cualquier bóveda no se reescribe; `size_bytes` se actualiza en la misma transacción lógica y se reconcilia con `page_count*page_size` al abrir.
  - **Aceptación / Test:** Test con `max_size_mb` diminuto (p. ej. 0.2 MB en config de test) fuerza la creación de vault_0002/0003; reapertura reconoce todas.

- [ ] **[F3-13]** Implementar escritura atómica de chunks + manifiesto de medio
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/vault_manager.rs`, `crates/radio-db/src/media_repo.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-12
  - **Detalle:** `store_media_atomic(media, chunks_iter)`: escribe todos los chunks en sus bóvedas, inserta fila `media_items` con `state = Valid` y el manifiesto (lista ordenada de `ChunkRef`) solo al finalizar; ante error intermedio elimina chunks huérfanos escritos en esta operación (compensación) y no deja fila visible.
  - **Aceptación / Test:** Test con fallo inyectado tras N chunks (trait `ChunkSink` fake) verifica que no queda medio `Valid` ni chunks huérfanos.

- [ ] **[F3-14]** Implementar verificación de integridad BLAKE3 por chunk con purga y estado `needs_reimport`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/integrity.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-13, F2-12
  - **Detalle:** `read_verified_chunk` recalcula BLAKE3 y compara con `hash`; `verify_media(media_id)`: si cualquier chunk falta o no coincide → elimina **todos** los chunks de ese medio en todas las bóvedas, marca `media_items.state = NeedsReimport`, conserva metadatos, carátula, waveform SVG y marcadores, y devuelve `IntegrityEvent::Corrupted { media_id, bad_chunks }` para notificación UI.
  - **Aceptación / Test:** Test: corromper un byte de un chunk (vía SQL directo) → `verify_media` retorna evento, chunks del medio borrados, metadatos/SVG intactos y estado `NeedsReimport`.

- [ ] **[F3-15]** Implementar política de duplicados: `omit` o `replace` con nuevo preset DSP
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/media_repo.rs`, `crates/radio-core/src/duplicates.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-13
  - **Detalle:** `enum DuplicatePolicy { Omit, ReplaceWithPreset { preset_id } }`; `find_by_file_hash` detecta existente; `Omit` devuelve `DuplicateOutcome::Skipped(existing_id)`; `ReplaceWithPreset` sustituye chunks y metadatos, incrementa `revision`, conserva el `id` lógico y registra qué preset se aplicó.
  - **Aceptación / Test:** Tests de ambos modos; verificar que en `Omit` no se escriben chunks nuevos; en `Replace` los chunks anteriores quedan reemplazados.

- [ ] **[F3-16]** Implementar perfiles de tuning HDD mecánico vs SSD/NVMe
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/tuning.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-01
  - **Detalle:** `enum StorageKind { Auto, Hdd, Ssd }`; `Ssd`: `journal_mode=WAL`, `synchronous=NORMAL`, `cache_size=-65536` (64 MiB), `mmap_size=268435456`, `temp_store=MEMORY`; `Hdd`: `journal_mode=WAL`, `synchronous=FULL`, `cache_size=-16384`, `mmap_size=0`, `page_size=4096`; `Auto` → SSD por defecto y detección best-effort documentada; función `apply_pragmas(conn, kind, is_vault)`.
  - **Aceptación / Test:** Test consulta `PRAGMA synchronous/cache_size/mmap_size` tras aplicar cada perfil.

- [ ] **[F3-17]** Implementar `SqliteStorageRepository` (medios, marcadores, loudness, waveforms, fingerprints, covers)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/repository.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-07, F3-08, F2-06
  - **Detalle:** Implementación completa del trait `StorageRepository` sobre `rusqlite` con sentencias preparadas, mapeo de errores a `RadioError::Storage`, paginación (`list_media(filter, limit, offset)`) y filtros por categoría/estado/texto (`LIKE` escapado). Incluye `covers` por hash.
  - **Aceptación / Test:** Tests CRUD completos con DB temporal cifrada; round-trip de todos los tipos.

- [ ] **[F3-18]** Implementar repositorio As-Run Log con cadena de hash inmutable y verificación
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/asrun_repo.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-10, F3-17, F2-13
  - **Detalle:** `impl AsRunRepository`: `append(kind, media_id, ...)` dentro de transacción `BEGIN IMMEDIATE` lee último `entry_hash`, calcula `entry_hash = blake3(prev_hash_bytes || payload_canónico)`, inserta; `query(filters, pagination)`; `verify_chain()` recorre toda la tabla y verifica enlaces; triggers de inmutabilidad ya existentes.
  - **Aceptación / Test:** Test de cadena válida; test de UPDATE/DELETE rechazados; test que altera físicamente una fila vía `DROP TRIGGER` simulado y `verify_chain` detecta el punto roto.

- [ ] **[F3-19]** Implementar almacenamiento de recetas DSP JSON y seed de presets integrados
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/dsp_presets_repo.rs`, `crates/radio-db/src/seed/presets.json`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-08
  - **Detalle:** CRUD de `dsp_presets` con versionado; validación `json_valid` y validación estructural mínima (objeto con `stages` array); seed idempotente de al menos 5 presets (música, publicidad/cuñas, jingles, voz/hora, podcast/palabra) cuyas recetas concretas se definen en F4-20.
  - **Aceptación / Test:** Test: seed no duplica; JSON inválido rechazado por constraint; lectura devuelve versión vigente.

- [ ] **[F3-20]** Implementar persistencia de estado de recuperación (`RecoveryRepository`)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/src/recovery_repo.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-10, F2-13
  - **Detalle:** `save(state)` con upsert fila única (id=1), `load() -> Option<RecoveryState>`, `mark_clean_shutdown()`; escritura con `synchronous=FULL` o transacción dedicada para sobrevivir corte de energía (el llamador decidirá frecuencia).
  - **Aceptación / Test:** Test round-trip y test de `clean_shutdown` false/true.

- [ ] **[F3-21]** Pruebas de concurrencia WAL (lectores concurrentes + escritor único)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/tests/concurrency.rs`
  - **Comando CLI (si aplica):** `N/A`
  - **Depende de:** F3-17
  - **Detalle:** Varios hilos lectores consultan medios mientras un hilo escritor inserta/actualiza; validar `busy_timeout` y ausencia de `SQLITE_BUSY` no manejado.
  - **Aceptación / Test:** Test stress (≈ 5 s) sin errores ni corrupción; `integrity_check` ok al final.

- [ ] **[F3-22]** Benchmarks de rendimiento de DB con `criterion`
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/benches/chunks.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db --dev criterion`
  - **Depende de:** F3-17
  - **Detalle:** Medir inserción/lectura de 1.000 chunks de 64 KiB en vault cifrado SSD/Hdd y búsqueda de medios; documentar resultados base en `docs/perf-db.md`.
  - **Aceptación / Test:** `cargo bench -p radio-db` ejecuta localmente; no requerido en CI gate (documentado).

- [ ] **[F3-23]** Suite de pruebas de integración de `radio-db` (cifrado, migraciones, integridad, As-Run)
  - **Ámbito / Skill:** `Rust`
  - **Paquete / Archivos:** `crates/radio-db/tests/*.rs`
  - **Comando CLI (si aplica):** `cargo add -p radio-db --dev tempfile`
  - **Depende de:** F3-14, F3-15, F3-16, F3-18, F3-19, F3-20, F3-21
  - **Detalle:** Organizar tests existentes por área y cubrir el flujo completo: crear DB nueva cifrada → migrar → seed → ingestar chunks → verificar integridad → corromper → recuperar estado `NeedsReimport` → registrar As-Run → cerrar/reabrir.
  - **Aceptación / Test:** `cargo nextest run -p radio-db` verde en CI; sin tests ignorados salvo keyring nativo.
