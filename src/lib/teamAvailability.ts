import {
  AvailabilityMap,
  DayOfWeekToDatesMap,
  HourOfDay,
  PlayerHourStatus,
  PlayerSchedule,
} from '@/types/ScheduleTypes';
import { Temporal } from '@js-temporal/polyfill';
import {
  createEmptyAvailability,
  createHoursInDayArray,
  getCurrentWeekStart,
  getDayOfWeekToDatesMap,
  setHourStatusInMap,
  sortedDaysOfWeek,
} from '@/lib/availabilityUtils';
import { parseScheduleSlots } from '@/lib/availabilityService';

/** Shades for slots from fewest to most free players, listed in full so Tailwind finds every class. */
const availabilityShades = [
  'bg-primary/40',
  'bg-primary/50',
  'bg-primary/60',
  'bg-primary/70',
  'bg-primary/80',
];

/** Builds the hour-by-day map of which players are free in the given week and time zone. */
export function buildTeamAvailabilityMap(
  playerSchedules: PlayerSchedule[],
  timeZoneId: string,
  dayOfWeekToDatesMap: DayOfWeekToDatesMap,
  hoursInDay: HourOfDay[]
): AvailabilityMap {
  const map = createEmptyAvailability(hoursInDay);
  playerSchedules.forEach((playerSchedule) => {
    const playerName = playerSchedule.playerName;
    const timeOffsForPlayer = playerSchedule.availability.timeOffs;
    const parsedSlots = parseScheduleSlots(
      playerSchedule.availability.weeklyAvailabilitySlots,
      dayOfWeekToDatesMap,
      timeZoneId
    );
    sortedDaysOfWeek.forEach((dayOfWeek) => {
      const availabilitySlotsForDayOfWeek = parsedSlots.filter(
        (slot) => slot.dayOfWeek === dayOfWeek
      );
      availabilitySlotsForDayOfWeek.forEach((slot) => {
        setHourStatusInMap(
          map,
          timeZoneId,
          dayOfWeek,
          dayOfWeekToDatesMap,
          slot,
          timeOffsForPlayer,
          hoursInDay,
          true,
          playerName
        );
      });
    });
  });
  return map;
}

/** Whether a slot is highlighted: anyone is free, or when filtering, every selected player is free. */
export function isSlotShown(
  playerHourStatus: PlayerHourStatus,
  selectedPlayers: string[]
): boolean {
  if (!playerHourStatus.isAvailable) return false;
  if (selectedPlayers.length === 0) return true;
  return selectedPlayers.every((playerName) =>
    playerHourStatus.availablePlayers.has(playerName)
  );
}

/** Counts the free players a slot represents: only the selected ones when filtering, otherwise everyone. */
export function countShownPlayers(
  playerHourStatus: PlayerHourStatus,
  selectedPlayers: string[]
): number {
  if (selectedPlayers.length === 0) {
    return playerHourStatus.availablePlayers.size;
  }
  return selectedPlayers.filter((playerName) =>
    playerHourStatus.availablePlayers.has(playerName)
  ).length;
}

/** The background shade for a slot, darker as a larger share of the players are free. */
export function getAvailabilityShade(
  availablePlayerCount: number,
  totalPlayerCount: number
): string {
  if (totalPlayerCount === 0) return availabilityShades[0];
  const ratio = availablePlayerCount / totalPlayerCount;
  const index = Math.ceil(ratio * availabilityShades.length) - 1;
  const clampedIndex = Math.min(
    Math.max(index, 0),
    availabilityShades.length - 1
  );
  return availabilityShades[clampedIndex];
}

export type CurrentWeekTeamAvailability = {
  weekStart: Temporal.ZonedDateTime;
  dayOfWeekToDatesMap: DayOfWeekToDatesMap;
  availabilityMap: AvailabilityMap;
  shownHours: HourOfDay[];
};

/** The team's availability for the current week in the given time zone, with the hours that have a shown slot. */
export function getCurrentWeekTeamAvailability(
  confirmedSchedules: PlayerSchedule[],
  timeZoneId: string,
  selectedPlayers: string[]
): CurrentWeekTeamAvailability {
  const weekStart = getCurrentWeekStart(timeZoneId);
  const dayOfWeekToDatesMap = getDayOfWeekToDatesMap(timeZoneId, weekStart);
  const availabilityMap = buildTeamAvailabilityMap(
    confirmedSchedules,
    timeZoneId,
    dayOfWeekToDatesMap,
    createHoursInDayArray()
  );
  const shownHours = getShownHourRange(availabilityMap, selectedPlayers);
  return { weekStart, dayOfWeekToDatesMap, availabilityMap, shownHours };
}

/** The hours from the first to the last one with a shown slot, or none when no slot is shown. */
export function getShownHourRange(
  availabilityMap: AvailabilityMap,
  selectedPlayers: string[]
): HourOfDay[] {
  const hours = Array.from(availabilityMap.keys());
  const hourHasShownSlot = (hourOfDay: HourOfDay) => {
    const statusesByDay = Array.from(availabilityMap.get(hourOfDay)!.values());
    return statusesByDay.some((status) => isSlotShown(status, selectedPlayers));
  };
  const firstShownIndex = hours.findIndex(hourHasShownSlot);
  if (firstShownIndex === -1) return [];
  const lastShownIndex = hours.findLastIndex(hourHasShownSlot);
  return hours.slice(firstShownIndex, lastShownIndex + 1);
}
