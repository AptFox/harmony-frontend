import { Ref } from 'react';
import Image from 'next/image';
import { PlayerSchedule } from '@/types/ScheduleTypes';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import {
  formatWeekRange,
  getFormattedTimeZone,
  sortedDaysOfWeek,
} from '@/lib/availabilityUtils';
import {
  countShownPlayers,
  getAvailabilityShade,
  getCurrentWeekTeamAvailability,
  isSlotShown,
} from '@/lib/teamAvailability';
import { SITE_URL } from '@/lib/links';
import { Separator } from '@/components/ui/separator';

/** Width of the exported schedule in CSS pixels; its height follows the rows. */
export const EXPORT_WIDTH = 384;

/** Most hour rows the image shows; longer ranges keep their latest hours so evenings are never cut. */
export const MAX_EXPORT_ROWS = 9;

/** Pixels per CSS pixel in the saved image. */
export const EXPORT_SCALE = 1;
const siteHost = new URL(SITE_URL).host;

/**
 * Fixed-width picture of a team's schedule for sharing: the Harmony logo, team, week and time zone
 * above a grid trimmed to the hours where the shown players are free.
 */
export default function TeamScheduleExport({
  ref,
  teamName,
  confirmedSchedules,
  selectedPlayers,
  leagueTimeZoneId,
  twelveHourClock,
}: {
  ref?: Ref<HTMLDivElement>;
  teamName: string;
  confirmedSchedules: PlayerSchedule[];
  selectedPlayers: string[];
  leagueTimeZoneId: string;
  twelveHourClock: boolean;
}) {
  const { weekStart, dayOfWeekToDatesMap, availabilityMap, shownHours } =
    getCurrentWeekTeamAvailability(
      confirmedSchedules,
      leagueTimeZoneId,
      selectedPlayers
    );
  const latestShownHours = shownHours.slice(-MAX_EXPORT_ROWS);
  const hasClippedEarlierHours = shownHours.length > MAX_EXPORT_ROWS;
  const shadeTotalPlayerCount =
    selectedPlayers.length > 0
      ? selectedPlayers.length
      : confirmedSchedules.length;

  return (
    <div
      ref={ref}
      style={{ width: EXPORT_WIDTH }}
      className="flex flex-col gap-2 bg-secondary p-3 text-primary-foreground"
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute left-0 flex rounded-full border-2 border-primary-foreground bg-primary/75">
          <Image
            src="/icon.svg"
            alt="Harmony logo"
            width={32}
            height={32}
            loading="eager"
          />
        </div>
        <div className="flex min-w-0 flex-col items-center px-11 text-center">
          <span className="max-w-full truncate text-base font-bold">
            {teamName}
          </span>
        </div>
      </div>
      <div>
        <Separator className="w-auto" />
        <Table>
          <ScheduleTableHeader
            currentDayOfWeek=""
            dayOfWeekToDatesMap={dayOfWeekToDatesMap}
            fullDatesFrom="never"
            showHourColumn
          />
          <TableBody>
            {latestShownHours.map((hourOfDay) => {
              const statusesByDay = availabilityMap.get(hourOfDay)!;
              const hourLabel = twelveHourClock
                ? hourOfDay.twelveHourStr
                : hourOfDay.absHourStr;
              return (
                <TableRow key={hourOfDay.absHourStr} className="border-0">
                  <TableCell className="whitespace-nowrap px-2 py-0.5 text-center text-xs font-mono font-semibold text-primary-foreground border-b-1">
                    {hourLabel}
                  </TableCell>
                  {sortedDaysOfWeek.map((day) => {
                    const playerHourStatus = statusesByDay.get(day)!;
                    const shownPlayerCount = countShownPlayers(
                      playerHourStatus,
                      selectedPlayers
                    );
                    const slotKey = `${day}-${hourOfDay.absHourStr}`;
                    if (!isSlotShown(playerHourStatus, selectedPlayers)) {
                      return (
                        <TableCell
                          key={slotKey}
                          className="p-0.5 text-center text-sm font-extralight text-muted-foreground border-b-1"
                        >
                          {shownPlayerCount}
                        </TableCell>
                      );
                    }
                    return (
                      <TableCell
                        key={slotKey}
                        className={`p-0.5 text-center text-sm font-mono font-bold text-white ${getAvailabilityShade(shownPlayerCount, shadeTotalPlayerCount)}`}
                      >
                        <span className="text-shadow-contrast">
                          {shownPlayerCount}
                        </span>
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      {hasClippedEarlierHours && (
        <p className="text-center font-mono text-[10px] text-muted-foreground">
          Start of range clipped, exports favor evening hours
        </p>
      )}
      <Separator className="w-auto" />
      <div className="flex shrink-0 flex-col items-center font-mono text-xs text-muted-foreground">
        <span>{formatWeekRange(weekStart)}</span>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] text-muted-foreground">
          {siteHost}
        </span>
        <span className="font-mono text-muted-foreground text-[10px]">
          All times {getFormattedTimeZone(leagueTimeZoneId)}
        </span>
      </div>
    </div>
  );
}
