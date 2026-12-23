import { describe, expect, it } from 'vitest';
import {
  BUTTON_SIZE_CLASS,
  CONTROL_VARIANT_CLASS,
  FIELD_BASE_CLASS,
  FIELD_SIZE_CLASS,
  ICON_BUTTON_SIZE_CLASS,
  ICON_GLYPH_SIZE_CLASS,
  PANEL_DIVIDER_CLASS,
  PANEL_HEADER_CLASS,
  PANEL_RADIUS_CLASS,
  PANEL_SECTION_HEADER_CLASS,
  PANEL_SURFACE_CLASS,
  PANEL_SURFACE_CUE_CLASS,
  PANEL_SURFACE_ELEVATED_CLASS,
} from '../src/tokens';

describe('@app/ui-primitives tokens', () => {
  it('defines matching uniform sizes for buttons, icon buttons, glyphs, and fields', () => {
    const sizes = ['xs', 'sm', 'md'] as const;
    for (const size of sizes) {
      expect(BUTTON_SIZE_CLASS[size]).toBeTruthy();
      expect(ICON_BUTTON_SIZE_CLASS[size]).toBeTruthy();
      expect(ICON_GLYPH_SIZE_CLASS[size]).toBeTruthy();
      expect(FIELD_SIZE_CLASS[size]).toBeTruthy();
    }
    expect(BUTTON_SIZE_CLASS.xs).toContain('h-6');
    expect(ICON_BUTTON_SIZE_CLASS.xs).toContain('h-6');
    expect(FIELD_SIZE_CLASS.xs).toContain('h-6');
    expect(BUTTON_SIZE_CLASS.sm).toContain('h-7');
    expect(ICON_BUTTON_SIZE_CLASS.sm).toContain('h-7');
    expect(FIELD_SIZE_CLASS.sm).toContain('h-7');
    expect(BUTTON_SIZE_CLASS.md).toContain('h-8');
    expect(ICON_BUTTON_SIZE_CLASS.md).toContain('h-8');
    expect(FIELD_SIZE_CLASS.md).toContain('h-8');
  });

  it('defines all semantic button variants with canonical Tailwind palette colors and shared field base class', () => {
    const variants = ['primary', 'secondary', 'ghost', 'amber', 'signal', 'danger', 'cue'] as const;
    for (const variant of variants) {
      expect(CONTROL_VARIANT_CLASS[variant]).toContain('border');
    }
    expect(CONTROL_VARIANT_CLASS.primary).toContain('bg-amber-500');
    expect(CONTROL_VARIANT_CLASS.primary).toContain('text-slate-950');
    expect(CONTROL_VARIANT_CLASS.primary).toContain('hover:bg-amber-400');
    expect(CONTROL_VARIANT_CLASS.secondary).toContain('border-slate-700');
    expect(CONTROL_VARIANT_CLASS.secondary).toContain('bg-slate-900');
    expect(CONTROL_VARIANT_CLASS.secondary).toContain('text-slate-200');
    expect(CONTROL_VARIANT_CLASS.secondary).toContain('hover:bg-slate-800');
    expect(CONTROL_VARIANT_CLASS.amber).toContain('border-amber-500/70');
    expect(CONTROL_VARIANT_CLASS.signal).toContain('border-lime-500/70');
    expect(CONTROL_VARIANT_CLASS.signal).toContain('text-lime-300');
    expect(CONTROL_VARIANT_CLASS.danger).toContain('border-red-500/80');
    expect(FIELD_BASE_CLASS).toContain('border');
    expect(FIELD_BASE_CLASS).toContain('border-slate-700');
    expect(FIELD_BASE_CLASS).toContain('bg-slate-950');
    expect(FIELD_BASE_CLASS).toContain('placeholder-slate-500');
    expect(FIELD_BASE_CLASS).toContain('focus-visible:border-amber-500');
    expect(FIELD_BASE_CLASS).toContain('focus-visible:outline-none');
  });

  it('enforces one uniform border-radius and player-derived surface style across all panel tokens', () => {
    expect(PANEL_RADIUS_CLASS).toBe('rounded-lg');
    for (const surface of [PANEL_SURFACE_CLASS, PANEL_SURFACE_CUE_CLASS, PANEL_SURFACE_ELEVATED_CLASS]) {
      expect(surface).toContain(PANEL_RADIUS_CLASS);
      expect(surface).toContain('border-slate-700');
      expect(surface).toContain('from-slate-800');
      expect(surface).toContain('via-slate-900');
      expect(surface).toContain('to-slate-950');
      expect(surface).toContain('bg-linear-to-br');
      expect(surface).not.toContain('rounded-xl');
      expect(surface).not.toContain('rounded-sm');
      expect(surface).not.toContain('rounded-md');
    }
    expect(PANEL_HEADER_CLASS).toContain('border-slate-700');
    expect(PANEL_HEADER_CLASS).toContain('bg-slate-900');
    expect(PANEL_SECTION_HEADER_CLASS).toContain('border-slate-700');
    expect(PANEL_SECTION_HEADER_CLASS).toContain('text-slate-400');
    expect(PANEL_DIVIDER_CLASS).toContain('divide-slate-800');
  });
});

