import {
  createEmptyAvailability,
  createHoursInDayArray,
  getCurrentWeekStart,
} from '@/lib/availabilityUtils';
import {
  countShownPlayers,
  getAvailabilityShade,
  getCurrentWeekTeamAvailability,
  getShownHourRange,
  isSlotShown,
} from '@/lib/teamAvailability';
import {
  AvailabilityMap,
  PlayerHourStatus,
  PlayerSchedule,
} from '@/types/ScheduleTypes';

/** Builds a slot status for the given free players. */
function slotStatus(freePlayers: string[]): PlayerHourStatus {
  return {
    isAvailable: freePlayers.length > 0,
    isTimeOff: false,
    availablePlayers: new Set(freePlayers),
  };
}

/** Builds a map with the given players free on Monday at each of the given hours. */
function mapWithMondayHours(
  freePlayersByHour: Record<number, string[]>
): AvailabilityMap {
  const map = createEmptyAvailability(createHoursInDayArray());
  map.forEach((statusesByDay, hourOfDay) => {
    const freePlayers = freePlayersByHour[hourOfDay.hour];
    if (freePlayers) statusesByDay.set('Mon', slotStatus(freePlayers));
  });
  return map;
}

describe('isSlotShown', () => {
  it('shows any free slot when no players are selected', () => {
    expect(isSlotShown(slotStatus(['Alice']), [])).toBe(true);
  });

  it('shows a slot only when every selected player is free', () => {
    expect(isSlotShown(slotStatus(['Alice']), ['Alice', 'Bob'])).toBe(false);
    expect(isSlotShown(slotStatus(['Alice', 'Bob']), ['Alice', 'Bob'])).toBe(
      true
    );
  });
});

describe('countShownPlayers', () => {
  it('counts only the selected players when filtering', () => {
    const status = slotStatus(['Alice', 'Bob', 'Cara']);
    expect(countShownPlayers(status, [])).toBe(3);
    expect(countShownPlayers(status, ['Alice'])).toBe(1);
  });
});

describe('getAvailabilityShade', () => {
  it('goes from the lightest shade to the darkest as more players are free', () => {
    expect(getAvailabilityShade(1, 5)).toBe('bg-primary/40');
    expect(getAvailabilityShade(5, 5)).toBe('bg-primary/80');
  });

  it('uses the lightest shade when there are no players', () => {
    expect(getAvailabilityShade(0, 0)).toBe('bg-primary/40');
  });
});

describe('getShownHourRange', () => {
  it('spans from the first to the last hour with a shown slot', () => {
    const map = mapWithMondayHours({ 18: ['Alice'], 21: ['Bob'] });

    const shownHours = getShownHourRange(map, []);

    expect(shownHours.map((hourOfDay) => hourOfDay.hour)).toEqual([
      18, 19, 20, 21,
    ]);
  });

  it('skips hours where the selected players are not all free', () => {
    const map = mapWithMondayHours({ 18: ['Alice'], 21: ['Alice', 'Bob'] });

    const shownHours = getShownHourRange(map, ['Alice', 'Bob']);

    expect(shownHours.map((hourOfDay) => hourOfDay.hour)).toEqual([21]);
  });

  it('is empty when no slot is shown', () => {
    expect(getShownHourRange(mapWithMondayHours({}), [])).toEqual([]);
  });
});

describe('getCurrentWeekTeamAvailability', () => {
  const timeZoneId = 'America/New_York';
  const alice: PlayerSchedule = {
    playerId: 1,
    playerName: 'Alice',
    availability: {
      weeklyAvailabilitySlots: [
        {
          id: 'alice-slot',
          userId: 'alice-user',
          dayOfWeek: 'Mon',
          startTime: '18:00:00',
          endTime: '20:00:00',
          timeZoneId,
        },
      ],
      timeOffs: [],
      confirmedAt: new Date().toISOString(),
    },
  };

  it("uses the current week and the hours of the players' availability", () => {
    const { weekStart, shownHours } = getCurrentWeekTeamAvailability(
      [alice],
      timeZoneId,
      []
    );

    expect(weekStart.equals(getCurrentWeekStart(timeZoneId))).toBe(true);
    expect(shownHours.map((hourOfDay) => hourOfDay.hour)).toEqual([18, 19, 20]);
  });

  it('shows no hours when nobody has confirmed', () => {
    expect(
      getCurrentWeekTeamAvailability([], timeZoneId, []).shownHours
    ).toEqual([]);
  });
});
