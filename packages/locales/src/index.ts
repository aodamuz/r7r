export const LOCALE_FILE_PATTERN = /^[a-z]{2,3}(?:[-_][a-z0-9]{2,8})*\.json$/i;

export const CONFIG_JSON_FILES = new Set(['package.json', 'tsconfig.json']);

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PLACEHOLDER_PATTERN = /(^|[^A-Za-z0-9_]):([A-Za-z][A-Za-z0-9_]*)/g;

export interface LocaleValidationResult {
  readonly valid: boolean;
  readonly errors: readonly string[];
  readonly keyCount: number;
}

export function isLocalePackFilename(fileName: string): boolean {
  if (CONFIG_JSON_FILES.has(fileName.toLowerCase())) {
    return false;
  }
  return LOCALE_FILE_PATTERN.test(fileName);
}

export function extractPlaceholders(text: string): string[] {
  const found = new Set<string>();
  PLACEHOLDER_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PLACEHOLDER_PATTERN.exec(text)) !== null) {
    const token = match[2];
    /* v8 ignore next -- @preserve capture group 2 is mandatory and non-empty in PLACEHOLDER_PATTERN */
    if (token) {
      found.add(token.toLowerCase());
    }
  }
  return Array.from(found).sort();
}

export function validateLocalePack(data: unknown): LocaleValidationResult {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return {
      valid: false,
      errors: ['Locale pack must be a plain JSON object mapping English keys to translated strings.'],
      keyCount: 0,
    };
  }

  const errors: string[] = [];
  const entries = Object.entries(data as Record<string, unknown>);

  for (const [key, value] of entries) {
    if (UNSAFE_KEYS.has(key)) {
      errors.push(`Forbidden prototype key: "${key}".`);
      continue;
    }

    if (key.trim().length === 0) {
      errors.push('Locale pack contains an empty or whitespace-only key.');
      continue;
    }

    if (typeof value !== 'string') {
      errors.push(`Value for key "${key}" must be a string.`);
      continue;
    }

    if (value.trim().length === 0) {
      errors.push(`Translation for key "${key}" must not be empty.`);
      continue;
    }

    const expectedPlaceholders = extractPlaceholders(key);
    const actualPlaceholders = extractPlaceholders(value);
    const expectedSet = new Set(expectedPlaceholders);
    const actualSet = new Set(actualPlaceholders);

    for (const token of expectedPlaceholders) {
      if (!actualSet.has(token)) {
        errors.push(`Translation for "${key}" is missing placeholder ":${token}".`);
      }
    }

    for (const token of actualPlaceholders) {
      if (!expectedSet.has(token)) {
        errors.push(`Translation for "${key}" has unexpected placeholder ":${token}".`);
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    keyCount: entries.length,
  };
}
