import {
  AvailabilityMap,
  HourOfDay,
  PlayerHourStatus,
  PlayerSchedule,
  ScheduleSlotTimes,
  ParsedScheduleSlot,
  TimeOff,
  TimeZone,
  DayOfWeekToDatesMap,
} from '@/types/ScheduleTypes';
import { parseScheduleSlots } from '@/lib/availabilityService';
import { Temporal } from '@js-temporal/polyfill';

export const getCurrentTimeZoneId = (): string =>
  Intl.DateTimeFormat().resolvedOptions().timeZone;
export const getNowInstant = () => Temporal.Now.instant();

export const DAY_ORDER: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};
// daysOfWeek needs to exist in this sort order because Date.getDay() indexes at 0 with 'Sun' as the starting value
export const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const sortedDaysOfWeek = [...daysOfWeek].sort(
  (a, b) => DAY_ORDER[a] - DAY_ORDER[b]
);

// Falls back to the US locale
export const getCurrentUserLocale = (): string => {
  return typeof window !== 'undefined' ? window.navigator.language : 'en-US';
};

/**
 * Converts an IANA timezone string to its current localized abbreviation.
 * Example: "America/New_York" -> "EDT" (in summer) or "EST" (in winter)
 */
export const getFormattedTimeZone = (
  timeZoneId?: string | undefined,
  locale: string = 'en-US'
): string => {
  const timeZone = timeZoneId || getCurrentTimeZoneId();
  return (
    Intl.DateTimeFormat(locale, {
      timeZone: timeZone,
      timeZoneName: 'short',
    })
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value || timeZone
  );
};

/**
 * Returns the current date in the supplied timezone.
 */
export const getCurrentDateInTimeZone = (timeZoneId: string) =>
  Temporal.Now.zonedDateTimeISO(timeZoneId);

export const getTimeZones = (orgTimeZoneId: string | undefined): TimeZone[] => {
  const currentUserTimeZone: TimeZone = {
    displayValue: getFormattedTimeZone(getCurrentTimeZoneId()),
    timeZoneId: getCurrentTimeZoneId(),
  };
  const orgTimeZone: TimeZone | undefined = orgTimeZoneId
    ? {
        displayValue: getFormattedTimeZone(orgTimeZoneId),
        timeZoneId: orgTimeZoneId,
      }
    : undefined;
  const timeZones = [];
  timeZones.push(currentUserTimeZone);
  if (orgTimeZone && orgTimeZone.timeZoneId !== currentUserTimeZone.timeZoneId)
    timeZones.push(orgTimeZone);
  return timeZones;
};

export const formatDateToCurrentLocale = (
  zdt: Temporal.ZonedDateTime | undefined,
  locale: string = getCurrentUserLocale(),
  options: Intl.DateTimeFormatOptions = {
    month: '2-digit',
    day: '2-digit',
  }
) => {
  const dateToUse = zdt ? new Date(zdt.epochMilliseconds) : zdt;
  const formatter = new Intl.DateTimeFormat(locale, {
    timeZone: zdt?.timeZoneId,
    ...options,
  });

  return formatter.format(dateToUse);
};

export function createHoursInDayArray(): HourOfDay[] {
  const hoursInDayArr = Array.from({ length: 24 }, (_, i): HourOfDay => {
    const hourString = i < 10 ? `0${i}` : `${i}`;
    const absHourStr = `${hourString}h`;
    const ampm = i < 12 ? 'a' : 'p';
    let twelveHour = i > 12 ? i % 12 : i;
    if (twelveHour === 0) twelveHour = 12;
    const twelveHourStr = `${twelveHour}${ampm}`;
    return { absHourStr, twelveHourStr, hour: i };
  });

  hoursInDayArr.push({ absHourStr: '24h', twelveHourStr: '12a', hour: 24 });
  return hoursInDayArr;
}

export function getSelectedHourOfDay(
  selectedTime: string | undefined,
  hoursInDay: HourOfDay[]
): HourOfDay {
  if (selectedTime === undefined || selectedTime === '') return hoursInDay[0];
  const hod = hoursInDay.find((hour) => hour.hour.toString() === selectedTime);
  if (hod === undefined)
    throw Error(`No hour of day matches selection: ${selectedTime}`);
  return hod;
}

export function getPossibleEndTimes(
  selectedStartTime: string | undefined,
  hoursInDay: HourOfDay[]
): HourOfDay[] {
  const selectedHourOfDay = getSelectedHourOfDay(selectedStartTime, hoursInDay);
  const compareValue = selectedHourOfDay.hour;
  return hoursInDay.filter((hour) => hour.hour > compareValue);
}

