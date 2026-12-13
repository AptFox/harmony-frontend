'use client';

import { Table, TableRow, TableBody, TableCell } from '@/components/ui/table';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import FloatingIconCaption from '@/components/dashboard/floatingIconCaption';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { HourOfDay, PlayerHourStatus } from '@/types/ScheduleTypes';
import { useUser } from '@/contexts';
import React, { useEffect, useState } from 'react';
import {
  createEmptyAvailability,
  createHoursInDayArray,
  getCurrentTimeZoneId,
  getCurrentUserLocale,
  getCurrentWeekStart,
  getDayCurrentDayOfWeekStr,
  getDayOfWeekToDatesMap,
  setHourStatusInMap,
  sortedDaysOfWeek,
} from '@/lib/availabilityUtils';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';
import SlotPopoverHeader from '@/components/dashboard/slotPopoverHeader';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Team } from '@/types/OrganizationTypes';
import { CalendarX2, User, UserX } from 'lucide-react';
import { parseScheduleSlots } from '@/lib/availabilityService';
import { Temporal } from '@js-temporal/polyfill';
import { scrollTableToBottom } from '@/lib/utils';

export default function TeamScheduleTable({
  team,
  selectedTimeZoneId,
  selectedPlayers,
}: {
  team: Team | undefined;
  selectedTimeZoneId: string;
  selectedPlayers: string[];
}) {
  const { user } = useUser();
  const twelveHourClock =
    user?.twelveHourClock === undefined ? true : user?.twelveHourClock;
  const mondayOfCurrentWeek = getCurrentWeekStart(selectedTimeZoneId);
  const { teamSchedule } = useTeamSchedule(team?.id);
  const playerSchedules = teamSchedule?.playerSchedules;
  const [dayOfWeekToDatesMap, setDayOfWeekToDatesMap] = useState(
    getDayOfWeekToDatesMap(selectedTimeZoneId, mondayOfCurrentWeek)
  );
  useEffect(() => {
    if (selectedTimeZoneId !== getCurrentTimeZoneId()) {
      setDayOfWeekToDatesMap(
        getDayOfWeekToDatesMap(selectedTimeZoneId, mondayOfCurrentWeek)
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTimeZoneId]);

  const hoursInDay: HourOfDay[] = createHoursInDayArray();

  function setAvailabilityInMap() {
    const map = createEmptyAvailability(hoursInDay);
    const recalculatedMap = getDayOfWeekToDatesMap(
      selectedTimeZoneId,
      mondayOfCurrentWeek
    );
    if (playerSchedules !== undefined) {
      playerSchedules.forEach((playerSchedule) => {
        const playerName = playerSchedule.playerName;
        const weeklyAvailabilitySlotsForPlayer =
          playerSchedule.availability.weeklyAvailabilitySlots;
        const timeOffsForPlayer = playerSchedule.availability.timeOffs;

        const parsedSlots = parseScheduleSlots(
          weeklyAvailabilitySlotsForPlayer,
          recalculatedMap,
          selectedTimeZoneId
        );
        sortedDaysOfWeek.forEach((dayOfWeek) => {
          const availabilitySlotsForDayOfWeek = parsedSlots.filter(
            (slot) => slot.dayOfWeek === dayOfWeek
          );
          availabilitySlotsForDayOfWeek.forEach((slot) => {
            // We're operating on only slots that players are confirmed to be available
            setHourStatusInMap(
              map,
              selectedTimeZoneId,
              dayOfWeek,
              recalculatedMap,
              slot,
              timeOffsForPlayer,
              hoursInDay,
              true,
              playerName
            );
          });
        });
      });
    }
    return map;
  }

  const availabilityMap = setAvailabilityInMap();
  const currentDayOfWeek = getDayCurrentDayOfWeekStr(selectedTimeZoneId);

  const isFiltering = selectedPlayers.length > 0;
  const shadeTotalPlayerCount = isFiltering
    ? selectedPlayers.length
    : (playerSchedules?.length ?? 0);

  /** Whether a slot is highlighted: anyone is free, or when filtering, every selected player is free. */
  const isSlotShown = (playerHourStatus: PlayerHourStatus) => {
    if (!playerHourStatus.isAvailable) return false;
    if (!isFiltering) return true;
    return selectedPlayers.every((playerName) =>
      playerHourStatus.availablePlayers.has(playerName)
    );
  };

  /** Counts the free players a slot represents: only the selected ones when filtering, otherwise everyone. */
  const countShownPlayers = (playerHourStatus: PlayerHourStatus) => {
    if (!isFiltering) return playerHourStatus.availablePlayers.size;
    return selectedPlayers.filter((playerName) =>
      playerHourStatus.availablePlayers.has(playerName)
    ).length;
  };

  // Static class list so Tailwind can detect every shade at build time
  const availabilityShades = [
    'bg-primary/40',
    'bg-primary/50',
    'bg-primary/60',
    'bg-primary/70',
    'bg-primary/80',
  ];
  const getAvailabilityShade = (availablePlayerCount: number) => {
    if (shadeTotalPlayerCount === 0) return availabilityShades[0];
    const ratio = availablePlayerCount / shadeTotalPlayerCount;
    const index = Math.ceil(ratio * availabilityShades.length) - 1;
    return availabilityShades[
      Math.min(Math.max(index, 0), availabilityShades.length - 1)
    ];
  };

  const formatPopoverDatePart = (
    zdt: Temporal.ZonedDateTime | undefined,
    options: Intl.DateTimeFormatOptions
  ): string => {
    const dateToUse = zdt ? new Date(zdt.epochMilliseconds) : zdt;
    const formatter = new Intl.DateTimeFormat(getCurrentUserLocale(), options);

    return formatter.format(dateToUse);
  };

  /** A small outlined badge with a player's name. */
  const playerBadge = (playerName: string) => (
    <Badge
      key={playerName}
      variant="outline"
      className="rounded-sm border-primary/50 bg-primary/10 px-1.5"
    >
      <span className="max-w-28 truncate">{playerName}</span>
    </Badge>
  );

  const teamScheduleSlotPopOver = ({
    playerHourStatus,
    hourOfDayStr,
    day,
  }: {
    playerHourStatus: PlayerHourStatus;
    hourOfDayStr: string;
    day: string;
  }) => {
    const slotDate = dayOfWeekToDatesMap.get(day);
    const weekday = formatPopoverDatePart(slotDate, { weekday: 'short' });
    const monthAndDay = formatPopoverDatePart(slotDate, {
      month: 'short',
      day: '2-digit',
    });
    const freePlayers = Array.from(playerHourStatus.availablePlayers.keys());
    const mainPlayers = isFiltering ? selectedPlayers : freePlayers;
    const backupPlayers = isFiltering
      ? freePlayers.filter(
          (playerName) => !selectedPlayers.includes(playerName)
        )
      : [];

    return (
      <Popover>
        <PopoverTrigger className="flex w-full h-full justify-center items-center text-sm text-white font-bold font-mono">
          <span className="text-shadow-contrast">
            {countShownPlayers(playerHourStatus)}
          </span>
        </PopoverTrigger>
        <DashboardPopoverContent className="w-fit max-w-40 p-0" align="center">
          <SlotPopoverHeader
            weekday={weekday}
            time={hourOfDayStr}
            date={monthAndDay}
          />
          <Separator className="mx-5.5 w-auto" />
          <div className="flex flex-wrap justify-center gap-1 px-3 py-2">
            {mainPlayers.map(playerBadge)}
          </div>
          {backupPlayers.length > 0 && (
            <>
              <Separator className="mx-5.5 w-auto" />
              <div className="flex flex-col items-center gap-1 px-3 py-2">
                <p className="text-xs text-muted-foreground">Backup</p>
                <div className="flex flex-wrap justify-center gap-1">
                  {backupPlayers.map(playerBadge)}
                </div>
              </div>
            </>
          )}
        </DashboardPopoverContent>
      </Popover>
    );
  };

  const noPlayersOnTeam = playerSchedules && playerSchedules?.length == 0;
  const scheduleSlots = playerSchedules?.flatMap(
    (schedule) => schedule.availability.weeklyAvailabilitySlots
  );
  const noSchedulesSubmittedForTeam =
    !noPlayersOnTeam && scheduleSlots?.length == 0;
  const playerNames = playerSchedules?.map((sched) => sched.playerName) ?? [];
  const playerRoster = playerNames.join(', ');
  const emptyErrorTitle = noSchedulesSubmittedForTeam
    ? 'No schedules found'
    : 'No players found';
  const emptyErrorDesc = noSchedulesSubmittedForTeam
    ? `No availability found: ${playerRoster}`
    : 'This usually means that there are no players on this team.';
  const emptyErrorIcon = noSchedulesSubmittedForTeam ? (
    <CalendarX2 />
  ) : (
    <UserX />
  );
  const hasSharedHours = Array.from(availabilityMap.values()).some(
    (playerHourStatusByDay) =>
      Array.from(playerHourStatusByDay.values()).some(isSlotShown)
  );
  const noSharedHoursForSelection = isFiltering && !hasSharedHours;

  return (
    <div className="@container relative flex flex-auto max-h-full">
      <Table ref={scrollTableToBottom}>
        {playerRoster && !noSchedulesSubmittedForTeam && (
          <FloatingIconCaption
            label="Team roster"
            icon={User}
            iconText="Roster"
          >
            <div className="flex flex-wrap justify-center gap-1">
              {playerNames.map(playerBadge)}
            </div>
          </FloatingIconCaption>
        )}
        <ScheduleTableHeader
          currentDayOfWeek={currentDayOfWeek}
          dayOfWeekToDatesMap={dayOfWeekToDatesMap}
          fullDatesFrom="sm"
          showHourColumn
        />
        <TableBody>
          {availabilityMap &&
            Array.from(
              availabilityMap
                .entries()
                .map(([hourOfDay, mapOfPlayerHourStatus]) => {
                  const hourOfDayStr = twelveHourClock
                    ? hourOfDay.twelveHourStr
                    : hourOfDay.absHourStr;
                  return (
                    <TableRow key={hourOfDay.absHourStr} className="border-0">
                      <TableCell className="whitespace-nowrap text-xs text-center text-primary-foreground font-semibold font-mono border-b-1 bg-none">
                        {hourOfDayStr}
                      </TableCell>
                      {Array.from(
                        mapOfPlayerHourStatus
                          .entries()
                          .map(([day, playerHourStatus]) => {
                            const slotCoordinate = `${day}-${hourOfDay.absHourStr}`;
                            const isToday = day === currentDayOfWeek;
                            const isShown = isSlotShown(playerHourStatus);
                            return (
                              <TableCell
                                key={slotCoordinate}
                                className={`text-center p-0.5 ${isShown ? `${getAvailabilityShade(countShownPlayers(playerHourStatus))} lg:hover:ring-2 lg:hover:ring-inset lg:hover:ring-primary-foreground transition-all` : isToday ? 'bg-primary/10' : 'border-b-1 bg-none'} ${isToday ? 'border-x border-primary' : ''}`}
                              >
                                {isShown ? (
                                  teamScheduleSlotPopOver({
                                    playerHourStatus,
                                    hourOfDayStr,
                                    day,
                                  })
                                ) : (
                                  <span className="text-muted-foreground font-extralight">
                                    {countShownPlayers(playerHourStatus)}
                                  </span>
                                )}
                              </TableCell>
                            );
                          })
                      )}
                    </TableRow>
                  );
                })
            )}
        </TableBody>
      </Table>
      {(noPlayersOnTeam || noSchedulesSubmittedForTeam) && (
        <ScheduleEmptyOverlay
          icon={emptyErrorIcon}
          title={emptyErrorTitle}
          description={emptyErrorDesc}
        />
      )}
      {noSharedHoursForSelection && (
        <ScheduleEmptyOverlay
          icon={<CalendarX2 />}
          title="No shared hours"
          description="No hours where all selected players are free."
        />
      )}
    </div>
  );
}
