/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import TeamScheduleCard from './teamScheduleCard';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeamSchedule } from '@/hooks/useTeamSchedule';

jest.mock('@/hooks/usePlayer');
jest.mock('@/hooks/useTeamSchedule');
jest.mock('@/components/dashboard/teamScheduleTable', () => ({
  __esModule: true,
  default: ({ filteredPlayers }: { filteredPlayers: string[] }) => (
    <div>hidden players: {filteredPlayers.length}</div>
  ),
}));
jest.mock('@/components/dashboard/timeZoneSelect', () => ({
  __esModule: true,
  default: () => null,
}));
const usePlayerMock = mocked(usePlayer, { shallow: true });
const useTeamScheduleMock = mocked(useTeamSchedule, { shallow: true });

/** Builds a player schedule with one weekly availability slot. */
function playerScheduleFor(playerName: string) {
  return {
    playerName,
    availability: { weeklyAvailabilitySlots: [{}] },
  };
}

describe('TeamScheduleCard', () => {
  it('shows every player when the team schedule is already loaded on mount', () => {
    usePlayerMock.mockReturnValue({
      player: { team: { id: 'team-1', name: 'someTeam' } },
      isLoading: false,
    } as any);
    useTeamScheduleMock.mockReturnValue({
      teamSchedule: {
        playerSchedules: [
          playerScheduleFor('playerOne'),
          playerScheduleFor('playerTwo'),
        ],
      },
      isLoading: false,
    } as any);

    render(<TeamScheduleCard orgId="org-1" orgTimeZoneId="America/New_York" />);

    expect(screen.getByText('hidden players: 0')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '2' })).toBeInTheDocument();
  });
});
