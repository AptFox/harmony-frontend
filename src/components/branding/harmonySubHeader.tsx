import { type ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

export default function HarmonySubHeader({
  className,
}: {
  className?: ClassValue;
}) {
  return (
    <p className={cn('text-lg text-center text-muted-foreground', className)}>
      eSports Scheduling
    </p>
  );
}
