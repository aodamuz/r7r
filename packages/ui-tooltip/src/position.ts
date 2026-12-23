export type TooltipPlacement = 'top' | 'bottom';
export type TooltipAlign = 'start' | 'center' | 'end';

export interface TooltipAnchorRect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface TooltipSize {
  readonly width: number;
  readonly height: number;
}

export interface TooltipViewport {
  readonly width: number;
  readonly height: number;
}

export interface TooltipPositionOptions {
  readonly preferredPlacement?: TooltipPlacement;
  readonly align?: TooltipAlign;
  readonly gap?: number;
  readonly margin?: number;
}

export interface TooltipPositionResult {
  readonly x: number;
  readonly y: number;
  readonly placement: TooltipPlacement;
}

/**
 * Computes viewport-safe fixed coordinates for the single global tooltip,
 * flipping vertically when the preferred side lacks room and clamping inside margins.
 */
export function computeTooltipPosition(
  anchor: TooltipAnchorRect,
  tip: TooltipSize,
  viewport: TooltipViewport,
  options: TooltipPositionOptions = {},
): TooltipPositionResult {
  const preferred = options.preferredPlacement ?? 'top';
  const align = options.align ?? 'center';
  const gap = options.gap ?? 6;
  const margin = options.margin ?? 8;

  const anchorBottom = anchor.top + anchor.height;
  const spaceAbove = anchor.top - gap - margin;
  const spaceBelow = viewport.height - anchorBottom - gap - margin;

  let placement: TooltipPlacement = preferred;
  if (preferred === 'top' && spaceAbove < tip.height && spaceBelow >= tip.height) {
    placement = 'bottom';
  } else if (preferred === 'bottom' && spaceBelow < tip.height && spaceAbove >= tip.height) {
    placement = 'top';
  }

  let rawX = anchor.left + anchor.width / 2 - tip.width / 2;
  if (align === 'start') {
    rawX = anchor.left;
  } else if (align === 'end') {
    rawX = anchor.left + anchor.width - tip.width;
  }

  const maxX = Math.max(margin, viewport.width - tip.width - margin);
  const x = Math.round(Math.max(margin, Math.min(rawX, maxX)));

  const rawY = placement === 'top' ? anchor.top - tip.height - gap : anchorBottom + gap;
  const maxY = Math.max(margin, viewport.height - tip.height - margin);
  const y = Math.round(Math.max(margin, Math.min(rawY, maxY)));

  return { x, y, placement };
}
