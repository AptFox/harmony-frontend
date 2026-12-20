'use client';

import { useState } from 'react';
import DashboardCard from '@/components/dashboard/dashboardCard';
import EligibilityTable, {
  ELIGIBILITY_CARD_ROWS,
} from '@/components/dashboard/eligibilityTable';
import {
  FranchiseTeamTabTrigger,
  getShownTeamId,
} from '@/components/dashboard/franchiseTeamTabs';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { UserX } from 'lucide-react';
import { Tabs, TabsContent, TabsList } from '@/components/ui/tabs';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

const TAB_BAR_ROWS = 1;
const MIN_ROWS = ELIGIBILITY_CARD_ROWS - TAB_BAR_ROWS;

/** Eligibility for every team in the player's franchise, switched with a tab per skill group and opening on the player's own team. */
export default function EligibilityCard({
  orgId,
}: {
  orgId: string | undefined;
}) {
  const { player, isLoading: isLoadingPlayer } = usePlayer(orgId);
  const { franchiseTeams, isLoading: isLoadingTeams } = useTeams(
    player?.team?.franchise.id
  );
  const playerTeamId = player?.team?.id;
  const [chosenTeamId, setChosenTeamId] = useState<string | undefined>();
  const shownTeamId = getShownTeamId(
    franchiseTeams,
    chosenTeamId,
    playerTeamId
  );
  const shownTeam = franchiseTeams?.find((team) => team.id === shownTeamId);
  const { teamEligibility, isLoading: isLoadingEligibility } =
    useTeamEligibility(shownTeamId);

  const isLoading = isLoadingPlayer || isLoadingTeams || isLoadingEligibility;
  const showSkeleton = useMinimumLoading(isLoading);
  const hasFranchiseTeams =
    franchiseTeams !== undefined && franchiseTeams.length > 0;
  const hasMultipleTabs =
    franchiseTeams !== undefined && franchiseTeams.length > 1;
  const noPlayersOnTeam = teamEligibility?.length === 0;
  const cardTitle = shownTeam
    ? `${shownTeam.name} - Eligibility`
    : 'Eligibility';

  return (
    orgId &&
    (isLoading || hasFranchiseTeams) && (
      <DashboardCard
        title={cardTitle}
        childrenClassName="h-auto"
        showSeparator={false}
      >
        <Tabs
          className="flex flex-col flex-auto w-full"
          value={shownTeamId ?? 'default'}
          onValueChange={setChosenTeamId}
        >
          <TabsList className={hasMultipleTabs ? 'border' : ''}>
            {franchiseTeams?.map((team) => (
              <FranchiseTeamTabTrigger
                key={team.id}
                team={team}
                isPlayerTeam={team.id === playerTeamId}
              />
            ))}
          </TabsList>
          <TabsContent
            className="relative flex flex-1 mt-0.5"
            value={shownTeamId ?? 'default'}
          >
            <EligibilityTable
              eligibility={teamEligibility}
              minRows={MIN_ROWS}
              showSkeleton={showSkeleton}
            />
            {!showSkeleton && noPlayersOnTeam && (
              <ScheduleEmptyOverlay
                icon={<UserX />}
                title="No players found"
                description="This usually means that there are no players on this team."
              />
            )}
          </TabsContent>
        </Tabs>
      </DashboardCard>
    )
  );
}
