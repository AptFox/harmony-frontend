import { Skeleton } from '@/components/ui/skeleton';
import { usePlayer } from '@/hooks/usePlayer';

/** Compact badge showing one labelled player stat, or a skeleton while it loads. */
function PlayerStatBadge({
  label,
  value,
  isLoading,
}: {
  label: string;
  value: string | number;
  isLoading: boolean;
}) {
  return (
    <div className="flex items-baseline gap-1 rounded-sm border border-primary/50 bg-primary/10 px-1.5 py-0.5 text-xs">
      <span className="text-muted-foreground">{label}</span>
      {isLoading ? (
        <Skeleton className="h-3 w-8 self-center" />
      ) : (
        <span className="font-semibold">{value}</span>
      )}
    </div>
  );
}

/** Wrapping row of badges with the player's scrim points, eligibility and salary. */
export default function PlayerStatBadges({ orgId }: { orgId: string }) {
  const { player, isLoading } = usePlayer(orgId);

  return (
    <div className="mt-1 flex flex-wrap gap-1">
      <PlayerStatBadge
        label="Salary: "
        value={player?.salary ?? 'N/A'}
        isLoading={isLoading}
      />
      <PlayerStatBadge
        label="Scrim pts: "
        value={player?.currentScrimPoints ?? 'N/A'}
        isLoading={isLoading}
      />
      <PlayerStatBadge
        label="Eligible until: "
        value={player?.eligibleThrough ?? 'N/A'}
        isLoading={isLoading}
      />
    </div>
  );
}
