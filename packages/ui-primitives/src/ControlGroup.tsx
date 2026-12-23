import type { ComponentChildren } from 'preact';

export type ControlGroupOrientation = 'horizontal' | 'vertical';

export interface ControlGroupProps {
  /** Accessible group label describing the clustered controls. */
  label?: string;
  orientation?: ControlGroupOrientation;
  /** Stretch group to fill available container width. */
  fullWidth?: boolean;
  className?: string;
  children: ComponentChildren;
}

const HORIZONTAL_JOIN_CLASS =
  'flex-row items-stretch *:rounded-none! *:first:rounded-l-md! *:last:rounded-r-md! *:only:rounded-md! -space-x-px';

const VERTICAL_JOIN_CLASS =
  'flex-col items-stretch *:rounded-none! *:first:rounded-t-md! *:last:rounded-b-md! *:only:rounded-md! -space-y-px';

/**
 * Joins adjacent buttons, inputs, selects, textareas, or similar controls into
 * a single visual unit with collapsed shared borders and outer-only corners.
 */
export function ControlGroup({
  label,
  orientation = 'horizontal',
  fullWidth = false,
  className = '',
  children,
}: ControlGroupProps) {
  const joinClass = orientation === 'vertical' ? VERTICAL_JOIN_CLASS : HORIZONTAL_JOIN_CLASS;

  return (
    <div
      role="group"
      {...(label ? { 'aria-label': label } : {})}
      class={`relative ${fullWidth ? 'flex w-full' : 'inline-flex'} min-w-0 ${joinClass} *:hover:z-10 *:focus-within:z-20 *:focus-visible:z-20 *:active:z-20 ${className}`}
    >
      {children}
    </div>
  );
}
