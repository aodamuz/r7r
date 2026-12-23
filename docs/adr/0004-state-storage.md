# ADR 0004 — Almacenamiento de estado y layout de datos

- **Estado:** Aceptado
- **Fecha:** 2026-12-22
- **Ámbito:** `radio-db`, `src-tauri`, `radio-ingest`

## Contexto

La emisora necesita persistir metadatos, audio fragmentado en chunks verificables y
registros operativos (As-Run Log) en local, de forma íntegra y cifrada, sin servicios
externos, y recuperable tras cierres inesperados.

## Decisión

Todo el estado persistente vive bajo el directorio de datos de la aplicación con este
layout:

```
<app-data>/
  metadata.db        # SQLCipher: media, marcadores, waveforms, recetas DSP,
                     # parrilla, ads, huella, estado, As-Run Log
  vault_0001.db …    # SQLCipher: chunks(hash BLAKE3, chunk_index) alineados a
  vault_NNNN.db      # PRAGMA page_size · partición por tamaño máximo
  covers/            # carátulas y artwork
  logs/              # logs rotativos de la aplicación y del sidecar
```

- **Cifrado:** SQLCipher en todas las bases (`rusqlite` con
  `bundled-sqlcipher-vendored-openssl`, validado en F0-24 / ADR 0002). La clave se
  guarda fuera de las bases (`*.keyfile`, ignorado por git).
- **Bóvedas:** el audio se trocea en chunks con hash BLAKE3 e `chunk_index`; la
  verificación BLAKE3 detecta corrupción y dispara purga + reimportación
  (`needs_reimport`).
- **Escritura atómica:** las transiciones de estado de media son
  `valid`/`retrying`/`failed`/`quarantined`/`needs_reimport`, siempre dentro de
  transacciones SQLite.
- **As-Run Log:** se registra en `metadata.db` como fuente de verdad operativa.

## Consecuencias

- `radio-db` es la única capa que abre estas bases; el resto de crates usa los traits de
  `radio-core` (`StorageRepository`).
- Las copias de seguridad y la recuperación se reducen a copiar el directorio de datos
  junto con el keyfile.
- `*.db` y `*.keyfile` quedan ignorados por git.
