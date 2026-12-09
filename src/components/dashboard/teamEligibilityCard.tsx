import DashboardCard from '@/components/dashboard/dashboardCard';
import EligibilityTable, {
  ELIGIBILITY_CARD_ROWS,
} from '@/components/dashboard/eligibilityTable';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

/** Lists how long each player on the current player's team stays eligible. Hidden for players without a team. */
export default function TeamEligibilityCard({
  orgId,
}: {
  orgId: string | undefined;
}) {
  const { player, isLoading: isLoadingPlayer } = usePlayer(orgId);
  const { teamEligibility, isLoading: isLoadingEligibility } =
    useTeamEligibility(player?.team?.id);
  const isLoading = isLoadingPlayer || isLoadingEligibility;
  const showSkeleton = useMinimumLoading(isLoading);

  return (
    orgId &&
    (isLoading || player?.team) && (
      <DashboardCard title="Team Eligibility" childrenClassName="h-auto">
        <EligibilityTable
          eligibility={teamEligibility}
          minRows={ELIGIBILITY_CARD_ROWS}
          showSkeleton={showSkeleton}
        />
      </DashboardCard>
    )
  );
}
