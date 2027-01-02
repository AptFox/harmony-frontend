import { fireEvent, render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import FranchiseScheduleCard from './franchiseScheduleCard';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';
import { Team } from '@/types/OrganizationTypes';
import { WeekNavigation } from '@/hooks/useWeekNavigation';
import { getCurrentWeekTeamAvailability } from '@/lib/teamAvailability';

jest.mock('@/hooks/usePlayer');
jest.mock('@/hooks/useTeams');
jest.mock('@/hooks/useTeamSchedule');
jest.mock('@/components/dashboard/teamScheduleTable', () => ({
  __esModule: true,
  default: ({
    selectedPlayers,
    weekNavigation,
  }: {
    selectedPlayers: string[];
    weekNavigation: WeekNavigation;
  }) => (
    <div>
      <div>selected players: {selectedPlayers.length}</div>
      <div>current week: {weekNavigation.isCurrentWeek ? 'yes' : 'no'}</div>
      <button onClick={weekNavigation.goToNextWeek}>Next week</button>
    </div>
  ),
}));
jest.mock('@/components/dashboard/teamScheduleScreenshotDialog', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/lib/teamAvailability', () => ({
  getCurrentWeekTeamAvailability: jest.fn(),
}));
jest.mock('@/components/dashboard/timeZoneSelect', () => ({
  __esModule: true,
  default: () => null,
}));

const usePlayerMock = mocked(usePlayer);
const useTeamsMock = mocked(useTeams);
const useTeamScheduleMock = mocked(useTeamSchedule);
const getCurrentWeekTeamAvailabilityMock = mocked(
  getCurrentWeekTeamAvailability
);

/** Makes the current week show the given number of hours with availability. */
function mockCurrentWeekShownHourCount(shownHourCount: number) {
  getCurrentWeekTeamAvailabilityMock.mockReturnValue({
    shownHours: Array.from({ length: shownHourCount }),
  } as never);
}

/** Builds a player's schedule, confirmed this week unless told otherwise. */
function playerSchedule(playerName: string, isConfirmed: boolean = true) {
  return {
    playerName,
    availability: {
      weeklyAvailabilitySlots: [{}],
      timeOffs: [],
      confirmedAt: isConfirmed ? new Date().toISOString() : null,
    },
  };
}

/** Makes the selected team's schedule hold the given players. */
function mockTeamPlayers(playerSchedules: ReturnType<typeof playerSchedule>[]) {
  useTeamScheduleMock.mockReturnValue({
    teamSchedule: { playerSchedules },
    isLoading: false,
  } as never);
}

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
  mockCurrentWeekShownHourCount(1);
  usePlayerMock.mockReturnValue({
    player: { team: playerTeam },
    isLoading: false,
  } as never);
  useTeamsMock.mockReturnValue({
    franchiseTeams: [masterTeam, championTeam, playerTeam],
    isLoading: false,
  } as never);
  mockTeamPlayers([playerSchedule('Alice'), playerSchedule('Bob')]);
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

  it('disables the screenshot button when the current week has no confirmed availability', () => {
    mockCurrentWeekShownHourCount(0);

    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    expect(
      screen.getByRole('button', { name: 'Download/Share team availability' })
    ).toBeDisabled();
  });

  it('disables the screenshot button until two players have confirmed this week', () => {
    mockTeamPlayers([playerSchedule('Alice'), playerSchedule('Bob', false)]);

    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    expect(
      screen.getByRole('button', { name: 'Download/Share team availability' })
    ).toBeDisabled();
  });

  it('enables the screenshot button once two players have confirmed this week', () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);

    expect(
      screen.getByRole('button', { name: 'Download/Share team availability' })
    ).toBeEnabled();
  });

  it('snaps back to the current week when the screenshot dialog opens', () => {
    render(<FranchiseScheduleCard orgId="org-1" orgTimeZoneId={undefined} />);
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    expect(screen.getByText('current week: no')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: 'Download/Share team availability' })
    );

    expect(screen.getByText('current week: yes')).toBeInTheDocument();
  });
});
