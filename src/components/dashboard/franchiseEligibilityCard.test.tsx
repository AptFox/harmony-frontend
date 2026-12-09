/* eslint-disable @typescript-eslint/no-explicit-any */
import { fireEvent, render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import FranchiseEligibilityCard from './franchiseEligibilityCard';
import { usePlayer } from '@/hooks/usePlayer';
import { useTeams } from '@/hooks/useTeams';
import { useTeamEligibility } from '@/hooks/useTeamEligibility';

jest.mock('@/hooks/usePlayer');
jest.mock('@/hooks/useTeams');
jest.mock('@/hooks/useTeamEligibility');
const usePlayerMock = mocked(usePlayer, { shallow: true });
const useTeamsMock = mocked(useTeams, { shallow: true });
const useTeamEligibilityMock = mocked(useTeamEligibility, { shallow: true });

/** Builds a franchise team with the given id and skill group acronym. */
function teamFor(id: string, acronym: string) {
  return { id, skillGroup: { acronym }, franchise: { id: 'franchise-1' } };
}

const eligibilityByTeamId: Record<string, object[]> = {
  'team-ml': [{ playerId: '1', playerName: 'Amy', eligibleThrough: '1 Nov' }],
  'team-pl': [{ playerId: '2', playerName: 'Zed', eligibleThrough: undefined }],
};

describe('FranchiseEligibilityCard', () => {
  beforeEach(() => {
    usePlayerMock.mockReturnValue({
      player: { team: teamFor('team-al', 'AL') },
      isLoading: false,
    } as any);
    useTeamsMock.mockReturnValue({
      franchiseTeams: [
        teamFor('team-al', 'AL'),
        teamFor('team-ml', 'ML'),
        teamFor('team-pl', 'PL'),
      ],
      isLoading: false,
    } as any);
    useTeamEligibilityMock.mockImplementation(
      (teamId) =>
        ({
          teamEligibility: teamId ? eligibilityByTeamId[teamId] : undefined,
          isLoading: false,
        }) as any
    );
  });

  it("shows a tab for every franchise team except the player's own", () => {
    render(<FranchiseEligibilityCard orgId="org-1" />);

    const tabNames = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabNames).toEqual(['ML', 'PL']);
  });

  it("shows the first tab's eligibility, then the chosen tab's", () => {
    render(<FranchiseEligibilityCard orgId="org-1" />);
    expect(screen.getByText('Amy')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'PL' }));

    expect(screen.getByText('Zed')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('renders nothing when the franchise has no other teams', () => {
    useTeamsMock.mockReturnValue({
      franchiseTeams: [teamFor('team-al', 'AL')],
      isLoading: false,
    } as any);

    const { container } = render(<FranchiseEligibilityCard orgId="org-1" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('says no players were found when the chosen team is empty', () => {
    useTeamEligibilityMock.mockReturnValue({
      teamEligibility: [],
      isLoading: false,
    } as any);

    render(<FranchiseEligibilityCard orgId="org-1" />);

    expect(screen.getByText('No players found')).toBeInTheDocument();
  });

  it('does not say no players were found when the team has players', () => {
    render(<FranchiseEligibilityCard orgId="org-1" />);

    expect(screen.queryByText('No players found')).not.toBeInTheDocument();
  });
});
