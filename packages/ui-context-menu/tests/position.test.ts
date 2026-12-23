import { describe, expect, it } from 'vitest';
import { clampMenuPosition, getNextFocusableIndex } from '../src/position';

describe('@app/ui-context-menu position helpers', () => {
  const viewport = { width: 1000, height: 600 };
  const menuSize = { width: 200, height: 240 };

  it('keeps coordinates untouched when the menu fits inside the viewport', () => {
    expect(clampMenuPosition({ x: 120, y: 80 }, menuSize, viewport)).toEqual({
      x: 120,
      y: 80,
    });
  });

  it('flips or clamps coordinates when near the right or bottom viewport edge', () => {
    expect(clampMenuPosition({ x: 960, y: 550 }, menuSize, viewport)).toEqual({
      x: 792,
      y: 352,
    });
  });

  it('clamps to minimum margin when anchor is negative or menu exceeds viewport', () => {
    expect(clampMenuPosition({ x: -20, y: -15 }, menuSize, viewport)).toEqual({
      x: 8,
      y: 8,
    });
    expect(clampMenuPosition({ x: 50, y: 50 }, { width: 1200, height: 800 }, viewport)).toEqual({
      x: 8,
      y: 8,
    });
  });

  it('cycles enabled menu item indices forward and backward skipping disabled items', () => {
    const enabled = [true, false, true, true, false];
    expect(getNextFocusableIndex(enabled, -1, 1)).toBe(0);
    expect(getNextFocusableIndex(enabled, 0, 1)).toBe(2);
    expect(getNextFocusableIndex(enabled, 3, 1)).toBe(0);
    expect(getNextFocusableIndex(enabled, 0, -1)).toBe(3);
    expect(getNextFocusableIndex(enabled, -1, -1)).toBe(3);
    expect(getNextFocusableIndex([false, false], 0, 1)).toBe(-1);
    expect(getNextFocusableIndex([], 0, 1)).toBe(-1);
  });
});
