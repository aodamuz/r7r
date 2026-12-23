declare global {
  interface ImportMeta {
    glob<T = unknown>(
      pattern: string | readonly string[],
      options?: {
        readonly import?: string;
      },
    ): Record<string, () => Promise<T>>;
  }
}

export type TranslationValue = string | number | boolean | null | undefined;
export type TranslationReplacements = Record<string, TranslationValue>;
export type TranslationDictionary = Record<string, string>;

export interface LocaleOption {
  readonly code: string;
  readonly name: string;
}

export type LocaleLoader = () => Promise<TranslationDictionary>;

export const DEFAULT_LOCALE = 'en';

interface MinimalDocument {
  readonly documentElement?: { lang: string };
}

interface MinimalNavigator {
  readonly languages?: readonly string[];
  readonly language?: string;
}

interface MinimalConsole {
  readonly warn?: (...args: unknown[]) => void;
}

const LOCALE_FILE_PATTERN = /^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*\.json$/i;

const discoveredLoaders: Record<string, LocaleLoader> = discoverRootLocaleLoaders();

const dictionaryCache: Record<string, TranslationDictionary> = {
  [DEFAULT_LOCALE]: Object.create(null) as TranslationDictionary,
};

const listeners = new Set<(locale: string) => void>();
const displayNameCache = new Map<string, string>();
let cachedLocaleOptions: LocaleOption[] | null = null;

let activeLocale: string = DEFAULT_LOCALE;
/* v8 ignore next -- @preserve DEFAULT_LOCALE is initialized in dictionaryCache above */
let activeDictionary: TranslationDictionary =
  dictionaryCache[DEFAULT_LOCALE] ?? (Object.create(null) as TranslationDictionary);
let activeRequestId = 0;

// Discovers BCP-47 locale JSON packs stored in packages/locales/ (@app/locales)
// (e.g. packages/locales/es.json, ru.json, pt-BR.json) without matching config files
// such as package.json.
function discoverRootLocaleLoaders(): Record<string, LocaleLoader> {
  const loaders: Record<string, LocaleLoader> = {};
  try {
    const modules = import.meta.glob<TranslationDictionary>(
      [
        '../../locales/??.json',
        '../../locales/???.json',
        '../../locales/??-*.json',
        '../../locales/??_*.json',
        '../../locales/???-*.json',
        '../../locales/???_*.json',
      ],
      { import: 'default' },
    );
    for (const [filePath, loader] of Object.entries(modules)) {
      const code = extractLocaleFromPath(filePath);
      /* v8 ignore next -- @preserve glob patterns only match valid BCP-47 locale filenames */
      if (code) {
        loaders[code] = loader;
      }
    }
  } catch {
    // Outside Vite (e.g. direct Node/Bun execution), import.meta.glob is unavailable;
    // callers can register dictionaries or loaders at runtime instead.
  }
  return loaders;
}

function normalizeLocale(locale: string): string {
  return locale.trim().toLowerCase().replace(/_/g, '-');
}

function extractLocaleFromPath(filePath: string): string | null {
  /* v8 ignore next -- @preserve import.meta.glob always yields non-empty file paths */
  const fileName = filePath.split(/[\\/]/).pop() ?? '';
  /* v8 ignore next -- @preserve glob patterns strictly enforce LOCALE_FILE_PATTERN */
  if (!LOCALE_FILE_PATTERN.test(fileName)) return null;
  const code = normalizeLocale(fileName.replace(/\.json$/i, ''));
  /* v8 ignore next -- @preserve matched locale filename always yields a non-empty code */
  return code || null;
}

function parseTranslationDictionary(value: unknown): TranslationDictionary {
  const clean = Object.create(null) as TranslationDictionary;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return clean;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry === 'string') {
      clean[key] = entry;
    }
  }
  return clean;
}

function hasCachedDictionary(code: string): boolean {
  return Object.hasOwn(dictionaryCache, code);
}

function hasKnownLocale(code: string): boolean {
  return hasCachedDictionary(code) || Object.hasOwn(discoveredLoaders, code);
}

function findMatchingLocale(locale: string, exists: (code: string) => boolean): string | null {
  const normalized = normalizeLocale(locale);
  if (!normalized) return null;

  if (exists(normalized)) return normalized;

  const base = normalized.split('-')[0];
  if (base && exists(base)) return base;

  return null;
}

function notifyListeners(): void {
  for (const listener of listeners) {
    listener(activeLocale);
  }
}

