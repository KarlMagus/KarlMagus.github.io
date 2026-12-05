import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-medium leading-tight transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-[var(--accent-border)] bg-[var(--accent-subtle)] text-[var(--accent-bright)]',
        outline:
          'border-[var(--border-bold)] bg-[var(--bg-primary)] text-[var(--text-secondary)]',
        outcome:
          'border-[var(--border-bold)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-primary)] text-[var(--text-primary)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
