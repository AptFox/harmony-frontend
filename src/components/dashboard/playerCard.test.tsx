/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen, fireEvent } from '@testing-library/react';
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

  it('starts with the details collapsed and toggles them open', () => {
    render(<PlayerCard orgId="org-1" />);

    const showButton = screen.getByRole('button', { name: 'Show details' });
    expect(showButton).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(showButton);

    const hideButton = screen.getByRole('button', { name: 'Hide details' });
    expect(hideButton).toHaveAttribute('aria-expanded', 'true');
  });
});
