import type { IconName } from './IconSprite';

export interface IconProps {
  name: IconName;
  className?: string;
}

export function Icon({ name, className = 'h-3.5 w-3.5' }: IconProps) {
  return (
    <svg class={`shrink-0 ${className}`} aria-hidden="true">
      <use href={`#icon-${name}`} />
    </svg>
  );
}
