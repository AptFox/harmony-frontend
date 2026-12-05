'use client';

import DashboardCard from '@/components/dashboard/dashboardCard';
import React, { useEffect, useState } from 'react';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import TeamScheduleTable from '@/components/dashboard/teamScheduleTable';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { getCurrentTimeZoneId, getTimeZones } from '@/lib/availabilityUtils';
import { TimeZone } from '@/types/ScheduleTypes';
import TimeZoneSelect from '@/components/dashboard/timeZoneSelect';
import CardSkeleton from '@/components/dashboard/cardSkeleton';
import PlayerFilterPopover from '@/components/dashboard/playerFilterPopover';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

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
  const [selectedTeam, setSelectedTeam] = useState(
    franchiseTeams ? franchiseTeams[0] : undefined
  );
  const [selectedTimeZoneId, setSelectedTimeZoneId] = useState(
    getCurrentTimeZoneId()
  );
  const timeZones: TimeZone[] = getTimeZones(orgTimeZoneId);
  const onSelectedTeamChange = (teamId: string) => {
    const team = franchiseTeams?.find((team) => team.id === teamId);
    setSelectedTeam(team);
  };

  const {
    teamSchedule: selectedTeamSchedule,
    isLoading: isLoadingTeamSchedule,
  } = useTeamSchedule(selectedTeam?.id);
  const showSkeleton = useMinimumLoading(
    isLoadingPlayer ||
      isLoadingTeams ||
      (!!franchiseTeams && franchiseTeams.length > 0 && !selectedTeam) ||
      isLoadingTeamSchedule
  );
  const [filteredPlayers, setFilteredPlayers] = useState(
    selectedTeamSchedule?.playerSchedules.map((schedule) => schedule.playerName)
  );

  const cardTitle = selectedTeam
    ? `${selectedTeam.franchise.name}`
    : 'Franchise Schedule';

  useEffect(() => {
    if (franchiseTeams && franchiseTeams.length > 0 && !selectedTeam) {
      setSelectedTeam(franchiseTeams[0]);
    }
  }, [franchiseTeams, selectedTeam]);

  const franchiseTeamsOmittingCurrentPlayerTeam = franchiseTeams?.filter(
    (team) => team.id !== player?.team?.id
  );

  const playerSchedules = selectedTeamSchedule?.playerSchedules;
  const timeZoneSelect = () => {
    return (
      <TimeZoneSelect
        playerSchedules={playerSchedules}
        timeZones={timeZones}
        selectedTimeZoneId={selectedTimeZoneId}
        setSelectedTimeZoneId={setSelectedTimeZoneId}
      />
    );
  };
  const playerFilterPopover = () => {
    return (
      <PlayerFilterPopover
        playerSchedules={playerSchedules}
        filteredPlayers={filteredPlayers}
        setFilteredPlayers={setFilteredPlayers}
      />
    );
  };

  return (
    orgId &&
    (showSkeleton || franchiseTeamsOmittingCurrentPlayerTeam) && (
      <DashboardCard
        title={cardTitle}
        firstElement={playerFilterPopover}
        secondElement={timeZoneSelect}
        parentClassName="flex-auto"
        expandable
      >
        <Tabs
          className="flex flex-col flex-auto w-full"
          value={selectedTeam?.id || 'default'}
          onValueChange={onSelectedTeamChange}
        >
          <div className="flex flex-col gap-1">
            <TabsList
              className={`${franchiseTeamsOmittingCurrentPlayerTeam && franchiseTeamsOmittingCurrentPlayerTeam.length > 1 ? `border` : ''}`}
            >
              {franchiseTeamsOmittingCurrentPlayerTeam?.map((team) => (
                <TabsTrigger className="grow" key={team.id} value={team.id}>
                  {team.skillGroup.acronym}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent
            className="relative flex flex-1 min-h-0 overflow-auto mt-0.5"
            value={selectedTeam?.id || 'default'}
          >
            {showSkeleton ? (
              <CardSkeleton />
            ) : (
              <TeamScheduleTable
                team={selectedTeam}
                selectedTimeZoneId={selectedTimeZoneId}
                filteredPlayers={filteredPlayers}
              />
            )}
          </TabsContent>
        </Tabs>
      </DashboardCard>
    )
  );
}
