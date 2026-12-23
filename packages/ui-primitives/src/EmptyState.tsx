import type { ComponentChildren } from 'preact';

export interface EmptyStateProps {
  message: string;
  hint?: string;
  action?: ComponentChildren;
  className?: string;
}

export function EmptyState({ message, hint, action, className = '' }: EmptyStateProps) {
  return (
    <div
      class={`h-full w-full flex flex-col items-center justify-center gap-2 p-5 text-center ${className}`}
    >
      <p class="text-xs font-medium text-slate-400">{message}</p>
      {hint && <p class="text-2xs text-slate-500">{hint}</p>}
      {action && <div class="pt-1">{action}</div>}
    </div>
  );
}
