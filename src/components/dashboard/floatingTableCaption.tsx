import { ReactNode } from 'react';
import { TableCaption } from '@/components/ui/table';

/**
 * Table caption that stays pinned to the bottom of the table's scroll area.
 */
export default function FloatingTableCaption({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <TableCaption className="sticky bottom-0 z-10 mt-0 py-2 bg-secondary font-mono shadow-[0_-10px_15px_-3px_rgb(0_0_0/0.3)]">
      {children}
    </TableCaption>
  );
}
