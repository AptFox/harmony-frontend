import { Skeleton } from '@/components/ui/skeleton';

const ScheduleTableRowSkeleton = () => {
  return (
    <Skeleton className="flex-1 w-full border border-primary/65 rounded-md" />
  );
};

/**
 * Fills its container so the card is the same size while loading and loaded.
 */
export default function ScheduleTableSkeleton({
  rows = 11,
}: {
  rows?: number;
}) {
  return (
    <div className="flex flex-col flex-1 h-full w-full p-2 gap-1">
      {Array.from({ length: rows }, (_, i) => (
        <ScheduleTableRowSkeleton key={i} />
      ))}
    </div>
  );
}
