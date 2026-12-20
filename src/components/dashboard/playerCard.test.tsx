/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen, fireEvent, within } from '@testing-library/react';
import { mocked } from 'jest-mock';
import PlayerCard from './playerCard';
import { useUser } from '@/contexts';
import { usePlayer } from '@/hooks/usePlayer';

jest.mock('@/contexts');
jest.mock('@/hooks/usePlayer');
const useUserMock = mocked(useUser, { shallow: true });
const usePlayerMock = mocked(usePlayer, { shallow: true });

describe('PlayerCard', () => {
  beforeEach(() => {
    useUserMock.mockReturnValue({
      user: { displayName: 'someName' },
      avatarUrl: '/someUrl',
    } as any);
    usePlayerMock.mockReturnValue({
      player: undefined,
      isLoading: false,
    } as any);
  });

  it("shows the user's avatar in the card header", () => {
    render(<PlayerCard orgId="org-1" />);

    expect(screen.getByAltText("someName's avatar")).toBeInTheDocument();
  });

  it("shows the player's stat badges while collapsed", () => {
    usePlayerMock.mockReturnValue({
      player: {
        name: 'somePlayer',
        currentScrimPoints: 12,
        eligibleThrough: '12/12/26',
        salary: '14.5',
      },
      isLoading: false,
    } as any);

    render(<PlayerCard orgId="org-1" />);

    expect(
      screen.getByRole('button', { name: 'Show details' })
    ).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('12/12/26')).toBeInTheDocument();
    expect(screen.getByText('14.5')).toBeInTheDocument();
  });

  it('starts with the details collapsed and toggles them open', () => {
    render(<PlayerCard orgId="org-1" />);

    const showButton = screen.getByRole('button', { name: 'Show details' });
    expect(showButton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(showButton);

    const hideButton = screen.getByRole('button', { name: 'Hide details' });
    expect(hideButton).toHaveAttribute('aria-expanded', 'true');
  });

  describe('franchise logo', () => {
    const playerOnFranchise = (imageUrl: string | null) => ({
      player: {
        name: 'somePlayer',
        team: {
          skillGroup: { name: 'Premier' },
          franchise: { name: 'Foxes', imageUrl },
        },
      },
      isLoading: false,
    });

    it('shows the franchise logo after the franchise name', () => {
      usePlayerMock.mockReturnValue(
        playerOnFranchise(
          'https://mle-images.sfo3.cdn.digitaloceanspaces.com/team-logos/Foxes.png'
        ) as any
      );

      render(<PlayerCard orgId="org-1" />);

      const franchiseRow = screen.getByRole('row', { name: /^Franchise:/ });
      expect(within(franchiseRow).getByText('Foxes')).toBeInTheDocument();
      expect(
        within(franchiseRow).getByAltText('Foxes logo')
      ).toBeInTheDocument();
    });

    it('shows only the name when the franchise has no logo', () => {
      usePlayerMock.mockReturnValue(playerOnFranchise(null) as any);

      render(<PlayerCard orgId="org-1" />);

      expect(screen.getByText('Foxes')).toBeInTheDocument();
      expect(screen.queryByAltText('Foxes logo')).not.toBeInTheDocument();
    });

    it('hides the logo when the image fails to load', () => {
      usePlayerMock.mockReturnValue(
        playerOnFranchise(
          'https://mle-images.sfo3.cdn.digitaloceanspaces.com/team-logos/Missing.png'
        ) as any
      );

      render(<PlayerCard orgId="org-1" />);
      fireEvent.error(screen.getByAltText('Foxes logo'));

      expect(screen.queryByAltText('Foxes logo')).not.toBeInTheDocument();
      expect(screen.getByText('Foxes')).toBeInTheDocument();
    });
  });

  describe('skill group logo', () => {
    const playerInSkillGroup = (imageUrl: string) => ({
      player: {
        name: 'somePlayer',
        team: {
          skillGroup: { name: 'Premier', imageUrl },
          franchise: { name: 'Foxes', imageUrl: null },
        },
      },
      isLoading: false,
    });

    it('shows the skill group logo after the skill group name', () => {
      usePlayerMock.mockReturnValue(
        playerInSkillGroup(
          'https://mle-images.sfo3.cdn.digitaloceanspaces.com/league-logos/Premier.png'
        ) as any
      );

      render(<PlayerCard orgId="org-1" />);

      const skillGroupRow = screen.getByRole('row', { name: /^Skill Group:/ });
      expect(within(skillGroupRow).getByText('Premier')).toBeInTheDocument();
      expect(
        within(skillGroupRow).getByAltText('Premier logo')
      ).toBeInTheDocument();
    });

    it('shows only the name when the skill group image URL is empty', () => {
      usePlayerMock.mockReturnValue(playerInSkillGroup('') as any);

      render(<PlayerCard orgId="org-1" />);

      expect(screen.getByText('Premier')).toBeInTheDocument();
      expect(screen.queryByAltText('Premier logo')).not.toBeInTheDocument();
    });
  });
});