function syncDocumentLang(locale: string): void {
  const doc = (globalThis as { document?: MinimalDocument }).document;
  if (doc?.documentElement) {
    doc.documentElement.lang = locale;
  }
}

function warn(...args: unknown[]): void {
  const hostConsole = (globalThis as { console?: MinimalConsole }).console;
  hostConsole?.warn?.(...args);
}

function applyLocale(locale: string, dictionary: TranslationDictionary): void {
  activeLocale = locale;
  activeDictionary = dictionary;
  syncDocumentLang(locale);
  notifyListeners();
}

function uppercaseFirst(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function replacePlaceholder(text: string, key: string, value: string): string {
  let result = text;
  const capKey = ':' + uppercaseFirst(key);
  if (result.includes(capKey)) {
    result = result.replace(capKey, uppercaseFirst(value));
  }
  const upperKey = ':' + key.toUpperCase();
  if (result.includes(upperKey)) {
    result = result.replace(upperKey, value.toUpperCase());
  }
  const lowerKey = ':' + key;
  if (result.includes(lowerKey)) {
    result = result.replace(lowerKey, value);
  }
  return result;
}

function interpolate(template: string, replace: TranslationReplacements): string {
  const hasPlaceholders = template.includes(':');
  let result = template;

  for (const [placeholderKey, value] of Object.entries(replace)) {
    if (value === null || value === undefined) {
      warn(
        `Translation '${result}' for key '${placeholderKey}' contains a null or undefined replacement.`,
      );
      continue;
    }
    if (!hasPlaceholders) continue;
    result = replacePlaceholder(result, placeholderKey, String(value));
  }

  return result;
}

/**
 * Returns the currently active locale code (e.g. "en" or "es").
 */
export function getLocale(): string {
  return activeLocale;
}

/**
 * Subscribes to active locale changes. Returns an unsubscribe function.
 */
export function subscribeLocale(listener: (locale: string) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Returns all available locale codes: built-in English first, followed by every
 * auto-discovered `packages/locales/*.json` language pack and any runtime-registered dictionaries.
 */
export function getAvailableLocales(): string[] {
  const codes = new Set<string>([
    ...Object.keys(discoveredLoaders),
    ...Object.keys(dictionaryCache),
  ]);
  codes.delete(DEFAULT_LOCALE);
  return [DEFAULT_LOCALE, ...Array.from(codes).sort((a, b) => a.localeCompare(b))];
}

/**
 * Formats a locale code into its native human-readable language name using
 * `Intl.DisplayNames` (e.g. "en" -> "English", "es" -> "Español").
 */
export function getLocaleDisplayName(locale: string): string {
  const normalized = normalizeLocale(locale);
  if (!normalized) return DEFAULT_LOCALE.toUpperCase();

  const cached = displayNameCache.get(normalized);
  if (cached !== undefined) return cached;

  let label = normalized.toUpperCase();
  try {
    const displayNames = new Intl.DisplayNames([normalized], { type: 'language' });
    const resolved = displayNames.of(normalized);
    if (resolved) {
      label = uppercaseFirst(resolved);
    }
  } catch {
    // Fallback to uppercase code if Intl.DisplayNames rejects a non-standard tag.
  }

  displayNameCache.set(normalized, label);
  return label;
}

/**
 * Returns available locales paired with their native display names for UI selectors.
 */
export function getLocaleOptions(): LocaleOption[] {
  if (cachedLocaleOptions !== null) {
    return cachedLocaleOptions;
  }
  cachedLocaleOptions = getAvailableLocales().map((code) => ({
    code,
    name: getLocaleDisplayName(code),
  }));
  return cachedLocaleOptions;
}

/**
 * Resolves the first preferred locale matching an available language pack
 * (exact match or base subtag such as "es-MX" -> "es"), defaulting to English.
 */
export function resolveSupportedLocale(preferred: readonly string[]): string {
  for (const candidate of preferred) {
    const matched = findMatchingLocale(candidate, hasKnownLocale);
    if (matched) return matched;
  }
  return DEFAULT_LOCALE;
}

/**
 * Resolves the option code a language selector should display for the given active locale,
 * matching exact code or base subtag (e.g. "es-MX" -> "es") and falling back to English
 * (or the first available option) so `<select>` never holds an unmatched value.
 */
export function resolveSelectedLocaleOption(
  locale: string | undefined,
  options: readonly LocaleOption[],
): string {
  const firstOption = options[0];
  if (!firstOption) return DEFAULT_LOCALE;

  const byNormalized = new Map<string, string>();
  for (const opt of options) {
    byNormalized.set(normalizeLocale(opt.code), opt.code);
  }

  if (locale) {
    const matched = findMatchingLocale(locale, (code) => byNormalized.has(code));
    if (matched) {
      /* v8 ignore next -- @preserve matched is guaranteed present in byNormalized */
      return byNormalized.get(matched) ?? firstOption.code;
    }
  }

  return byNormalized.get(DEFAULT_LOCALE) ?? firstOption.code;
}

/**
 * Detects the best matching available locale from the browser/OS language settings.
 */
export function detectSystemLocale(): string {
  const nav = (globalThis as { navigator?: MinimalNavigator }).navigator;
  if (!nav) return DEFAULT_LOCALE;

  const preferred: string[] = [];
  if (Array.isArray(nav.languages)) {
    preferred.push(...nav.languages);
  }
  if (typeof nav.language === 'string' && nav.language) {
    preferred.push(nav.language);
  }
  return resolveSupportedLocale(preferred);
}

/**
 * Registers a sanitized translation dictionary for a given locale at runtime.
 */
export function registerTranslations(locale: string, translations: TranslationDictionary): void {
  const normalized = normalizeLocale(locale);
  if (!normalized) return;
  const sanitized = parseTranslationDictionary(translations);
  dictionaryCache[normalized] = sanitized;
  cachedLocaleOptions = null;
  if (activeLocale === normalized) {
    activeDictionary = sanitized;
    notifyListeners();
  }
}

/**
 * Registers a lazy loader for a locale at runtime (useful for external packs or tests).
 */
export function registerLocaleLoader(locale: string, loader: LocaleLoader): void {
  const normalized = normalizeLocale(locale);
  if (!normalized) return;
  discoveredLoaders[normalized] = loader;
  cachedLocaleOptions = null;
}

/**
 * Synchronously switches to a locale using an already-loaded dictionary.
 * If the locale has no loaded dictionary, falls back to displaying the original
 * English keys verbatim.
 */
export function setLocale(locale: string): string {
  activeRequestId += 1;
  const normalized = normalizeLocale(locale);
  const resolved = findMatchingLocale(normalized, hasCachedDictionary) ?? (normalized || DEFAULT_LOCALE);
  applyLocale(resolved, dictionaryCache[resolved] ?? {});
  return activeLocale;
}

/**
 * Asynchronously loads (if discovered and not yet cached) and activates a locale.
 * Falls back safely to the original English keys if the locale or file is missing
 * or fails to load.
 */
export async function loadLocale(locale: string): Promise<string> {
  const requestId = ++activeRequestId;
  const normalized = normalizeLocale(locale);
  const target = findMatchingLocale(normalized, hasKnownLocale) ?? (normalized || DEFAULT_LOCALE);

  if (hasCachedDictionary(target)) {
    /* v8 ignore next -- @preserve guarded by hasCachedDictionary(target) */
    applyLocale(target, dictionaryCache[target] ?? {});
    return target;
  }

  const loader = discoveredLoaders[target];
  if (!loader) {
    applyLocale(target, {});
    return target;
  }

  try {
    const loaded = await loader();
    const dict = parseTranslationDictionary(loaded);
    dictionaryCache[target] = dict;
    if (requestId === activeRequestId) {
      applyLocale(target, dict);
    }
    return target;
  } catch (err) {
    warn(`Failed to load translation file for locale '${target}'.`, err);
    if (requestId === activeRequestId) {
      /* v8 ignore next -- @preserve DEFAULT_LOCALE is always initialized in dictionaryCache */
      applyLocale(DEFAULT_LOCALE, dictionaryCache[DEFAULT_LOCALE] ?? {});
    }
    return DEFAULT_LOCALE;
  }
}

/**
 * Translation helper.
 *
 * Looks up `key` in the active language JSON dictionary (auto-discovered
 * from `packages/locales/*.json`). If the active language or the specific `key` does not exist,
 * falls back to returning the original `key` string verbatim.
 *
 * Supports `:placeholder` interpolation with three casing variants (first
 * occurrence only, matching native `String.prototype.replace` semantics):
 *   - `:name` -> `value`
 *   - `:Name` -> `value` with its first letter uppercased
 *   - `:NAME` -> `value` uppercased
 */
export function __(key: string, replace?: TranslationReplacements): string {
  const found = activeDictionary[key];
  const translation = found ? found : key;
  return replace ? interpolate(translation, replace) : translation;
}

export default __;
