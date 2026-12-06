import DashboardCard from '@/components/dashboard/dashboardCard';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';

const SKELETON_ROWS = 5;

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
        skeletonRows={SKELETON_ROWS}
      >
        <div className="flex-1 py-0.5 px-1">
          <Table className="border-separate border-spacing-0 font-mono text-sm">
            <TableBody>
              {teamEligibility?.map(
                ({ playerId, playerName, eligibleThrough }) => (
                  <TableRow
                    key={playerId}
                    className="hover:bg-transparent even:*:bg-primary/10 even:*:border-y even:*:border-primary/50 even:*:first:rounded-l-md even:*:first:border-l even:*:last:rounded-r-md even:*:last:border-r"
                  >
                    <TableCell className="truncate">{playerName}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {eligibleThrough ?? 'N/A'}
                    </TableCell>
                  </TableRow>
                )
              )}
            </TableBody>
          </Table>
        </div>
      </DashboardCard>
    )
  );
}
