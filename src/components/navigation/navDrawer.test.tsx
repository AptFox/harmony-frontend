/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen, fireEvent } from '@testing-library/react';
import { mocked } from 'jest-mock';
import NavDrawer from './navDrawer';
import { useAuth, useOrganization } from '@/contexts';
import { usePlayer } from '@/hooks/usePlayer';

jest.mock('@/contexts');
jest.mock('@/hooks/usePlayer');
jest.mock('next/navigation');
const useAuthMock = mocked(useAuth, { shallow: true });
const useOrganizationMock = mocked(useOrganization, { shallow: true });
const usePlayerMock = mocked(usePlayer, { shallow: true });

/** Renders the drawer and opens it. */
function openDrawer() {
  render(<NavDrawer />);
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
}

describe('NavDrawer', () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ logout: jest.fn() } as any);
    useOrganizationMock.mockReturnValue({
      organizations: [],
      selectedOrg: undefined,
      selectOrg: jest.fn(),
    });
  });

  it("shows the player's team role", () => {
    usePlayerMock.mockReturnValue({ player: { teamRole: 'Captain' } } as any);

    openDrawer();

    expect(screen.getByText('Team role: Captain')).toBeInTheDocument();
  });

  it('shows Player when the player has no team role', () => {
    usePlayerMock.mockReturnValue({ player: { teamRole: undefined } } as any);

    openDrawer();

    expect(screen.getByText('Team role: Player')).toBeInTheDocument();
  });
});
