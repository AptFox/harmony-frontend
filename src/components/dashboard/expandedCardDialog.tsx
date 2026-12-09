'use client';

import { ReactNode } from 'react';
import { type ClassValue } from 'clsx';
import { Expand } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

/**
 * Card footer with an Expand button, shown only on touch devices, that opens
 * the card's content in a large dialog where it can scroll.
 */
export default function ExpandedCardDialog({
  title,
  contentClassName,
  children,
}: {
  title: string;
  contentClassName?: ClassValue;
  children: ReactNode;
}) {
  return (
    <Dialog>
      <div className="hidden pointer-coarse:block">
        <Separator />
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Expand ${title}`}
            className="mt-2 w-full text-xs text-muted-foreground"
          >
            <Expand />
            Expand
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent className="flex h-[70dvh] max-h-[70dvh] max-w-none flex-col gap-0 rounded-lg p-2 shadow-md">
        <div className="flex h-10 box-content items-center p-2">
          <DialogTitle className="text-xl font-semibold leading-normal tracking-normal">
            {title}
          </DialogTitle>
        </div>
        <Separator />
        <div className={cn('relative flex min-h-0 flex-1', contentClassName)}>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}
