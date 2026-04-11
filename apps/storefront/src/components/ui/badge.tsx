import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'ui-badge inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
        secondary:
          'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
        destructive:
          'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
        outline: 'text-foreground',
        /* SeaLand brand variants */
        teal: 'border-transparent bg-teal-pale text-marine font-bold uppercase tracking-wider text-[11px]',
        coral:
          'border-transparent bg-coral-light text-coral font-bold uppercase tracking-wider text-[11px]',
        sunset:
          'border-transparent bg-sunset-light text-warning font-bold uppercase tracking-wider text-[11px]',
        success:
          'border-transparent bg-success-light text-success font-bold uppercase tracking-wider text-[11px]',
        dark: 'border-transparent bg-navy/85 text-white backdrop-blur-sm font-bold uppercase tracking-wider text-[11px]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div
      data-slot="badge"
      data-variant={variant ?? 'default'}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
