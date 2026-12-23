import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  __,
  DEFAULT_LOCALE,
  detectSystemLocale,
  getAvailableLocales,
  getLocale,
  getLocaleDisplayName,
  getLocaleOptions,
  loadLocale,
  registerLocaleLoader,
  registerTranslations,
  resolveSelectedLocaleOption,
  resolveSupportedLocale,
  setLocale,
  subscribeLocale,
} from '../src/localization';

function getHostConsole(): { warn: (...args: unknown[]) => void } {
  return (globalThis as unknown as { console: { warn: (...args: unknown[]) => void } }).console;
}

afterEach(() => {
  setLocale(DEFAULT_LOCALE);
});

describe('@app/localization', () => {
  it('defaults to English and falls back to the original key with interpolation', () => {
    setLocale('en');
    expect(getLocale()).toBe('en');
    expect(__('Migrations')).toBe('Migrations');
    expect(__('Batch :batch: :count migration(s) applied.', { batch: 2, count: 3 })).toBe(
      'Batch 2: 3 migration(s) applied.',
    );
  });

  it('auto-discovers locale JSON files from packages/locales (es.json) and ignores config JSON files', async () => {
    const locales = getAvailableLocales();
    expect(locales[0]).toBe('en');
    expect(locales).toContain('es');

    for (const configName of [
      'package',
      'tsconfig',
      'tsconfig.node',
      'tsconfig.packages',
      'skills-lock',
    ]) {
      expect(locales).not.toContain(configName);
    }

    const resolved = await loadLocale('es');
    expect(resolved).toBe('es');
    expect(getLocale()).toBe('es');
    expect(__('Migrations')).toBe('Migraciones');
    expect(__('IPC Bridge')).toBe('Puente IPC');
    expect(__('Layer :layer', { layer: 2 })).toBe('Capa 2');
    expect(
      __(':ran applied · :pending pending · Active engine: :engine', {
        ran: 1,
        pending: 2,
        engine: 'SQLite',
      }),
    ).toBe('1 aplicadas · 2 pendientes · Motor activo: SQLite');
  });

  it('supports base-subtag fallback and idempotent switches for cached locales', async () => {
    const regional = await loadLocale('es-MX');
    expect(regional).toBe('es');
    expect(__('Migrations')).toBe('Migraciones');

    expect(await loadLocale('es')).toBe('es');
    expect(__('Migrations')).toBe('Migraciones');

    setLocale('en');
    expect(__('Migrations')).toBe('Migrations');

    setLocale('es-AR');
    expect(getLocale()).toBe('es');
    expect(__('Migrations')).toBe('Migraciones');
  });

  it('falls back to original English text when key or language does not exist', async () => {
    await loadLocale('es');
    expect(__('There are :amount records in the queue.', { amount: 44 })).toBe(
      'There are 44 records in the queue.',
    );

    await loadLocale('fr');
    expect(getLocale()).toBe('fr');
    expect(__('Migrations')).toBe('Migrations');
    expect(__('Unknown key')).toBe('Unknown key');
    expect(__('Engine :name', { name: 'SQLite' })).toBe('Engine SQLite');
  });

  it('falls back safely to English when a locale loader fails', async () => {
    const warnSpy = vi.spyOn(getHostConsole(), 'warn').mockImplementation(() => {});
    registerLocaleLoader('broken-loc', async () => {
      throw new Error('network failure');
    });

    const resolved = await loadLocale('broken-loc');
    expect(resolved).toBe('en');
    expect(getLocale()).toBe('en');
    expect(__('Migrations')).toBe('Migrations');
    expect(warnSpy).toHaveBeenCalledTimes(1);
    warnSpy.mockRestore();
  });

  it('sanitizes malformed dictionaries at the boundary and ignores prototype keys', async () => {
    registerLocaleLoader('malformed-loc', async () => {
      return {
        Valid: 'Valido',
        BadNumber: 123,
        BadObject: { nested: true },
      } as unknown as Record<string, string>;
    });

    await loadLocale('malformed-loc');
    expect(__('Valid')).toBe('Valido');
    expect(__('BadNumber')).toBe('BadNumber');
    expect(__('BadObject')).toBe('BadObject');
    expect(__('toString')).toBe('toString');
    expect(__('constructor')).toBe('constructor');

    registerLocaleLoader('array-loc', async () => ['not', 'a', 'dict'] as unknown as Record<string, string>);
    await loadLocale('array-loc');
    expect(__('Migrations')).toBe('Migrations');
  });

  it('ignores stale async loadLocale results when a newer locale switch wins', async () => {
    let resolveSlow!: (dict: Record<string, string>) => void;
    registerLocaleLoader(
      'slow-loc',
      () =>
        new Promise<Record<string, string>>((resolve) => {
          resolveSlow = resolve;
        }),
    );

    const slowPromise = loadLocale('slow-loc');
    setLocale('es');
    resolveSlow({ Migrations: 'SlowMigrations' });
    await slowPromise;

    expect(getLocale()).toBe('es');
    expect(__('Migrations')).toBe('Migraciones');
  });

  it('resolves supported locales, display names, options, and subscriptions', () => {
    const events: string[] = [];
    const unsubscribe = subscribeLocale((next) => events.push(next));

    expect(resolveSupportedLocale(['fr-FR', 'es-MX', 'en-US'])).toBe('es');
    expect(resolveSupportedLocale(['de-DE', 'ja-JP'])).toBe('en');
    vi.stubGlobal('navigator', undefined);
    expect(detectSystemLocale()).toBe(DEFAULT_LOCALE);
    vi.unstubAllGlobals();

    expect(getLocaleDisplayName('en')).toBe('English');
    expect(getLocaleDisplayName('es')).toBe('Español');
    expect(getLocaleDisplayName('')).toBe('EN');

    const options = getLocaleOptions();
    expect(options[0]?.code).toBe('en');
    expect(options.some((opt) => opt.code === 'es' && opt.name === 'Español')).toBe(true);

    setLocale('es');
    setLocale('en');
    expect(events).toEqual(['es', 'en']);

    unsubscribe();
    setLocale('es');
    expect(events).toEqual(['es', 'en']);
  });

  it('supports :key, :Key, and :KEY casing and skips null/undefined replacements', () => {
    const warnSpy = vi.spyOn(getHostConsole(), 'warn').mockImplementation(() => {});
    registerTranslations('test-loc', {
      'Hello :name, :Name, :NAME!': 'Hi :name, :Name, :NAME!',
      'Count is :count': 'Total: :count',
    });
    setLocale('test-loc');

    expect(__('Hello :name, :Name, :NAME!', { name: 'core' })).toBe(
      'Hi core, Core, CORE!',
    );
    expect(__('Count is :count', { count: null })).toBe('Total: :count');
    expect(__('Count is :count', { count: undefined })).toBe('Total: :count');
    expect(__('Migrations', { name: 'unused' })).toBe('Migrations');
    expect(warnSpy).toHaveBeenCalledTimes(2);
    warnSpy.mockRestore();
  });

  it('ignores empty locale names when registering dictionaries or loaders', () => {
    const before = getAvailableLocales();
    registerTranslations('   ', { A: 'B' });
    registerLocaleLoader('', async () => ({ A: 'B' }));
    expect(getAvailableLocales()).toEqual(before);
  });

  it('updates active dictionary immediately when registerTranslations targets active locale', () => {
    setLocale('live-loc');
    expect(__('Greeting')).toBe('Greeting');

    const listener = vi.fn();
    const unsubscribe = subscribeLocale(listener);
    registerTranslations('live-loc', { Greeting: 'Live greeting' });

    expect(__('Greeting')).toBe('Live greeting');
    expect(listener).toHaveBeenCalledWith('live-loc');
    unsubscribe();
  });

  it('syncs document.documentElement.lang, handles navigator variants, empty locales, and stale async branches', async () => {
    const doc = { documentElement: { lang: 'en' } };
    vi.stubGlobal('document', doc);

    setLocale('');
    expect(getLocale()).toBe('en');
    expect(doc.documentElement.lang).toBe('en');

    expect(await loadLocale('')).toBe('en');
    expect(resolveSupportedLocale(['', 'es'])).toBe('es');

    vi.stubGlobal('navigator', undefined);
    expect(detectSystemLocale()).toBe('en');

    vi.stubGlobal('navigator', { languages: ['es-MX'], language: 'en-US' });
    expect(detectSystemLocale()).toBe('es');

    vi.stubGlobal('navigator', { languages: undefined, language: 'es' });
    expect(detectSystemLocale()).toBe('es');

    vi.stubGlobal('navigator', { languages: [], language: '' });
    expect(detectSystemLocale()).toBe('en');

    // Trigger stale branches for cached, missing, and rejected loadLocale calls
    const warnSpy = vi.spyOn(getHostConsole(), 'warn').mockImplementation(() => {});
    let rejectSlow!: (err: Error) => void;
    registerLocaleLoader('stale-fail', () => new Promise<Record<string, string>>((_, rej) => {
      rejectSlow = rej;
    }));
    const staleFailPromise = loadLocale('stale-fail');
    setLocale('es');
    rejectSlow(new Error('late failure'));
    expect(await staleFailPromise).toBe('en');
    expect(getLocale()).toBe('es');

    // Ensure non-default locale sorting triggers both a===DEFAULT and b===DEFAULT branches
    registerTranslations('aa-sort', { Hello: 'Hola' });
    registerTranslations('ab-sort', { Hello: 'Hola' });
    registerTranslations('zz-sort', { Hello: 'Hola' });
    const sorted = getAvailableLocales();
    expect(sorted[0]).toBe('en');
    expect(sorted).toContain('zz-sort');

    // Cached loadLocale with empty fallback check
    expect(await loadLocale('zz-sort')).toBe('zz-sort');
    expect(doc.documentElement.lang).toBe('zz-sort');

    warnSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('resolves the language selector option value for exact, regional, unsupported, and empty locales', () => {
    const options = [
      { code: 'en', name: 'English' },
      { code: 'es', name: 'Español' },
    ];
    expect(resolveSelectedLocaleOption('es', options)).toBe('es');
    expect(resolveSelectedLocaleOption('ES', options)).toBe('es');
    expect(resolveSelectedLocaleOption('es_MX', options)).toBe('es');
    expect(resolveSelectedLocaleOption('es-AR', options)).toBe('es');
    expect(resolveSelectedLocaleOption('fr', options)).toBe('en');
    expect(resolveSelectedLocaleOption('', options)).toBe('en');
    expect(resolveSelectedLocaleOption(undefined, options)).toBe('en');
    expect(resolveSelectedLocaleOption('fr', [{ code: 'de', name: 'Deutsch' }])).toBe('de');
    expect(resolveSelectedLocaleOption('es', [])).toBe('en');
  });
});
