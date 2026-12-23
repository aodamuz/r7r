import { createContext, type ComponentChildren } from 'preact';
import { useContext } from 'preact/hooks';

const LocaleContext = createContext<string>('en');

export interface LocaleProviderProps {
  readonly locale: string;
  readonly children: ComponentChildren;
}

/**
 * Broadcasts the active locale across memoized subtrees via context so components
 * using `__(...)` always re-render together when the language changes.
 */
export function LocaleProvider({ locale, children }: LocaleProviderProps) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** Subscribes the calling component to active locale changes across `memo()` boundaries. */
export function useActiveLocale(): string {
  return useContext(LocaleContext);
}
