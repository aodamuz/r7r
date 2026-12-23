# `@app/locales`

Standalone BCP-47 JSON translation packs (such as `es.json`) plus validation helpers ensuring every locale file is well-formed and preserves `:placeholder` tokens.

## Exports

- `LOCALE_FILE_PATTERN` — Regex matching valid BCP-47 JSON pack filenames.
- `CONFIG_JSON_FILES` — Excluded config filenames (`package.json`, `tsconfig.json`).
- `isLocalePackFilename(fileName)` — Checks whether a filename is a valid locale pack.
- `extractPlaceholders(text)` — Extracts normalized `:placeholder` token names.
- `validateLocalePack(data)` — Validates object shape, non-empty strings, forbidden prototype keys, and matching placeholders.
- `LocaleValidationResult` — Validation result interface.

## Adding a Language

Drop a `<bcp47>.json` file (for example, `pt-BR.json` or `fr.json`) into `packages/locales/` using the English source strings as keys (see `es.json` for reference). `@app/localization` discovers it automatically.

## Scripts

```bash
npm run test --workspace=@app/locales
npm run typecheck --workspace=@app/locales
```
