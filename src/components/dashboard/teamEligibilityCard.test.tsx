/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import TeamEligibilityCard from './teamEligibilityCard';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';

jest.mock('@/hooks/usePlayer');
jest.mock('@/hooks/useTeamEligibility');
const usePlayerMock = mocked(usePlayer, { shallow: true });
const useTeamEligibilityMock = mocked(useTeamEligibility, { shallow: true });

describe('TeamEligibilityCard', () => {
  beforeEach(() => {
    usePlayerMock.mockReturnValue({
      player: { team: { id: 'team-1', name: 'someTeam' } },
      isLoading: false,
    } as any);
    useTeamEligibilityMock.mockReturnValue({
      teamEligibility: [
        { playerId: '1', playerName: 'Amy', eligibleThrough: '15 Oct 2026' },
        { playerId: '2', playerName: 'Zed', eligibleThrough: undefined },
      ],
      isLoading: false,
    } as any);
  });

  it("lists each player's eligibility in the order given", () => {
    render(<TeamEligibilityCard orgId="org-1" />);

    const rows = screen.getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Amy15 Oct 2026',
      'ZedN/A',
    ]);
  });

  it("fetches the current player's team", () => {
    render(<TeamEligibilityCard orgId="org-1" />);

    expect(useTeamEligibilityMock).toHaveBeenCalledWith('team-1');
  });

  it('renders nothing when the player has no team', () => {
    usePlayerMock.mockReturnValue({
      player: { team: undefined },
      isLoading: false,
    } as any);
    useTeamEligibilityMock.mockReturnValue({
      teamEligibility: undefined,
      isLoading: false,
    } as any);

    const { container } = render(<TeamEligibilityCard orgId="org-1" />);

    expect(container).toBeEmptyDOMElement();
  });
});
