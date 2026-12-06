/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import PlayerStatBadges from './playerStatBadges';
import { usePlayer } from '@/hooks/usePlayer';

jest.mock('@/hooks/usePlayer');
const usePlayerMock = mocked(usePlayer, { shallow: true });

describe('PlayerStatBadges', () => {
  it("shows the player's scrim points, eligibility and salary", () => {
    usePlayerMock.mockReturnValue({
      player: {
        currentScrimPoints: 12,
        eligibleThrough: '12/12/26',
        salary: '14.5',
      },
      isLoading: false,
    } as any);

    render(<PlayerStatBadges orgId="org-1" />);

    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('12/12/26')).toBeInTheDocument();
    expect(screen.getByText('14.5')).toBeInTheDocument();
  });

  it('shows N/A for stats the player does not have', () => {
    usePlayerMock.mockReturnValue({
      player: {},
      isLoading: false,
    } as any);

    render(<PlayerStatBadges orgId="org-1" />);

    expect(screen.getAllByText('N/A')).toHaveLength(3);
  });
});
