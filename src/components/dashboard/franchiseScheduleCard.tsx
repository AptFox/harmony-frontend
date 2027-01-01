'use client';

import DashboardCard from '@/components/dashboard/dashboardCard';
import React, { useState } from 'react';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { Tabs, TabsContent, TabsList } from '@/components/ui/tabs';
import {
  FranchiseTeamTabTrigger,
  getShownTeamId,
} from '@/components/dashboard/franchiseTeamTabs';
import TeamScheduleTable from '@/components/dashboard/teamScheduleTable';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import {
  getCurrentTimeZoneId,
  getTimeZones,
  splitSchedulesByConfirmation,
} from '@/lib/availabilityUtils';
import { useWeekNavigation } from '@/hooks/useWeekNavigation';
import TeamScheduleScreenshotButton from '@/components/dashboard/teamScheduleScreenshotButton';
import { getCurrentWeekTeamAvailability } from '@/lib/teamAvailability';
import { TimeZone } from '@/types/ScheduleTypes';
import TimeZoneSelect from '@/components/dashboard/timeZoneSelect';
import CardSkeleton from '@/components/dashboard/cardSkeleton';
import PlayerFilterPopover from '@/components/dashboard/playerFilterPopover';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

/** Fewest players who must have confirmed this week before the schedule can be shared as an image. */
const MIN_CONFIRMED_PLAYERS_FOR_SCREENSHOT = 2;

/** Schedules for every team in the player's franchise, switched with a tab per skill group and opening on the player's own team. */
export default function FranchiseScheduleCard({
  orgId,
  orgTimeZoneId,
}: {
  orgId: string | undefined;
  orgTimeZoneId: string | undefined;
}) {
  const { player, isLoading: isLoadingPlayer } = usePlayer(orgId);
  const { franchiseTeams, isLoading: isLoadingTeams } = useTeams(
    player?.team?.franchise.id
  );
  const playerTeamId = player?.team?.id;
  const [chosenTeamId, setChosenTeamId] = useState<string | undefined>();
  const selectedTeamId = getShownTeamId(
    franchiseTeams,
    chosenTeamId,
    playerTeamId
  );
  const selectedTeam = franchiseTeams?.find(
    (team) => team.id === selectedTeamId
  );
  const [selectedTimeZoneId, setSelectedTimeZoneId] = useState(
    getCurrentTimeZoneId()
  );
  const timeZones: TimeZone[] = getTimeZones(orgTimeZoneId);
  const leagueTimeZoneId = orgTimeZoneId ?? getCurrentTimeZoneId();
  const weekNavigation = useWeekNavigation(selectedTimeZoneId);
  const onSelectedTeamChange = (teamId: string) => {
    setChosenTeamId(teamId);
    setSelectedPlayers([]);
  };

  const {
    teamSchedule: selectedTeamSchedule,
    isLoading: isLoadingTeamSchedule,
  } = useTeamSchedule(selectedTeam?.id);
  const showSkeleton = useMinimumLoading(
    isLoadingPlayer || isLoadingTeams || isLoadingTeamSchedule
  );
  const [selectedPlayers, setSelectedPlayers] = useState<string[]>([]);

  const hasFranchiseTeams =
    franchiseTeams !== undefined && franchiseTeams.length > 0;
  const hasMultipleTabs =
    franchiseTeams !== undefined && franchiseTeams.length > 1;
  const cardTitle = selectedTeam
    ? `${selectedTeam.name} - Schedule`
    : 'Schedule';

  const playerSchedules = selectedTeamSchedule?.playerSchedules;
  const { confirmed: confirmedSchedules } = splitSchedulesByConfirmation(
    playerSchedules,
    leagueTimeZoneId
  );
  const { shownHours: currentWeekShownHours } = getCurrentWeekTeamAvailability(
    confirmedSchedules,
    leagueTimeZoneId,
    selectedPlayers
  );
  const hasCurrentWeekAvailability = currentWeekShownHours.length > 0;
  const hasEnoughConfirmedPlayers =
    confirmedSchedules.length >= MIN_CONFIRMED_PLAYERS_FOR_SCREENSHOT;
  const canShareScreenshot =
    hasCurrentWeekAvailability && hasEnoughConfirmedPlayers;
  const timeZoneSelectAndScreenshotButton = () => {
    return (
      <div className="flex items-center gap-2">
        <TimeZoneSelect
          playerSchedules={playerSchedules}
          timeZones={timeZones}
          selectedTimeZoneId={selectedTimeZoneId}
          setSelectedTimeZoneId={setSelectedTimeZoneId}
        />
        <TeamScheduleScreenshotButton
          disabled={!canShareScreenshot}
          onOpen={weekNavigation.goToCurrentWeek}
          teamName={selectedTeam?.name ?? 'Team'}
          confirmedSchedules={confirmedSchedules}
          selectedPlayers={selectedPlayers}
          leagueTimeZoneId={leagueTimeZoneId}
        />
      </div>
    );
  };
  const playerFilterPopover = () => {
    return (
      <PlayerFilterPopover
        playerSchedules={playerSchedules}
        leagueTimeZoneId={leagueTimeZoneId}
        selectedPlayers={selectedPlayers}
        setSelectedPlayers={setSelectedPlayers}
      />
    );
  };

  return (
    orgId &&
    (showSkeleton || hasFranchiseTeams) && (
      <DashboardCard
        title={cardTitle}
        firstElement={playerFilterPopover}
        secondElement={timeZoneSelectAndScreenshotButton}
        parentClassName="flex-auto"
        showSeparator={false}
        expandable
      >
        <Tabs
          className="flex flex-col flex-auto w-full"
          value={selectedTeamId ?? 'default'}
          onValueChange={onSelectedTeamChange}
        >
          <div className="flex flex-col gap-1">
            <TabsList className={hasMultipleTabs ? 'border' : ''}>
              {franchiseTeams?.map((team) => (
                <FranchiseTeamTabTrigger
                  key={team.id}
                  team={team}
                  isPlayerTeam={team.id === playerTeamId}
                />
              ))}
            </TabsList>
          </div>
          <TabsContent
            className="relative flex flex-1 min-h-0 overflow-auto mt-0.5"
            value={selectedTeamId ?? 'default'}
          >
            {showSkeleton ? (
              <CardSkeleton />
            ) : (
              <TeamScheduleTable
                team={selectedTeam}
                selectedTimeZoneId={selectedTimeZoneId}
                leagueTimeZoneId={leagueTimeZoneId}
                selectedPlayers={selectedPlayers}
                weekNavigation={weekNavigation}
              />
            )}
          </TabsContent>
        </Tabs>
      </DashboardCard>
    )
  );
}
