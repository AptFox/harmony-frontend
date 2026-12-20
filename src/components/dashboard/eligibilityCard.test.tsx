/* eslint-disable @typescript-eslint/no-explicit-any */
import { fireEvent, render, screen } from '@testing-library/react';
import { mocked } from 'jest-mock';
import EligibilityCard from './eligibilityCard';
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
  return {
    id,
    name: `${acronym} Foxes`,
    skillGroup: { acronym },
    franchise: { id: 'franchise-1' },
  };
}

const eligibilityByTeamId: Record<string, object[]> = {
  'team-al': [{ playerId: '3', playerName: 'Pat', eligibleThrough: '2 Dec' }],
  'team-ml': [{ playerId: '1', playerName: 'Amy', eligibleThrough: '1 Nov' }],
  'team-pl': [{ playerId: '2', playerName: 'Zed', eligibleThrough: undefined }],
};

describe('EligibilityCard', () => {
  beforeEach(() => {
    usePlayerMock.mockReturnValue({
      player: { team: teamFor('team-ml', 'ML') },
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

  it("shows a tab for every franchise team, including the player's own, in order", () => {
    render(<EligibilityCard orgId="org-1" />);

    const tabNames = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabNames).toEqual(['AL', 'ML(your team)', 'PL']);
  });

  it("opens on the player's own team", () => {
    render(<EligibilityCard orgId="org-1" />);

    expect(screen.getByRole('tab', { name: /your team/ })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('ML Foxes - Eligibility')).toBeInTheDocument();
    expect(screen.getByText('Amy')).toBeInTheDocument();
  });

  it("shows the chosen tab's eligibility and names its team in the title", () => {
    render(<EligibilityCard orgId="org-1" />);

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'PL' }));

    expect(screen.getByText('PL Foxes - Eligibility')).toBeInTheDocument();
    expect(screen.getByText('Zed')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it("opens on the first tab when the player's team isn't in the franchise list", () => {
    usePlayerMock.mockReturnValue({
      player: { team: teamFor('team-other', 'XL') },
      isLoading: false,
    } as any);

    render(<EligibilityCard orgId="org-1" />);

    expect(screen.getByText('AL Foxes - Eligibility')).toBeInTheDocument();
    expect(screen.getByText('Pat')).toBeInTheDocument();
  });

  it('renders nothing when the franchise has no teams', () => {
    useTeamsMock.mockReturnValue({
      franchiseTeams: [],
      isLoading: false,
    } as any);

    const { container } = render(<EligibilityCard orgId="org-1" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('says no players were found when the chosen team is empty', () => {
    useTeamEligibilityMock.mockReturnValue({
      teamEligibility: [],
      isLoading: false,
    } as any);

    render(<EligibilityCard orgId="org-1" />);

    expect(screen.getByText('No players found')).toBeInTheDocument();
  });

  it('does not say no players were found when the team has players', () => {
    render(<EligibilityCard orgId="org-1" />);

    expect(screen.queryByText('No players found')).not.toBeInTheDocument();
  });
});
