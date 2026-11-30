import { Skeleton } from '@/components/ui/skeleton';

const CardSkeletonRow = () => {
  return (
    <Skeleton className="flex-1 w-full border border-primary/50 rounded-sm" />
  );
};

/**
 * Fills its container so the card is the same size while loading and loaded.
 */
export default function CardSkeleton({ rows = 11 }: { rows?: number }) {
  return (
    <div className="flex flex-col flex-1 h-full w-full p-2">
      {Array.from({ length: rows }, (_, i) => (
        <CardSkeletonRow key={i} />
      ))}
    </div>
  );
}
