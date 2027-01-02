import { fireEvent, render, screen, within } from '@testing-library/react';
import { mocked } from 'jest-mock';
import TeamScheduleTable from './teamScheduleTable';
import { useUser } from '@/contexts';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { useWeekNavigation } from '@/hooks/useWeekNavigation';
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

const confirmedNow = new Date().toISOString();

/** Builds a player schedule with one weekly slot in the local time zone, confirmed this week unless told otherwise. */
function playerSchedule(
  playerName: string,
  dayOfWeek: string,
  startTime: string,
  endTime: string,
  confirmedAt: string | null = confirmedNow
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
      confirmedAt,
    },
  };
}

const alice = playerSchedule('Alice', 'Mon', '18:00:00', '22:00:00');
const bob = playerSchedule('Bob', 'Mon', '20:00:00', '23:00:00');
const cara = playerSchedule('Cara', 'Tue', '18:00:00', '20:00:00');

/** The table with its week navigation owned here, as FranchiseScheduleCard owns it in the app. */
function TeamScheduleTableWithWeekNavigation({
  selectedPlayers,
}: {
  selectedPlayers: string[];
}) {
  const weekNavigation = useWeekNavigation(timeZoneId);
  return (
    <TeamScheduleTable
      team={team}
      selectedTimeZoneId={timeZoneId}
      leagueTimeZoneId={timeZoneId}
      selectedPlayers={selectedPlayers}
      weekNavigation={weekNavigation}
    />
  );
}

/** Renders the table for the given players, Alice, Bob and Cara by default, with the given players selected. */
function renderTable(
  selectedPlayers: string[],
  playerSchedules: PlayerSchedule[] = [alice, bob, cara]
) {
  useUserMock.mockReturnValue({ user: { twelveHourClock: false } } as never);
  useTeamScheduleMock.mockReturnValue({
    teamSchedule: { playerSchedules },
  } as never);

  render(
    <TeamScheduleTableWithWeekNavigation selectedPlayers={selectedPlayers} />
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

  describe('schedule confirmations', () => {
    const confirmedLastWeek = getWeekStart(timeZoneId, -1)
      .toInstant()
      .toString();
    const bobConfirmedLastWeek = playerSchedule(
      'Bob',
      'Mon',
      '20:00:00',
      '23:00:00',
      confirmedLastWeek
    );
    const caraNeverConfirmed = playerSchedule(
      'Cara',
      'Tue',
      '18:00:00',
      '20:00:00',
      null
    );

    it('leaves out the hours of players who have not confirmed this week', () => {
      renderTable([], [alice, bobConfirmedLastWeek]);

      const popover = openMondaySlotPopover('20h');

      expect(within(mondayCell('20h')).getByRole('button')).toHaveTextContent(
        '1'
      );
      expect(within(popover).getByText('Alice')).toBeInTheDocument();
      expect(within(popover).queryByText('Bob')).not.toBeInTheDocument();
    });

    it('shows the no confirmed schedules overlay when no one has confirmed', () => {
      renderTable([], [bobConfirmedLastWeek, caraNeverConfirmed]);

      expect(screen.getByText('No confirmed schedules')).toBeInTheDocument();
      expect(
        screen.getByText(
          'Players have not confirmed their availability for the current week'
        )
      ).toBeInTheDocument();
    });

    it('does not show the no confirmed schedules overlay when someone has confirmed', () => {
      renderTable([], [alice, bobConfirmedLastWeek]);

      expect(
        screen.queryByText('No confirmed schedules')
      ).not.toBeInTheDocument();
    });

    it('lists unconfirmed players in their own roster section', () => {
      renderTable([], [alice, bobConfirmedLastWeek]);

      fireEvent.click(screen.getByRole('button', { name: 'Team roster' }));
      const roster = screen.getByRole('dialog');

      const rosterTextInOrder = within(roster)
        .getAllByText(/^(Alice|Unconfirmed|Bob)$/)
        .map((element) => element.textContent);
      expect(rosterTextInOrder).toEqual(['Alice', 'Unconfirmed', 'Bob']);
    });

    it('leaves out the unconfirmed roster section when everyone has confirmed', () => {
      renderTable([], [alice, bob]);

      fireEvent.click(screen.getByRole('button', { name: 'Team roster' }));
      const roster = screen.getByRole('dialog');

      expect(within(roster).queryByText('Unconfirmed')).not.toBeInTheDocument();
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
      render(<TeamScheduleTableWithWeekNavigation selectedPlayers={[]} />);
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
