import { type ReactNode } from 'react';
import { type ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

export default function HarmonySubHeader({
  className,
  children = 'eSports Scheduling',
}: {
  className?: ClassValue;
  children?: ReactNode;
}) {
  return (
    <p className={cn('text-lg text-center text-muted-foreground', className)}>
      {children}
    </p>
  );
}
