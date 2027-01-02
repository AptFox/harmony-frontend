'use client';

import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { type ClassValue } from 'clsx';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Dispatch, ReactNode, SetStateAction, useState } from 'react';
import CardSkeleton from '@/components/dashboard/cardSkeleton';
import ExpandedCardDialog from '@/components/dashboard/expandedCardDialog';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

/**
 * Card shell for the dashboard. While `isLoading` is true it shows a
 * skeleton (for at least the minimum loading time) in place of `children`.
 * When `expandable`, touch devices can't scroll its table in place and use an expanded dialog instead.
 */
export default function DashboardCard({
  title,
  titleImage,
  subtitle,
  buttonContent,
  dialogContent,
  firstElement,
  secondElement,
  parentClassName,
  childrenClassName,
  isLoading = false,
  skeletonRows,
  expandable = false,
  showSeparator = true,
  children,
}: {
  title: string;
  titleImage?: ReactNode;
  subtitle?: ReactNode;
  buttonContent?: string | ReactNode;
  dialogContent?:
    | ((
        setDialogOpen: Dispatch<SetStateAction<boolean>>,
        dialogOpen: boolean
      ) => ReactNode)
    | (() => ReactNode);
  firstElement?: () => ReactNode;
  secondElement?: () => ReactNode;
  parentClassName?: ClassValue;
  childrenClassName?: ClassValue;
  isLoading?: boolean;
  skeletonRows?: number;
  expandable?: boolean;
  showSeparator?: boolean;
  children: ReactNode;
}) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const showSkeleton = useMinimumLoading(isLoading);
  const lockTableScrollOnTouch = expandable
    ? 'pointer-coarse:[&_div:has(>table)]:overflow-hidden'
    : '';
  return (
    <div
      className={cn(
        'flex flex-col p-2 rounded-lg border bg-secondary shadow-md w-full max-w-115 mx-auto',
        parentClassName
      )}
    >
      <div className="flex p-2 flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          {titleImage}
          <div className="flex flex-col">
            <h2 className="text-xl font-semibold">{title}</h2>
            {subtitle}
          </div>
        </div>
        <div className="flex flex-row-reverse items-center gap-2 h-10">
          {buttonContent && (
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <form>
                <DialogTrigger asChild>
                  <Button>{buttonContent}</Button>
                </DialogTrigger>
                {dialogContent && dialogContent(setDialogOpen, dialogOpen)}
              </form>
            </Dialog>
          )}
          {firstElement && firstElement()}
          {secondElement && secondElement()}
        </div>
      </div>
      {showSeparator && <Separator className="mx-4 w-auto" />}
      <div
        className={cn(
          'relative flex h-96',
          lockTableScrollOnTouch,
          childrenClassName
        )}
      >
        {showSkeleton ? <CardSkeleton rows={skeletonRows} /> : children}
      </div>
      {expandable && !showSkeleton && (
        <ExpandedCardDialog title={title} contentClassName={childrenClassName}>
          {children}
        </ExpandedCardDialog>
      )}
    </div>
  );
}
