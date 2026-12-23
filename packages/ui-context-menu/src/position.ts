export interface ContextMenuPosition {
  readonly x: number;
  readonly y: number;
}

export interface ContextMenuSize {
  readonly width: number;
  readonly height: number;
}

export function clampMenuPosition(
  anchor: ContextMenuPosition,
  menuSize: ContextMenuSize,
  viewport: ContextMenuSize,
  margin = 8,
): ContextMenuPosition {
  const maxX = Math.max(margin, viewport.width - menuSize.width - margin);
  const maxY = Math.max(margin, viewport.height - menuSize.height - margin);
  const x = Math.min(Math.max(margin, Math.round(anchor.x)), maxX);
  const y = Math.min(Math.max(margin, Math.round(anchor.y)), maxY);
  return { x, y };
}

export function getNextFocusableIndex(
  enabledFlags: readonly boolean[],
  currentIndex: number,
  step: 1 | -1,
): number {
  const count = enabledFlags.length;
  if (count === 0) return -1;

  for (let offset = 1; offset <= count; offset += 1) {
    const start = currentIndex < 0 ? (step === 1 ? -1 : 0) : currentIndex;
    const candidate = (start + step * offset + count * 2) % count;
    if (enabledFlags[candidate]) {
      return candidate;
    }
  }
  return -1;
}
