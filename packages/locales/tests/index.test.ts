import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CONFIG_JSON_FILES,
  extractPlaceholders,
  isLocalePackFilename,
  validateLocalePack,
} from '../src/index';

const LOCALES_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function findDuplicateJsonKeys(raw: string): string[] {
  const duplicates: string[] = [];
  const seen = new Set<string>();
  let i = 0;

  const skipWs = (): void => {
    while (i < raw.length && /\s/.test(raw[i] ?? '')) i += 1;
  };

  const readString = (): string => {
    const start = i;
    i += 1; // opening quote
    while (i < raw.length) {
      const ch = raw[i];
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') {
        i += 1;
        return JSON.parse(raw.slice(start, i)) as string;
      }
      i += 1;
    }
    throw new SyntaxError('Unterminated JSON string');
  };

  const skipValue = (): void => {
    skipWs();
    const ch = raw[i];
    if (ch === '"') {
      readString();
      return;
    }
    if (ch === '{' || ch === '[') {
      const open = ch;
      const close = ch === '{' ? '}' : ']';
      let depth = 1;
      i += 1;
      while (i < raw.length && depth > 0) {
        const cur = raw[i];
        if (cur === '"') {
          readString();
          continue;
        }
        if (cur === open) depth += 1;
        else if (cur === close) depth -= 1;
        i += 1;
      }
      return;
    }
    while (i < raw.length && raw[i] !== ',' && raw[i] !== '}' && raw[i] !== ']') {
      i += 1;
    }
  };

  skipWs();
  if (raw[i] !== '{') {
    return duplicates;
  }
  i += 1;

  while (i < raw.length) {
    skipWs();
    if (raw[i] === '}') break;
    if (raw[i] !== '"') break;
    const key = readString();
    skipWs();
    if (raw[i] !== ':') break;
    i += 1;
    if (seen.has(key)) {
      duplicates.push(key);
    }
    seen.add(key);
    skipValue();
    skipWs();
    if (raw[i] === ',') {
      i += 1;
      continue;
    }
    if (raw[i] === '}') break;
  }

  return duplicates;
}

function getLocaleJsonFiles(): string[] {
  return readdirSync(LOCALES_DIR)
    .filter((name) => name.endsWith('.json') && !CONFIG_JSON_FILES.has(name.toLowerCase()))
    .sort();
}

describe('@app/locales', () => {
  const localeFiles = getLocaleJsonFiles();

  it('contains at least one locale JSON pack', () => {
    expect(localeFiles.length).toBeGreaterThan(0);
  });

  it.each(localeFiles)('%s has a valid BCP-47 filename', (fileName) => {
    expect(isLocalePackFilename(fileName)).toBe(true);
  });

  it.each(localeFiles)('%s is valid JSON without duplicate keys or malformed entries', (fileName) => {
    const fullPath = resolve(LOCALES_DIR, fileName);
    const raw = readFileSync(fullPath, 'utf8');

    expect(findDuplicateJsonKeys(raw)).toEqual([]);

    const parsed: unknown = JSON.parse(raw);
    const result = validateLocalePack(parsed);

    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.keyCount).toBeGreaterThan(0);
  });

  it('validates placeholders, empty strings, non-strings, config exclusions, and unsafe keys', () => {
    expect(isLocalePackFilename('package.json')).toBe(false);
    expect(isLocalePackFilename('tsconfig.json')).toBe(false);
    expect(isLocalePackFilename('not-a-locale')).toBe(false);

    expect(extractPlaceholders('Batch :batch: :count item(s) :Name')).toEqual([
      'batch',
      'count',
      'name',
    ]);

    expect(validateLocalePack(['not', 'an', 'object']).valid).toBe(false);

    const invalid = validateLocalePack({
      '': 'empty key',
      'Empty value': '   ',
      'Non string': 42,
      'Hello :name': 'Hola sin marcador',
      'Plain text': 'Con :extra',
      constructor: 'bad',
    });

    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(6);

    const valid = validateLocalePack({
      'Hello :name': 'Hola :Name',
    });
    expect(valid.valid).toBe(true);
    expect(valid.errors).toEqual([]);
  });

  it('covers every static __() key used across src/ and packages/*/src/ in es.json', () => {
    const repoRoot = resolve(LOCALES_DIR, '..', '..');
    const esPack = JSON.parse(readFileSync(resolve(LOCALES_DIR, 'es.json'), 'utf8')) as Record<
      string,
      string
    >;
    const esKeys = new Set(Object.keys(esPack));

    const sourceFiles: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'tests') {
          continue;
        }
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.test.ts')) {
          sourceFiles.push(full);
        }
      }
    };
    walk(resolve(repoRoot, 'src'));
    walk(resolve(repoRoot, 'packages'));

    const callPattern = /__\(\s*(['"])((?:\\.|(?!\1).)*)\1/g;
    const missing: string[] = [];
    for (const file of sourceFiles) {
      const text = readFileSync(file, 'utf8');
      callPattern.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = callPattern.exec(text)) !== null) {
        const raw = match[2] ?? '';
        const key = raw.replace(/\\(['"])/g, '$1');
        if (!esKeys.has(key)) {
          missing.push(`${key} (${file})`);
        }
      }
    }

    expect(missing).toEqual([]);
  });
});
