import { Icon, type IconName } from '@app/ui-icons';
import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';
import {
  BUTTON_SIZE_CLASS,
  CONTROL_VARIANT_CLASS,
  ICON_GLYPH_SIZE_CLASS,
  type ButtonVariant,
  type ControlSize,
} from './tokens';

export interface ButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size' | 'icon'> {
  variant?: ButtonVariant;
  size?: ControlSize;
  icon?: IconName;
  iconRight?: IconName;
  iconClassName?: string;
  pressed?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  className?: string;
  children?: ComponentChildren;
}

export function Button({
  variant = 'secondary',
  size = 'sm',
  icon,
  iconRight,
  iconClassName,
  pressed,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const glyph = iconClassName ?? ICON_GLYPH_SIZE_CLASS[size];

  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      {...(pressed !== undefined ? { 'aria-pressed': pressed } : {})}
      class={`relative inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 transition-colors disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer ${BUTTON_SIZE_CLASS[size]} ${CONTROL_VARIANT_CLASS[variant]} ${className}`}
    >
      {icon && <Icon name={icon} className={glyph} />}
      {children}
      {iconRight && <Icon name={iconRight} className={glyph} />}
    </button>
  );
}
