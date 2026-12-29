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
          availability: {
            weeklyAvailabilitySlots: [{}],
            timeOffs: [],
            confirmedAt: new Date().toISOString(),
          },
        },
      ],
    },
    isLoading: false,
  } as never);
});

describe('FranchiseScheduleCard', () => {
  it("shows a tab for every franchise team, including the player's own, in order", () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    const tabNames = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabNames).toEqual(['ML', 'CL', 'PL(your team)']);
  });

  it("opens on the player's own team", () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    expect(screen.getByRole('tab', { name: /your team/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('PL Spectre - Schedule')).toBeInTheDocument();
    expect(useTeamScheduleMock).toHaveBeenLastCalledWith('team-own');
  });

  it("shows the chosen tab's schedule and names its team in the title", () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'ML' }));

    expect(screen.getByText('ML Spectre - Schedule')).toBeInTheDocument();
    expect(useTeamScheduleMock).toHaveBeenLastCalledWith('team-ml');
  });

  it('renders nothing when the franchise has no teams', () => {
    useTeamsMock.mockReturnValue({
      franchiseTeams: [],
      isLoading: false,
    } as never);

    const { container } = render(
      <FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('clears the player filter when switching teams', () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Filter players' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alice' }));
    expect(screen.getByText('selected players: 1')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'CL' }));

    expect(screen.getByText('selected players: 0')).toBeInTheDocument();
  });
});
