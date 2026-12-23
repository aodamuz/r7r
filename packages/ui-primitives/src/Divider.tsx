export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  className?: string;
}

export function Divider({ orientation = 'horizontal', className = '' }: DividerProps) {
  return (
    <span
      aria-hidden="true"
      class={
        orientation === 'vertical'
          ? `w-px h-4 bg-slate-700 shrink-0 ${className}`
          : `h-px w-full bg-slate-800 shrink-0 ${className}`
      }
    />
  );
}
