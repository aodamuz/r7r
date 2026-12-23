import { __ } from '@app/localization';
import { Icon, type IconName } from '@app/ui-icons';
import { PANEL_SURFACE_ELEVATED_CLASS } from '@app/ui-primitives';
import { createContext, type ComponentChildren } from 'preact';
import {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'preact/hooks';
import { clampMenuPosition, getNextFocusableIndex, type ContextMenuPosition } from './position';

export interface ContextMenuActionEntry {
  readonly type: 'action';
  readonly id: string;
  readonly label: string;
  readonly icon?: IconName;
  readonly shortcut?: string;
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly checked?: boolean;
  readonly onSelect: () => void;
}

export interface ContextMenuSeparatorEntry {
  readonly type: 'separator';
  readonly id: string;
}

export interface ContextMenuLabelEntry {
  readonly type: 'label';
  readonly id: string;
  readonly label: string;
}

export type ContextMenuEntry =
  | ContextMenuActionEntry
  | ContextMenuSeparatorEntry
  | ContextMenuLabelEntry;

interface OpenMenuState {
  readonly anchor: ContextMenuPosition;
  readonly entries: readonly ContextMenuEntry[];
  readonly label: string;
}

export interface ContextMenuController {
  readonly openContextMenu: (
    event: MouseEvent,
    entries: readonly ContextMenuEntry[],
    label?: string,
  ) => void;
  readonly closeContextMenu: () => void;
}

const NOOP_CONTROLLER: ContextMenuController = {
  openContextMenu: (event) => {
    event.preventDefault();
  },
  closeContextMenu: () => {},
};

const ContextMenuContext = createContext<ContextMenuController>(NOOP_CONTROLLER);

export function useContextMenu(): ContextMenuController {
  return useContext(ContextMenuContext);
}

export interface ContextMenuProviderProps {
  readonly children: ComponentChildren;
}

function isActionEntry(entry: ContextMenuEntry): entry is ContextMenuActionEntry {
  return entry.type === 'action';
}

export function ContextMenuProvider({ children }: ContextMenuProviderProps) {
  const [menu, setMenu] = useState<OpenMenuState | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const closeContextMenu = useCallback(() => {
    setMenu(null);
  }, []);

  const openContextMenu = useCallback(
    (event: MouseEvent, entries: readonly ContextMenuEntry[], label?: string) => {
      event.preventDefault();
      event.stopPropagation();
      if (entries.length === 0) return;

      const anchor = { x: event.clientX, y: event.clientY };
      setMenu({
        anchor,
        entries,
        label: label ?? __('Context menu'),
      });
    },
    [],
  );

  // Suppress the native browser context menu everywhere when no custom menu is displayed.
  useEffect(() => {
    const handleGlobalContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      closeContextMenu();
    };
    window.addEventListener('contextmenu', handleGlobalContextMenu);
    return () => {
      window.removeEventListener('contextmenu', handleGlobalContextMenu);
    };
  }, [closeContextMenu]);

  // Measure rendered menu size and clamp inside viewport via GPU transform (single render).
  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!menu || !el) return;
    const rect = el.getBoundingClientRect();
    const clamped = clampMenuPosition(
      menu.anchor,
      { width: rect.width, height: rect.height },
      { width: window.innerWidth, height: window.innerHeight },
      8,
    );
    el.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`;
  }, [menu]);

  // Dismiss on outside click, scroll, resize, blur, or handle keyboard navigation
  useEffect(() => {
    if (!menu) return;

    itemRefs.current = [];
    const actions = menu.entries.filter(isActionEntry);
    const enabledFlags = actions.map((entry) => !entry.disabled);

    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };

    const handleScrollOrResize = () => {
      closeContextMenu();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeContextMenu();
        return;
      }

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        const activeIdx = itemRefs.current.findIndex((el) => el === document.activeElement);
        const nextIdx = getNextFocusableIndex(enabledFlags, activeIdx, step);
        if (nextIdx >= 0) {
          itemRefs.current[nextIdx]?.focus();
        }
        return;
      }

      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        const nextIdx =
          e.key === 'Home'
            ? getNextFocusableIndex(enabledFlags, -1, 1)
            : getNextFocusableIndex(enabledFlags, -1, -1);
        if (nextIdx >= 0) {
          itemRefs.current[nextIdx]?.focus();
        }
      }
    };

    window.addEventListener('pointerdown', handlePointerDown, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    window.addEventListener('blur', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('blur', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [closeContextMenu, menu]);

  const controller = useMemo<ContextMenuController>(
    () => ({ openContextMenu, closeContextMenu }),
    [closeContextMenu, openContextMenu],
  );

  let actionCursor = 0;

  return (
    <ContextMenuContext.Provider value={controller}>
      {children}

      {menu && (
        <div
          ref={menuRef}
          role="menu"
          aria-label={menu.label}
          style={{ transform: `translate3d(${menu.anchor.x}px, ${menu.anchor.y}px, 0)` }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          class={`fixed top-0 left-0 z-100 min-w-51 max-w-70 p-1.5 flex flex-col gap-0.5 select-none ${PANEL_SURFACE_ELEVATED_CLASS}`}
        >
          {menu.entries.map((entry) => {
            if (entry.type === 'separator') {
              return (
                <div
                  key={entry.id}
                  role="separator"
                  class="my-1 h-px bg-slate-700/70"
                />
              );
            }

            if (entry.type === 'label') {
              return (
                <div
                  key={entry.id}
                  class="px-2 pt-1 pb-0.5 text-micro font-medium text-slate-500 truncate"
                >
                  {entry.label}
                </div>
              );
            }

            const refIdx = actionCursor;
            actionCursor += 1;

            return (
              <button
                key={entry.id}
                ref={(el) => {
                  itemRefs.current[refIdx] = el;
                }}
                type="button"
                role="menuitem"
                disabled={entry.disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  if (entry.disabled) return;
                  closeContextMenu();
                  entry.onSelect();
                }}
                class={`h-7 px-2 rounded-sm flex items-center justify-between gap-3 text-left text-xs transition-colors focus-visible:outline-none ${
                  entry.disabled
                    ? 'text-slate-600 cursor-not-allowed'
                    : entry.danger
                      ? 'text-red-300 dark:text-red-700 hover:bg-red-500/15 focus-visible:bg-red-500/15 cursor-pointer'
                      : 'hover:bg-slate-800 focus-visible:bg-slate-800 cursor-pointer'
                }`}
              >
                <span class="flex items-center gap-2 min-w-0">
                  <span class="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                    {entry.checked ? (
                      <Icon name="check" className="h-3.5 w-3.5 text-amber-500 dark:text-amber-700" />
                    ) : entry.icon ? (
                      <Icon
                        name={entry.icon}
                        className={`h-3.5 w-3.5 ${
                          entry.disabled
                            ? 'text-slate-500'
                            : entry.danger
                              ? 'text-red-300 dark:text-red-700'
                              : 'text-slate-400'
                        }`}
                      />
                    ) : null}
                  </span>
                  <span class="truncate">{entry.label}</span>
                </span>
                {entry.shortcut && (
                  <span class="font-mono text-micro text-slate-500 shrink-0">
                    {entry.shortcut}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </ContextMenuContext.Provider>
  );
}