/** Keeps the end hour when it is still after the new start hour, otherwise moves it to one hour after the start. */
export function getEndHourForStart(
  startHour: number,
  currentEndHour: number
): number {
  if (currentEndHour > startHour) return currentEndHour;
  return startHour + 1;
}

export function getPossibleStartTimes(hoursInDay: HourOfDay[]): HourOfDay[] {
  return hoursInDay.filter((hod) => hod.hour !== 24);
}

export const convertDateToDayOfWeek = (zdt: Temporal.ZonedDateTime): string => {
  return daysOfWeek[zdt.dayOfWeek % 7];
};

export const getDayCurrentDayOfWeekStr = (timeZoneId: string) => {
  const now = Temporal.Now.zonedDateTimeISO(timeZoneId);
  return convertDateToDayOfWeek(now);
};

export function getCurrentWeekStart(
  viewerTimeZoneId: string
): Temporal.ZonedDateTime {
  const now = Temporal.Now.zonedDateTimeISO(viewerTimeZoneId).startOfDay();
  const daysSinceMonday = now.dayOfWeek - 1; // Monday = 1
  return now.subtract({ days: daysSinceMonday });
}

/** Whether a schedule confirmation falls on or after this week's Monday at midnight in the league's time zone. */
export function isConfirmedThisWeek(
  confirmedAt: string | null | undefined,
  leagueTimeZoneId: string
): boolean {
  if (!confirmedAt) return false;
  const confirmedInstant = Temporal.Instant.from(confirmedAt);
  const weekStartInstant = getCurrentWeekStart(leagueTimeZoneId).toInstant();
  return Temporal.Instant.compare(confirmedInstant, weekStartInstant) >= 0;
}

/** Splits the players who have a weekly schedule into those who confirmed it this week and those who haven't. */
export function splitSchedulesByConfirmation(
  playerSchedules: PlayerSchedule[] | undefined,
  leagueTimeZoneId: string
): { confirmed: PlayerSchedule[]; unconfirmed: PlayerSchedule[] } {
  const schedulesWithSlots = (playerSchedules ?? []).filter(
    (schedule) => schedule.availability.weeklyAvailabilitySlots.length > 0
  );
  const isConfirmed = (schedule: PlayerSchedule) =>
    isConfirmedThisWeek(schedule.availability.confirmedAt, leagueTimeZoneId);
  return {
    confirmed: schedulesWithSlots.filter(isConfirmed),
    unconfirmed: schedulesWithSlots.filter(
      (schedule) => !isConfirmed(schedule)
    ),
  };
}

/** How many weeks past the current one the schedule tables can show. */
export const MAX_WEEKS_AHEAD = 3;

/** The Monday that starts the week `weeksAhead` weeks after the current one, in the viewer's time zone. */
export function getWeekStart(
  viewerTimeZoneId: string,
  weeksAhead: number
): Temporal.ZonedDateTime {
  return getCurrentWeekStart(viewerTimeZoneId).add({ weeks: weeksAhead });
}

/** Formats the week starting on `weekStart` as a short date range in that date's time zone, e.g. "Dec 28 – Jan 3". */
export function formatWeekRange(
  weekStart: Temporal.ZonedDateTime,
  locale: string = getCurrentUserLocale()
): string {
  const weekEnd = weekStart.add({ days: 6 });
  const formatter = new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    timeZone: weekStart.timeZoneId,
  });
  return formatter.formatRange(
    new Date(weekStart.epochMilliseconds),
    new Date(weekEnd.epochMilliseconds)
  );
}

export function getDayOfWeekToDatesMap(
  timeZoneId: string,
  referenceDate: Temporal.ZonedDateTime
): DayOfWeekToDatesMap {
  const startOfWeek = referenceDate.withTimeZone(timeZoneId);

  const map = new Map<string, Temporal.ZonedDateTime>();

  for (let i = 0; i < 7; i++) {
    const dateForDay = startOfWeek.add({ days: i });
    const dayOfWeek = convertDateToDayOfWeek(dateForDay);
    map.set(dayOfWeek, dateForDay);
  }

  return map;
}

export function createEmptyAvailability(
  hoursInDay: HourOfDay[]
): AvailabilityMap {
  // TODO: consider setting dates for each cell here based on selectedTimeZoneId
  const map = new Map<HourOfDay, Map<string, PlayerHourStatus>>();
  hoursInDay.forEach((hourOfDay) => {
    const availableDaysMap =
      map.get(hourOfDay) || new Map<string, PlayerHourStatus>();
    sortedDaysOfWeek.forEach((day) => {
      availableDaysMap.set(day, {
        isAvailable: false,
        isTimeOff: false,
        availablePlayers: new Set<string>(),
      });
    });
    map.set(hourOfDay, availableDaysMap);
  });
  return map;
}

