import { fireEvent, render, screen, within } from '@testing-library/react';
import { mocked } from 'jest-mock';
import TeamScheduleTable from './teamScheduleTable';
import { useUser } from '@/contexts';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { PlayerSchedule } from '@/types/ScheduleTypes';
import { Team } from '@/types/OrganizationTypes';
import {
  formatWeekRange,
  getWeekStart,
  MAX_WEEKS_AHEAD,
} from '@/lib/availabilityUtils';

jest.mock('@/contexts', () => ({
  useUser: jest.fn(),
}));
jest.mock('@/hooks/useTeamSchedule');

const useUserMock = mocked(useUser);
const useTeamScheduleMock = mocked(useTeamSchedule);
const timeZoneId = Intl.DateTimeFormat().resolvedOptions().timeZone;
const team = { id: 'team-1' } as Team;
const mondayColumnIndex = 1;

/** Builds a player schedule with one weekly slot in the local time zone. */
function playerSchedule(
  playerName: string,
  dayOfWeek: string,
  startTime: string,
  endTime: string
): PlayerSchedule {
  return {
    playerId: 1,
    playerName,
    availability: {
      weeklyAvailabilitySlots: [
        {
          id: `${playerName}-slot`,
          userId: `${playerName}-user`,
          dayOfWeek,
          startTime,
          endTime,
          timeZoneId,
        },
      ],
      timeOffs: [],
    },
  };
}

const alice = playerSchedule('Alice', 'Mon', '18:00:00', '22:00:00');
const bob = playerSchedule('Bob', 'Mon', '20:00:00', '23:00:00');
const cara = playerSchedule('Cara', 'Tue', '18:00:00', '20:00:00');

/** Renders the table for Alice, Bob and Cara with the given players selected. */
function renderTable(selectedPlayers: string[]) {
  useUserMock.mockReturnValue({ user: { twelveHourClock: false } } as never);
  useTeamScheduleMock.mockReturnValue({
    teamSchedule: { playerSchedules: [alice, bob, cara] },
  } as never);

  render(
    <TeamScheduleTable
      team={team}
      selectedTimeZoneId={timeZoneId}
      selectedPlayers={selectedPlayers}
    />
  );
}

/** Finds Monday's cell in the row for the given 24-hour label, e.g. "20h". */
function mondayCell(hourLabel: string) {
  const row = screen
    .getAllByRole('row')
    .find((tableRow) => within(tableRow).queryByText(hourLabel));
  if (!row) throw new Error(`No row for ${hourLabel}`);
  return within(row).getAllByRole('cell')[mondayColumnIndex];
}

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

/** Opens the slot popover in Monday's cell for the given hour and returns it. */
function openMondaySlotPopover(hourLabel: string) {
  fireEvent.click(within(mondayCell(hourLabel)).getByRole('button'));
  return screen.getByRole('dialog');
}

describe('TeamScheduleTable', () => {
  describe('with no players selected', () => {
    it('highlights every hour where anyone is free, counting everyone', () => {
      renderTable([]);

      const eighteen = mondayCell('18h');
      const twenty = mondayCell('20h');
      expect(within(eighteen).getByRole('button')).toHaveTextContent('1');
      expect(within(twenty).getByRole('button')).toHaveTextContent('2');
    });

    it('lists every free player without a backup section', () => {
      renderTable([]);

      const popover = openMondaySlotPopover('20h');

      expect(within(popover).getByText('Alice')).toBeInTheDocument();
      expect(within(popover).getByText('Bob')).toBeInTheDocument();
      expect(within(popover).queryByText('Backup')).not.toBeInTheDocument();
    });
  });

  describe('with players selected', () => {
    it('highlights only hours where all selected players are free', () => {
      renderTable(['Alice', 'Bob']);

      const twenty = mondayCell('20h');
      expect(within(twenty).getByRole('button')).toHaveTextContent('2');
    });

    it('shows a faint count of free selected players for other hours', () => {
      renderTable(['Alice', 'Bob']);

      const eighteen = mondayCell('18h');
      expect(within(eighteen).queryByRole('button')).not.toBeInTheDocument();
      expect(eighteen).toHaveTextContent('1');
    });

    it('counts only selected players in highlighted hours', () => {
      renderTable(['Alice']);

      const twenty = mondayCell('20h');
      expect(within(twenty).getByRole('button')).toHaveTextContent('1');
    });

    it('lists selected players first and other free players under Backup', () => {
      renderTable(['Alice']);

      const popover = openMondaySlotPopover('20h');

      const popoverTextInOrder = within(popover)
        .getAllByText(/^(Alice|Backup|Bob)$/)
        .map((element) => element.textContent);
      expect(popoverTextInOrder).toEqual(['Alice', 'Backup', 'Bob']);
    });

    it('leaves out the Backup section when no one else is free', () => {
      renderTable(['Alice', 'Bob']);

      const popover = openMondaySlotPopover('20h');

      expect(within(popover).queryByText('Backup')).not.toBeInTheDocument();
    });

    it('shows the no overlap overlay when the selection never overlaps', () => {
      renderTable(['Alice', 'Cara']);

      expect(screen.getByText('No overlap')).toBeInTheDocument();
    });

    it('does not show the no overlap overlay when the selection overlaps', () => {
      renderTable(['Alice', 'Bob']);

      expect(screen.queryByText('No overlap')).not.toBeInTheDocument();
    });
  });

  describe('week navigation', () => {
    it('leaves out time off until its week is shown', () => {
      const nextMondayAtTwenty = getWeekStart(timeZoneId, 1).with({ hour: 20 });
      const bobWithTimeOffNextMonday: PlayerSchedule = {
        ...bob,
        availability: {
          ...bob.availability,
          timeOffs: [
            {
              id: 'bob-time-off',
              userId: 'Bob-user',
              playerId: undefined,
              startTime: nextMondayAtTwenty.toInstant().toString(),
              endTime: nextMondayAtTwenty
                .add({ hours: 1 })
                .toInstant()
                .toString(),
              comment: undefined,
            },
          ],
        },
      };
      useUserMock.mockReturnValue({
        user: { twelveHourClock: false },
      } as never);
      useTeamScheduleMock.mockReturnValue({
        teamSchedule: { playerSchedules: [alice, bobWithTimeOffNextMonday] },
      } as never);
      render(
        <TeamScheduleTable
          team={team}
          selectedTimeZoneId={timeZoneId}
          selectedPlayers={[]}
        />
      );
      expect(within(mondayCell('20h')).getByRole('button')).toHaveTextContent(
        '2'
      );

      fireEvent.click(screen.getByRole('button', { name: 'Next week' }));

      expect(within(mondayCell('20h')).getByRole('button')).toHaveTextContent(
        '1'
      );
      const nextWeekRangeWithPlainSpaces = formatWeekRange(
        getWeekStart(timeZoneId, 1)
      ).replace(/\s/g, ' ');
      expect(
        screen.getByText(nextWeekRangeWithPlainSpaces)
      ).toBeInTheDocument();
    });

    it('cannot go back before the current week or past the last week', () => {
      renderTable([]);
      const previousWeekButton = screen.getByRole('button', {
        name: 'Previous week',
      });
      const nextWeekButton = screen.getByRole('button', { name: 'Next week' });

      expect(previousWeekButton).toBeDisabled();
      for (let step = 0; step < MAX_WEEKS_AHEAD; step++) {
        fireEvent.click(nextWeekButton);
      }

      expect(previousWeekButton).toBeEnabled();
      expect(nextWeekButton).toBeDisabled();
    });
  });
});
