import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import PlayerFilterPopover from './playerFilterPopover';
import { PlayerSchedule } from '@/types/ScheduleTypes';

const leagueTimeZoneId = 'America/New_York';
const confirmedNow = new Date().toISOString();

/** Builds a player schedule with the given number of weekly slots, confirmed this week unless told otherwise. */
function playerSchedule(
  playerName: string,
  slotCount: number,
  confirmedAt: string | null = confirmedNow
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
        timeZoneId: 'America/New_York',
      })),
      timeOffs: [],
      confirmedAt,
    },
  };
}

const playerSchedules = [
  playerSchedule('Alice', 1),
  playerSchedule('Bob', 1),
  playerSchedule('Evan', 1, null),
  playerSchedule('Dana', 0),
];

/** Holds the selection in state so the popover re-renders like it does inside a card. */
function StatefulPopover({ initialSelection }: { initialSelection: string[] }) {
  const [selectedPlayers, setSelectedPlayers] = useState(initialSelection);
  return (
    <PlayerFilterPopover
      playerSchedules={playerSchedules}
      leagueTimeZoneId={leagueTimeZoneId}
      selectedPlayers={selectedPlayers}
      setSelectedPlayers={setSelectedPlayers}
    />
  );
}

/** Renders the popover with the given selection and opens it. */
function renderOpenPopover(initialSelection: string[] = []) {
  render(<StatefulPopover initialSelection={initialSelection} />);
  fireEvent.click(filterButton());
}

function filterButton() {
  return screen.getByRole('button', { name: 'Filter players' });
}

function playerCheckbox(playerName: string) {
  return screen.getByRole('checkbox', { name: playerName });
}

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('PlayerFilterPopover', () => {
  describe('filter button', () => {
    it('shows no count when no players are selected', () => {
      render(<StatefulPopover initialSelection={[]} />);

      expect(filterButton()).toHaveTextContent('');
    });

    it('shows the number of selected players when filtering', () => {
      render(<StatefulPopover initialSelection={['Alice', 'Bob']} />);

      expect(filterButton()).toHaveTextContent('2');
    });
  });

  describe('player options', () => {
    it('starts with every player unchecked', () => {
      renderOpenPopover();

      expect(playerCheckbox('Alice')).not.toBeChecked();
      expect(playerCheckbox('Bob')).not.toBeChecked();
    });

    it('checks and unchecks a player', () => {
      renderOpenPopover();

      fireEvent.click(playerCheckbox('Alice'));
      expect(playerCheckbox('Alice')).toBeChecked();
      expect(filterButton()).toHaveTextContent('1');

      fireEvent.click(playerCheckbox('Alice'));
      expect(playerCheckbox('Alice')).not.toBeChecked();
      expect(filterButton()).toHaveTextContent('');
    });

    it('toggles a player when their name is clicked', () => {
      renderOpenPopover();

      fireEvent.click(screen.getByText('Bob'));

      expect(playerCheckbox('Bob')).toBeChecked();
    });

    it('lists players without a schedule instead of offering them as options', () => {
      renderOpenPopover();

      expect(
        screen.queryByRole('checkbox', { name: 'Dana' })
      ).not.toBeInTheDocument();
      expect(screen.getByText('No schedule set for:')).toBeInTheDocument();
      expect(screen.getByText('Dana')).toBeInTheDocument();
    });

    it('lists players who have not confirmed this week instead of offering them as options', () => {
      renderOpenPopover();

      expect(
        screen.queryByRole('checkbox', { name: 'Evan' })
      ).not.toBeInTheDocument();
      expect(screen.getByText('Unconfirmed:')).toBeInTheDocument();
      expect(screen.getByText('Evan')).toBeInTheDocument();
    });
  });

  describe('Select all', () => {
    it('selects every player with a schedule', () => {
      renderOpenPopover(['Alice']);

      fireEvent.click(screen.getByRole('button', { name: 'Select all' }));

      expect(playerCheckbox('Alice')).toBeChecked();
      expect(playerCheckbox('Bob')).toBeChecked();
      expect(filterButton()).toHaveTextContent('2');
    });

    it('is disabled when every player is already selected', () => {
      renderOpenPopover(['Alice', 'Bob']);

      expect(screen.getByRole('button', { name: 'Select all' })).toBeDisabled();
    });
  });

  describe('Clear', () => {
    it('unselects every player', () => {
      renderOpenPopover(['Alice', 'Bob']);

      fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

      expect(playerCheckbox('Alice')).not.toBeChecked();
      expect(playerCheckbox('Bob')).not.toBeChecked();
      expect(filterButton()).toHaveTextContent('');
    });

    it('is disabled when no players are selected', () => {
      renderOpenPopover();

      expect(screen.getByRole('button', { name: 'Clear' })).toBeDisabled();
    });
  });
});
