import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import {
  computeTooltipPosition,
  type TooltipAlign,
  type TooltipPlacement,
} from './position';

export interface TooltipProviderProps {
  readonly children: ComponentChildren;
}

interface ActiveTooltipState {
  readonly text: string;
  readonly target: HTMLElement;
  readonly placement: TooltipPlacement;
  readonly align: TooltipAlign;
}

const STASH_ATTR = 'data-stashed-title';

function findTitleHost(node: EventTarget | null): HTMLElement | null {
  if (!(node instanceof Element)) return null;
  return node.closest<HTMLElement>(`[title], [${STASH_ATTR}]`);
}

function readAndSuppressTitle(el: HTMLElement): string {
  const nativeTitle = el.getAttribute('title');
  if (nativeTitle !== null) {
    if (nativeTitle.length > 0) {
      el.setAttribute(STASH_ATTR, nativeTitle);
      el.removeAttribute('title');
      return nativeTitle;
    }
    el.removeAttribute('title');
    return '';
  }
  return el.getAttribute(STASH_ATTR) ?? '';
}

function restoreTitle(el: HTMLElement | null): void {
  if (!el) return;
  const stashed = el.getAttribute(STASH_ATTR);
  if (stashed !== null) {
    // Only restore if no new title was written externally in the meantime.
    if (!el.hasAttribute('title')) {
      el.setAttribute('title', stashed);
    }
    el.removeAttribute(STASH_ATTR);
  }
}

function parsePlacement(el: HTMLElement): TooltipPlacement {
  return el.getAttribute('data-tooltip-placement') === 'bottom' ? 'bottom' : 'top';
}

function parseAlign(el: HTMLElement): TooltipAlign {
  const val = el.getAttribute('data-tooltip-align');
  if (val === 'start' || val === 'end') return val;
  return 'center';
}

/**
 * Single-instance global tooltip host matching the studio player button tooltip style.
 * Reuses one MutationObserver, skips work while dragging, and positions via GPU translate3d
 * directly on the tooltip DOM node (single render per hover).
 */
export function TooltipProvider({ children }: TooltipProviderProps) {
  const [active, setActive] = useState<ActiveTooltipState | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef<HTMLElement | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);

  useEffect(() => {
    const clearActive = () => {
      observerRef.current?.disconnect();
      restoreTitle(targetRef.current);
      targetRef.current = null;
      setActive((prev) => (prev === null ? prev : null));
    };

    const ensureObserver = (): MutationObserver => {
      if (!observerRef.current) {
        observerRef.current = new MutationObserver(() => {
          const el = targetRef.current;
          if (!el) return;
          const freshTitle = el.getAttribute('title');
          if (freshTitle === null) return;
          const nextText = readAndSuppressTitle(el);
          if (nextText) {
            setActive({
              text: nextText,
              target: el,
              placement: parsePlacement(el),
              align: parseAlign(el),
            });
          } else {
            setActive(null);
          }
        });
      }
      return observerRef.current;
    };

    const showFor = (el: HTMLElement) => {
      if (targetRef.current && targetRef.current !== el) {
        observerRef.current?.disconnect();
        restoreTitle(targetRef.current);
      }
      targetRef.current = el;

      const text = readAndSuppressTitle(el);
      if (text) {
        setActive({
          text,
          target: el,
          placement: parsePlacement(el),
          align: parseAlign(el),
        });
      } else {
        setActive(null);
      }

      const mo = ensureObserver();
      mo.disconnect();
      mo.observe(el, { attributes: true, attributeFilter: ['title'] });
    };

    const handlePointerOver = (e: PointerEvent) => {
      // Skip tooltip lookup during active drag/press operations.
      if (e.buttons !== 0) return;
      const host = findTitleHost(e.target);
      if (!host) {
        if (targetRef.current) clearActive();
        return;
      }
      if (host === targetRef.current) return;
      showFor(host);
    };

    const handlePointerOut = (e: PointerEvent) => {
      const current = targetRef.current;
      if (!current) return;
      const related = e.relatedTarget;
      if (related instanceof Node && current.contains(related)) return;
      clearActive();
    };

    const handleFocusIn = (e: FocusEvent) => {
      const host = findTitleHost(e.target);
      if (!host) return;
      if (!host.matches(':focus-visible')) return;
      showFor(host);
    };

    const handleFocusOut = (e: FocusEvent) => {
      if (targetRef.current && e.target === targetRef.current) {
        clearActive();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && targetRef.current) {
        clearActive();
      }
    };

    document.addEventListener('pointerover', handlePointerOver, true);
    document.addEventListener('pointerout', handlePointerOut, true);
    document.addEventListener('focusin', handleFocusIn, true);
    document.addEventListener('focusout', handleFocusOut, true);
    window.addEventListener('pointerdown', clearActive, true);
    window.addEventListener('scroll', clearActive, { capture: true, passive: true });
    window.addEventListener('resize', clearActive, { passive: true });
    window.addEventListener('blur', clearActive);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerover', handlePointerOver, true);
      document.removeEventListener('pointerout', handlePointerOut, true);
      document.removeEventListener('focusin', handleFocusIn, true);
      document.removeEventListener('focusout', handleFocusOut, true);
      window.removeEventListener('pointerdown', clearActive, true);
      window.removeEventListener('scroll', clearActive, true);
      window.removeEventListener('resize', clearActive);
      window.removeEventListener('blur', clearActive);
      window.removeEventListener('keydown', handleKeyDown);
      observerRef.current?.disconnect();
      observerRef.current = null;
      restoreTitle(targetRef.current);
      targetRef.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!active || !tip) return;
    if (!active.target.isConnected) {
      setActive(null);
      return;
    }
    const anchor = active.target.getBoundingClientRect();
    const tipRect = tip.getBoundingClientRect();
    const result = computeTooltipPosition(
      { left: anchor.left, top: anchor.top, width: anchor.width, height: anchor.height },
      { width: tipRect.width, height: tipRect.height },
      { width: window.innerWidth, height: window.innerHeight },
      { preferredPlacement: active.placement, align: active.align, gap: 6, margin: 8 },
    );
    tip.style.transform = `translate3d(${result.x}px, ${result.y}px, 0)`;
    tip.style.opacity = '1';
  }, [active]);

  return (
    <>
      {children}
      {active && (
        <div
          ref={tipRef}
          role="tooltip"
          style={{ transform: 'translate3d(-9999px, -9999px, 0)', opacity: 0 }}
          class="fixed top-0 left-0 z-110 pointer-events-none px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-slate-50 text-2xs font-medium leading-snug max-w-50 shadow-lg transition-opacity duration-100"
        >
          {active.text}
        </div>
      )}
    </>
  );
}
