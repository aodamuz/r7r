# `@app/localization`

Framework-agnostic internationalization helper (`__()`) with automatic discovery of BCP-47 JSON language packs from `@app/locales` (`packages/locales/*.json`).

## Exports

- `__` (named & default) — Translates a source key with `:key`, `:Key`, and `:KEY` placeholder interpolation, falling back to the original English key if missing.
- `DEFAULT_LOCALE` — `'en'`.
- `getLocale()` / `setLocale(locale)` / `loadLocale(locale)` — Read or switch active locale (synchronously for cached dicts or asynchronously via discovered loaders).
- `subscribeLocale(listener)` — Subscribe to locale changes; returns an unsubscribe function.
- `getAvailableLocales()` / `getLocaleDisplayName(locale)` / `getLocaleOptions()` — Discover available packs and native names via `Intl.DisplayNames`.
- `resolveSupportedLocale(preferred)` / `detectSystemLocale()` — Match preferred or system locales with base-subtag fallback (e.g. `es-MX` → `es`).
- `registerTranslations(locale, translations)` / `registerLocaleLoader(locale, loader)` — Register dictionaries or lazy loaders at runtime.

## Usage

```ts
import { __, loadLocale } from '@app/localization';

await loadLocale('es');
console.log(__('Layer :layer', { layer: 2 })); // 'Capa 2'
```

## Scripts

```bash
npm run test --workspace=@app/localization
npm run typecheck --workspace=@app/localization
```
