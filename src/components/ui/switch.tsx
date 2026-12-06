import * as React from 'react';
import { cn } from '@/lib/utils';

export interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onChange'> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, className, disabled, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-[var(--demo-border)] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-[var(--demo-accent)]' : 'bg-[var(--demo-surface-alt)]',
          className
        )}
        {...props}
      >
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none inline-block h-4 w-4 transform rounded-full transition-transform',
            checked ? 'translate-x-5 bg-[var(--demo-accent-fg)]' : 'translate-x-1 bg-[var(--demo-muted)]'
          )}
        />
      </button>
    );
  }
);
Switch.displayName = 'Switch';
