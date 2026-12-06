import DashboardCard from '@/components/dashboard/dashboardCard';
import EligibilityTable from '@/components/dashboard/eligibilityTable';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';

export const ELIGIBILITY_SKELETON_ROWS = 5;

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

  return (
    orgId &&
    (isLoading || player?.team) && (
      <DashboardCard
        title="Team Eligibility"
        childrenClassName="h-auto min-h-40"
        isLoading={isLoading}
        skeletonRows={ELIGIBILITY_SKELETON_ROWS}
      >
        <EligibilityTable eligibility={teamEligibility} />
      </DashboardCard>
    )
  );
}
