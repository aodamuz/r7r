import { Icon, type IconName } from '@app/ui-icons';
import {
  CONTROL_VARIANT_CLASS,
  ICON_BUTTON_SIZE_CLASS,
  ICON_GLYPH_SIZE_CLASS,
  type ButtonVariant,
  type ControlSize,
} from './tokens';

export type IconButtonVariant = ButtonVariant;
export type IconButtonSize = ControlSize;
export type TooltipAlign = 'start' | 'center' | 'end';
export type TooltipPlacement = 'top' | 'bottom';

export interface IconButtonProps {
  icon: IconName;
  label: string;
  onClick: () => void;
  tooltip?: string;
  tooltipAlign?: TooltipAlign;
  tooltipPlacement?: TooltipPlacement;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  pressed?: boolean;
  disabled?: boolean;
  iconClassName?: string;
  className?: string;
}

export function IconButton({
  icon,
  label,
  onClick,
  tooltip,
  tooltipAlign = 'center',
  tooltipPlacement = 'top',
  variant = 'secondary',
  size = 'sm',
  pressed,
  disabled = false,
  iconClassName,
  className = '',
}: IconButtonProps) {
  const titleText = typeof tooltip === 'string' && tooltip.length > 0 ? tooltip : label;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={titleText}
      data-tooltip-placement={tooltipPlacement}
      data-tooltip-align={tooltipAlign}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      class={`relative shrink-0 inline-flex items-center justify-center transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${ICON_BUTTON_SIZE_CLASS[size]} ${CONTROL_VARIANT_CLASS[variant]} ${className}`}
    >
      <Icon name={icon} className={iconClassName ?? ICON_GLYPH_SIZE_CLASS[size]} />
    </button>
  );
}
