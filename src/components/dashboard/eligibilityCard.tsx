'use client';

import { useState } from 'react';
import DashboardCard from '@/components/dashboard/dashboardCard';
import EligibilityTable, {
  ELIGIBILITY_CARD_ROWS,
} from '@/components/dashboard/eligibilityTable';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { User, UserX } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';
import { Team } from '@/types/OrganizationTypes';

const TAB_BAR_ROWS = 1;
const MIN_ROWS = ELIGIBILITY_CARD_ROWS - TAB_BAR_ROWS;

/** Returns the chosen team if it's one of the tabs, else the player's own team, else the first tab. */
function getShownTeamId(
  teams: Team[] | undefined,
  chosenTeamId: string | undefined,
  playerTeamId: string | undefined
): string | undefined {
  const isTab = (teamId: string | undefined) =>
    teams?.some((team) => team.id === teamId);
  if (isTab(chosenTeamId)) return chosenTeamId;
  if (isTab(playerTeamId)) return playerTeamId;
  return teams?.[0]?.id;
}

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
              <TabsTrigger
                className="grow gap-1.5"
                key={team.id}
                value={team.id}
              >
                {team.skillGroup.acronym}
                {team.id === playerTeamId && (
                  <>
                    <User aria-hidden="true" className="size-3" />
                    <span className="sr-only">(your team)</span>
                  </>
                )}
              </TabsTrigger>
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
