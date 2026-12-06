'use client';

import { useState } from 'react';
import DashboardCard from '@/components/dashboard/dashboardCard';
import CardSkeleton from '@/components/dashboard/cardSkeleton';
import EligibilityTable from '@/components/dashboard/eligibilityTable';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { CalendarX2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ELIGIBILITY_SKELETON_ROWS } from '@/components/dashboard/teamEligibilityCard';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';
import { Team } from '@/types/OrganizationTypes';

/** Returns the chosen team if it's still one of the tabs, otherwise the first tab. */
function getShownTeamId(
  teams: Team[] | undefined,
  chosenTeamId: string | undefined
): string | undefined {
  const isChosenTeamShown = teams?.some((team) => team.id === chosenTeamId);
  return isChosenTeamShown ? chosenTeamId : teams?.[0]?.id;
}

/** Eligibility for the other teams in the player's franchise, switched with a tab per skill group. */
export default function FranchiseEligibilityCard({
  orgId,
}: {
  orgId: string | undefined;
}) {
  const { player, isLoading: isLoadingPlayer } = usePlayer(orgId);
  const { franchiseTeams, isLoading: isLoadingTeams } = useTeams(
    player?.team?.franchise.id
  );
  const otherFranchiseTeams = franchiseTeams?.filter(
    (team) => team.id !== player?.team?.id
  );
  const [chosenTeamId, setChosenTeamId] = useState<string | undefined>();
  const shownTeamId = getShownTeamId(otherFranchiseTeams, chosenTeamId);
  const { teamEligibility, isLoading: isLoadingEligibility } =
    useTeamEligibility(shownTeamId);

  const isLoading = isLoadingPlayer || isLoadingTeams || isLoadingEligibility;
  const showSkeleton = useMinimumLoading(isLoading);
  const hasOtherFranchiseTeams =
    otherFranchiseTeams !== undefined && otherFranchiseTeams.length > 0;
  const hasMultipleTabs =
    otherFranchiseTeams !== undefined && otherFranchiseTeams.length > 1;
  const noPlayersOnTeam = teamEligibility?.length === 0;

  return (
    orgId &&
    (isLoading || hasOtherFranchiseTeams) && (
      <DashboardCard
        title="Franchise Eligibility"
        childrenClassName="h-auto min-h-40"
      >
        <Tabs
          className="flex flex-col flex-auto w-full"
          value={shownTeamId ?? 'default'}
          onValueChange={setChosenTeamId}
        >
          <TabsList className={hasMultipleTabs ? 'border' : ''}>
            {otherFranchiseTeams?.map((team) => (
              <TabsTrigger className="grow" key={team.id} value={team.id}>
                {team.skillGroup.acronym}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent
            className={cn(
              'relative flex flex-1 mt-0.5',
              noPlayersOnTeam && 'min-h-48'
            )}
            value={shownTeamId ?? 'default'}
          >
            {showSkeleton ? (
              <CardSkeleton rows={ELIGIBILITY_SKELETON_ROWS} />
            ) : (
              <EligibilityTable eligibility={teamEligibility} />
            )}
            {!showSkeleton && noPlayersOnTeam && (
              <ScheduleEmptyOverlay
                icon={<CalendarX2 />}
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
