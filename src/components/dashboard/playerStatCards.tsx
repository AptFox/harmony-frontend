import { Skeleton } from '@/components/ui/skeleton';
import { usePlayer } from '@/hooks/usePlayer';

/** Small rounded card showing one labelled player stat, or a skeleton while it loads. */
function PlayerStatCard({
  label,
  value,
  isLoading,
}: {
  label: string;
  value: string | number;
  isLoading: boolean;
}) {
  return (
    <div className="flex flex-col items-center rounded-lg border bg-secondary p-2 shadow-md">
      <span className="text-xs text-muted-foreground">{label}</span>
      {isLoading ? (
        <Skeleton className="mt-1 h-5 w-12" />
      ) : (
        <span className="font-semibold">{value}</span>
      )}
    </div>
  );
}

/** Row of evenly split cards with the player's scrim points, eligibility and salary. */
export default function PlayerStatCards({ orgId }: { orgId: string }) {
  const { player, isLoading } = usePlayer(orgId);

  return (
    <div className="grid max-w-135 grid-cols-3 gap-2">
      <PlayerStatCard
        label="Scrim pts"
        value={player?.currentScrimPoints ?? 'N/A'}
        isLoading={isLoading}
      />
      <PlayerStatCard
        label="Eligible"
        value={player?.eligibleThrough ?? 'N/A'}
        isLoading={isLoading}
      />
      <PlayerStatCard
        label="Salary"
        value={player?.salary ?? 'N/A'}
        isLoading={isLoading}
      />
    </div>
  );
}
