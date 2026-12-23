export type StatusTone = 'live' | 'warning' | 'danger' | 'idle';

export interface StatusDotProps {
  tone: StatusTone;
  label: string;
  glow?: boolean;
  className?: string;
}

const TONE_CLASS: Record<StatusTone, string> = {
  live: 'bg-lime-400',
  warning: 'bg-amber-500',
  danger: 'bg-red-500',
  idle: 'bg-slate-500',
};

const GLOW_CLASS: Record<StatusTone, string> = {
  live: 'shadow-glow-live',
  warning: 'shadow-glow-warning',
  danger: 'shadow-glow-danger',
  idle: '',
};

export function StatusDot({ tone, label, glow = false, className = '' }: StatusDotProps) {
  return (
    <span
      class={`h-2.5 w-2.5 rounded-full shrink-0 ${TONE_CLASS[tone]} ${glow ? GLOW_CLASS[tone] : ''} ${className}`}
      title={label}
      aria-label={label}
    />
  );
}
