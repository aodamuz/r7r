export type ControlSize = 'xs' | 'sm' | 'md';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'amber'
  | 'signal'
  | 'danger'
  | 'cue';

export const CONTROL_VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-amber-500 text-slate-950 dark:text-slate-50 hover:bg-amber-400 shadow-accent',
  secondary:
    'border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:border-slate-600',
  ghost:
    'border border-transparent bg-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-800',
  amber:
    'border border-amber-500/70 bg-amber-500/15 text-amber-300 dark:text-amber-800 hover:bg-amber-500/25',
  signal:
    'border border-lime-500/70 bg-lime-500/15 text-lime-300 dark:text-lime-800 hover:bg-lime-500/25',
  danger:
    'border border-red-500/80 bg-red-500/15 text-red-300 dark:text-red-700 hover:bg-red-500/25',
  cue:
    'border border-sky-400/70 bg-sky-400/15 text-sky-200 dark:text-sky-800 hover:bg-sky-400/25',
};

export const BUTTON_SIZE_CLASS: Record<ControlSize, string> = {
  xs: 'h-6 px-2 text-2xs gap-1 rounded-sm',
  sm: 'h-7 px-2.5 text-xs gap-1.5 rounded-md',
  md: 'h-8 px-3.5 text-xs gap-1.5 rounded-md',
};

export const ICON_BUTTON_SIZE_CLASS: Record<ControlSize, string> = {
  xs: 'h-6 w-6 rounded-sm',
  sm: 'h-7 w-7 rounded-md',
  md: 'h-8 w-8 rounded-md',
};

export const ICON_GLYPH_SIZE_CLASS: Record<ControlSize, string> = {
  xs: 'h-3 w-3',
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
};

export const FIELD_SIZE_CLASS: Record<ControlSize, string> = {
  xs: 'h-6 px-2 text-2xs rounded-sm',
  sm: 'h-7 px-2.5 text-xs rounded-md',
  md: 'h-8 px-3 text-xs rounded-md',
};

export const FIELD_BASE_CLASS =
  'border border-slate-700 bg-slate-950 text-slate-100 placeholder-slate-500 focus-visible:outline-none focus-visible:border-amber-500 focus-visible:ring-1 focus-visible:ring-amber-500/40 transition-colors';

/**
 * Single uniform outer border-radius for every workspace block, panel, card,
 * table container, modal/popover, and elevated surface across the application.
 */
export const PANEL_RADIUS_CLASS = 'rounded-lg';

/**
 * Canonical studio block/panel surface matching the On-Air player style.
 */
export const PANEL_SURFACE_CLASS =
  'bg-linear-to-br from-slate-800 via-slate-900 to-slate-950 border border-slate-700 hover:border-slate-600 rounded-lg shadow-panel';

/**
 * Subtle cue-accented variant sharing the exact same radius, gradient, border
 * weight, and elevation as PANEL_SURFACE_CLASS.
 */
export const PANEL_SURFACE_CUE_CLASS =
  'bg-linear-to-br from-slate-800 via-slate-900 to-slate-950 border border-slate-700 hover:border-sky-400/50 rounded-lg shadow-panel';

/**
 * Elevated floating popover / toast surface aligned to the same radius and palette.
 */
export const PANEL_SURFACE_ELEVATED_CLASS =
  'bg-linear-to-br from-slate-800 via-slate-900 to-slate-950 border border-slate-700 rounded-lg shadow-panel-elevated';

/** Harmonized block header bar matching the player surface tone. */
export const PANEL_HEADER_CLASS =
  'border-b border-slate-700/70 bg-slate-900/90';

/** Harmonized inner table/section header bar matching the player surface tone. */
export const PANEL_SECTION_HEADER_CLASS =
  'border-b border-slate-700/70 bg-slate-900/90 text-slate-400';

/** Harmonized horizontal row divider matching the player palette. */
export const PANEL_DIVIDER_CLASS = 'divide-y divide-slate-800';

