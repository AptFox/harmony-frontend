import { fireEvent, render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import FranchiseScheduleCard from './franchiseScheduleCard';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { Team } from '@/types/OrganizationTypes';

jest.mock('@/hooks/usePlayer');
jest.mock('@/hooks/useTeams');
jest.mock('@/hooks/useTeamSchedule');
jest.mock('@/components/dashboard/teamScheduleTable', () => ({
  __esModule: true,
  default: ({ selectedPlayers }: { selectedPlayers: string[] }) => (
    <div>selected players: {selectedPlayers.length}</div>
  ),
}));
jest.mock('@/components/dashboard/timeZoneSelect', () => ({
  __esModule: true,
  default: () => null,
}));

const usePlayerMock = mocked(usePlayer);
const useTeamsMock = mocked(useTeams);
const useTeamScheduleMock = mocked(useTeamSchedule);

/** Builds a franchise team with the given skill group acronym. */
function franchiseTeam(id: string, acronym: string): Team {
  return {
    id,
    name: `${acronym} Spectre`,
    skillGroup: { acronym },
    franchise: { id: 'franchise-1' },
  } as Team;
}

const playerTeam = franchiseTeam('team-own', 'PL');
const masterTeam = franchiseTeam('team-ml', 'ML');
const championTeam = franchiseTeam('team-cl', 'CL');

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

beforeEach(() => {
  usePlayerMock.mockReturnValue({
    player: { team: playerTeam },
    isLoading: false,
  } as never);
  useTeamsMock.mockReturnValue({
    franchiseTeams: [masterTeam, championTeam, playerTeam],
    isLoading: false,
  } as never);
  useTeamScheduleMock.mockReturnValue({
    teamSchedule: {
      playerSchedules: [
        {
          playerName: 'Alice',
          availability: { weeklyAvailabilitySlots: [{}], timeOffs: [] },
        },
      ],
    },
    isLoading: false,
  } as never);
});

describe('FranchiseScheduleCard', () => {
  it('clears the player filter when switching teams', () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter players' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alice' }));
    expect(screen.getByText('selected players: 1')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'CL' }));

    expect(screen.getByText('selected players: 0')).toBeInTheDocument();
  });
});