export function getAvailability(
  timeZoneId: string,
  hoursInDay: HourOfDay[],
  scheduleSlots: ScheduleSlotTimes[] | undefined,
  timeOffSlots: TimeOff[] | undefined,
  submittedScheduleMatchesCurrentTimeZone: boolean,
  dayOfWeekToDatesMap: DayOfWeekToDatesMap
): AvailabilityMap {
  const map = createEmptyAvailability(hoursInDay);
  if (!scheduleSlots) return map;
  const parsedSlots = parseScheduleSlots(
    scheduleSlots,
    dayOfWeekToDatesMap,
    timeZoneId
  );
  if (submittedScheduleMatchesCurrentTimeZone) {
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
          timeOffSlots,
          hoursInDay
        );
      });
    });
  }
  return map;
}

export function isWithinZonedInterval(
  value: Temporal.ZonedDateTime,
  start: Temporal.ZonedDateTime,
  end: Temporal.ZonedDateTime
): boolean {
  return (
    Temporal.ZonedDateTime.compare(value, start) >= 0 &&
    Temporal.ZonedDateTime.compare(value, end) <= 0
  );
}

export function isWithinInstantInterval(
  value: Temporal.Instant,
  start: Temporal.Instant,
  end: Temporal.Instant
): boolean {
  return (
    Temporal.Instant.compare(value, start) >= 0 &&
    Temporal.Instant.compare(value, end) <= 0
  );
}

export function filterToHoursAvailable(
  timeZoneId: string,
  slot: ParsedScheduleSlot,
  hoursInDay: HourOfDay[],
  targetDate: Temporal.ZonedDateTime
): HourOfDay[] {
  const { startTimeInTargetTz, endTimeInTargetTz } = slot;

  const dayStart = targetDate.withTimeZone(timeZoneId).startOfDay();

  return hoursInDay.filter(({ hour }) => {
    const hourZdt = dayStart.add({ hours: hour });

    return isWithinZonedInterval(
      hourZdt,
      startTimeInTargetTz,
      endTimeInTargetTz
    );
  });
}

export function setHourStatusInMap(
  map: AvailabilityMap,
  timeZoneId: string,
  dayOfWeek: string,
  dayOfWeekToDatesMap: DayOfWeekToDatesMap,
  slot: ParsedScheduleSlot,
  timeOffs: TimeOff[] | undefined,
  hoursInDay: HourOfDay[],
  isTeamScheduleTable: boolean = false,
  currentPlayerName: string | undefined = undefined
) {
  const targetDate = dayOfWeekToDatesMap.get(dayOfWeek);
  if (!targetDate) return;
  const hoursAvailable = filterToHoursAvailable(
    timeZoneId,
    slot,
    hoursInDay,
    targetDate
  );

  hoursAvailable.forEach((hourOfDay) => {
    const hourStatus = map.get(hourOfDay)?.get(dayOfWeek) || {
      isAvailable: false,
      isTimeOff: false,
      availablePlayers: new Set<string>(),
    };
    const isTimeOff = isTimeOffFn(
      timeOffs,
      dayOfWeekToDatesMap,
      dayOfWeek,
      hourOfDay
    );
    if (isTeamScheduleTable && isTimeOff) return;
    hourStatus.isTimeOff = isTimeOff;
    hourStatus.isAvailable = !isTimeOff;
    if (currentPlayerName) hourStatus.availablePlayers.add(currentPlayerName);
    map.get(hourOfDay)?.set(dayOfWeek, hourStatus);
  });
}

export function isTimeOffFn(
  timeOffSlots: TimeOff[] | undefined,
  dayOfWeekToDatesMap: DayOfWeekToDatesMap,
  day: string,
  hourOfDay: HourOfDay
): boolean {
  if (timeOffSlots === undefined) return false;

  const dayDate = dayOfWeekToDatesMap.get(day);
  if (!dayDate) return false;

  const hourToCompare = dayDate.with({
    hour: hourOfDay.hour,
    minute: 0,
    second: 0,
    millisecond: 0,
  });

  const hourInstant = hourToCompare.toInstant();

  return timeOffSlots.some((timeOff) => {
    const start = Temporal.Instant.from(timeOff.startTime);
    const end = Temporal.Instant.from(timeOff.endTime);
    return isWithinInstantInterval(hourInstant, start, end);
  });
}
