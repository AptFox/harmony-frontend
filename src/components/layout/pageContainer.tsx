import { ReactNode } from 'react';
import { type ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

/** Centers page content at the site's max width with the standard page padding. */
export default function PageContainer({
  className,
  children,
}: {
  className?: ClassValue;
  children: ReactNode;
}) {
  return (
    <div
      className={cn('mx-auto max-w-350 px-2 py-8 sm:px-6 lg:px-8', className)}
    >
      {children}
    </div>
  );
}
