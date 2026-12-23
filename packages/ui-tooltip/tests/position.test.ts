import { describe, expect, it } from 'vitest';
import { computeTooltipPosition } from '../src/position';

describe('@app/ui-tooltip computeTooltipPosition', () => {
  const viewport = { width: 1280, height: 720 };
  const tipSize = { width: 120, height: 24 };

  it('centers the tooltip above the anchor when space permits', () => {
    const pos = computeTooltipPosition(
      { left: 500, top: 300, width: 40, height: 28 },
      tipSize,
      viewport,
      { preferredPlacement: 'top', align: 'center', gap: 6, margin: 8 },
    );
    expect(pos).toEqual({ x: 460, y: 270, placement: 'top' });
  });

  it('flips below the anchor when there is not enough room above', () => {
    const pos = computeTooltipPosition(
      { left: 500, top: 8, width: 40, height: 28 },
      tipSize,
      viewport,
      { preferredPlacement: 'top', align: 'center', gap: 6, margin: 8 },
    );
    expect(pos).toEqual({ x: 460, y: 42, placement: 'bottom' });
  });

  it('flips above the anchor when preferred bottom overflows the viewport bottom', () => {
    const pos = computeTooltipPosition(
      { left: 500, top: 690, width: 40, height: 24 },
      tipSize,
      viewport,
      { preferredPlacement: 'bottom', align: 'center', gap: 6, margin: 8 },
    );
    expect(pos).toEqual({ x: 460, y: 660, placement: 'top' });
  });

  it('supports start/end horizontal alignment and clamps within viewport margins', () => {
    expect(
      computeTooltipPosition(
        { left: 4, top: 200, width: 32, height: 24 },
        tipSize,
        viewport,
        { preferredPlacement: 'top', align: 'start', gap: 6, margin: 8 },
      ).x,
    ).toBe(8);

    expect(
      computeTooltipPosition(
        { left: 1240, top: 200, width: 32, height: 24 },
        tipSize,
        viewport,
        { preferredPlacement: 'top', align: 'end', gap: 6, margin: 8 },
      ).x,
    ).toBe(1152);

    // Defaults work with zero options
    const def = computeTooltipPosition(
      { left: 500, top: 300, width: 40, height: 28 },
      tipSize,
      viewport,
    );
    expect(def.placement).toBe('top');
  });

  it('clamps vertically when neither side fits comfortably inside a tiny viewport', () => {
    const tiny = computeTooltipPosition(
      { left: 10, top: 20, width: 20, height: 20 },
      { width: 80, height: 30 },
      { width: 100, height: 48 },
      { preferredPlacement: 'top', align: 'center', gap: 6, margin: 8 },
    );
    expect(tiny.y).toBe(8);
  });
});
