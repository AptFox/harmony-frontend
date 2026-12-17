'use client';

import { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

/** A small outlined toggle button that fills with the primary color while pressed. Pass ariaLabel when the content is icon-only. */
export default function PresetButton({
  pressed,
  onClick,
  disabled = false,
  ariaLabel,
  className,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-pressed={pressed}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'h-7 px-2 text-xs aria-pressed:border-primary aria-pressed:bg-primary/50 aria-pressed:text-primary-foreground',
        className
      )}
    >
      {children}
    </Button>
  );
}
