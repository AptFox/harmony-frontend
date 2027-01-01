import { Temporal } from '@js-temporal/polyfill';
import {
  createHoursInDayArray,
  formatDateToCurrentLocale,
  formatWeekRange,
  getCurrentWeekStart,
  getEndHourForStart,
  isConfirmedThisWeek,
  getPossibleEndTimes,
  getPossibleStartTimes,
  splitSchedulesByConfirmation,
} from './availabilityUtils';
import { PlayerSchedule } from '@/types/ScheduleTypes';

const hoursInDay = createHoursInDayArray();

describe('isConfirmedThisWeek', () => {
  const leagueTimeZoneId = 'America/New_York';
  const leagueWeekStart = getCurrentWeekStart(leagueTimeZoneId).toInstant();

  it('is false when the schedule was never confirmed', () => {
    expect(isConfirmedThisWeek(null, leagueTimeZoneId)).toBe(false);
    expect(isConfirmedThisWeek(undefined, leagueTimeZoneId)).toBe(false);
  });

  it("is false when confirmed before Monday midnight in the league's time zone", () => {
    const justBeforeWeekStart = leagueWeekStart.subtract({ minutes: 1 });

    expect(
      isConfirmedThisWeek(justBeforeWeekStart.toString(), leagueTimeZoneId)
    ).toBe(false);
  });

  it("is true when confirmed at or after Monday midnight in the league's time zone", () => {
    expect(
      isConfirmedThisWeek(leagueWeekStart.toString(), leagueTimeZoneId)
    ).toBe(true);
  });
});

describe('splitSchedulesByConfirmation', () => {
  const leagueTimeZoneId = 'America/New_York';
  const confirmedNow = new Date().toISOString();
  const confirmedLastWeek = getCurrentWeekStart(leagueTimeZoneId)
    .subtract({ days: 1 })
    .toInstant()
    .toString();

  /** Builds a player schedule with the given number of weekly slots and confirmation time. */
  function playerSchedule(
    playerName: string,
    slotCount: number,
    confirmedAt: string | null
  ): PlayerSchedule {
    return {
      playerId: 1,
      playerName,
      availability: {
        weeklyAvailabilitySlots: Array.from({ length: slotCount }, (_, i) => ({
          id: `${playerName}-slot-${i}`,
          userId: `${playerName}-user`,
          dayOfWeek: 'Mon',
          startTime: '18:00:00',
          endTime: '22:00:00',
          timeZoneId: leagueTimeZoneId,
        })),
        timeOffs: [],
        confirmedAt,
      },
    };
  }

  /** Lists the player names in each group, to compare them easily. */
  function namesByGroup(playerSchedules: PlayerSchedule[] | undefined) {
    const { confirmed, unconfirmed } = splitSchedulesByConfirmation(
      playerSchedules,
      leagueTimeZoneId
    );
    return {
      confirmed: confirmed.map((schedule) => schedule.playerName),
      unconfirmed: unconfirmed.map((schedule) => schedule.playerName),
    };
  }

  it('splits players with a schedule by whether they confirmed this week', () => {
    const playerSchedules = [
      playerSchedule('Alice', 1, confirmedNow),
      playerSchedule('Bob', 1, confirmedLastWeek),
      playerSchedule('Cara', 1, null),
    ];

    expect(namesByGroup(playerSchedules)).toEqual({
      confirmed: ['Alice'],
      unconfirmed: ['Bob', 'Cara'],
    });
  });

  it('leaves out players without a schedule from both groups', () => {
    const playerSchedules = [
      playerSchedule('Dana', 0, confirmedNow),
      playerSchedule('Evan', 0, null),
    ];

    expect(namesByGroup(playerSchedules)).toEqual({
      confirmed: [],
      unconfirmed: [],
    });
  });

  it('returns empty groups while the schedules are loading', () => {
    expect(namesByGroup(undefined)).toEqual({ confirmed: [], unconfirmed: [] });
  });
});

describe('formatWeekRange', () => {
  it('names the first and last day of the week', () => {
    const monday = Temporal.ZonedDateTime.from('2027-01-04T00:00[Asia/Tokyo]');

    expect(formatWeekRange(monday, 'en-US')).toMatch(/^Jan 4\s–\s10$/);
  });

  it('names both months when the week crosses a month', () => {
    const monday = Temporal.ZonedDateTime.from(
      '2027-03-29T00:00[America/Los_Angeles]'
    );

    expect(formatWeekRange(monday, 'en-US')).toMatch(/^Mar 29\s–\sApr 4$/);
  });
});

describe('formatDateToCurrentLocale', () => {
  it("formats the date in its own time zone, not the viewer's", () => {
    const tokyoMonday = Temporal.ZonedDateTime.from(
      '2027-01-04T00:00[Asia/Tokyo]'
    );

    expect(
      formatDateToCurrentLocale(tokyoMonday, 'en-US', { day: 'numeric' })
    ).toBe('4');
  });
});

describe('getEndHourForStart', () => {
  it('keeps the end hour when it is still after the start hour', () => {
    expect(getEndHourForStart(18, 22)).toBe(22);
    expect(getEndHourForStart(0, 24)).toBe(24);
  });

  it('moves the end hour to one hour after the start when they are equal', () => {
    expect(getEndHourForStart(22, 22)).toBe(23);
  });

  it('moves the end hour to one hour after the start when the start passes it', () => {
    expect(getEndHourForStart(20, 18)).toBe(21);
  });

  it('moves the end hour to end of day when starting at 11p', () => {
    expect(getEndHourForStart(23, 20)).toBe(24);
  });
});

describe('getPossibleStartTimes', () => {
  it('returns every hour except end of day', () => {
    const startHours = getPossibleStartTimes(hoursInDay).map((h) => h.hour);
    expect(startHours).toHaveLength(24);
    expect(startHours).not.toContain(24);
  });
});

describe('getPossibleEndTimes', () => {
  it('returns only the hours after the start hour', () => {
    const endHours = getPossibleEndTimes('20', hoursInDay).map((h) => h.hour);
    expect(endHours).toEqual([21, 22, 23, 24]);
  });

  it('always leaves at least end of day for the latest start hour', () => {
    const endHours = getPossibleEndTimes('23', hoursInDay).map((h) => h.hour);
    expect(endHours).toEqual([24]);
  });
});
