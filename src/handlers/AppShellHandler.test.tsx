/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen, fireEvent } from '@testing-library/react';
import AppShellHandler from './AppShellHandler';
import { useAuth, useOrganization, useSchedule, useUser } from '@/contexts';
import { mocked } from 'jest-mock';
import { usePlayer } from '@/hooks/usePlayer';

beforeEach(() => {
  jest.clearAllMocks();
  useOrganizationMock.mockReturnValue({
    organizations: [],
    selectedOrg: undefined,
    selectOrg: jest.fn(),
  });
});

jest.mock('@/contexts');
jest.mock('next/navigation');
jest.mock('@/hooks/useInitialTimeZone');
jest.mock('@/hooks/usePlayer');
const useAuthMock = mocked(useAuth, { shallow: true });
const useUserMock = mocked(useUser, { shallow: true });
const useScheduleMock = mocked(useSchedule, { shallow: true });
const usePlayerMock = mocked(usePlayer, { shallow: true });
const useOrganizationMock = mocked(useOrganization, { shallow: true });

describe('AppShellHandler', () => {
  describe('user is loading', () => {
    it('shows a loading message', () => {
      useUserMock.mockReturnValue({
        user: undefined,
        isLoading: true,
        isError: undefined,
      } as any);

      const logoutFn = jest.fn();
      useAuthMock.mockReturnValue({
        logout: logoutFn,
      } as any);

      usePlayerMock.mockReturnValue({
        players: undefined,
        teams: [],
      } as any);

      render(<AppShellHandler>page content</AppShellHandler>);
      expect(screen.getByText(/Loading.../i)).toBeInTheDocument();
    });
  });

  describe('when user is loaded', () => {
    it('shows the nav bar menu and the page', () => {
      const testUser = {
        id: 'someId',
        displayName: 'someName',
        timeZoneId: 'America/New_York',
        organizations: [],
      };
      useScheduleMock.mockReturnValue({
        availability: {
          weeklyAvailabilitySlots: [],
          timeOffs: [],
        },
      } as any);
      useUserMock.mockReturnValue({
        user: testUser,
        isLoading: false,
        isError: undefined,
        avatarUrl: '/someUrl',
      } as any);

      const logoutFn = jest.fn();
      useAuthMock.mockReturnValue({
        logout: logoutFn,
      } as any);

      usePlayerMock.mockReturnValue({
        players: undefined,
        teams: [],
      } as any);

      render(<AppShellHandler>page content</AppShellHandler>);
      expect(
        screen.getByRole('button', { name: 'Open menu' })
      ).toBeInTheDocument();
      expect(screen.getByText('page content')).toBeInTheDocument();
    });
  });
  describe('when an error occurs while loading the user', () => {
    it('displays a error message', async () => {
      const error = new Error('test');
      useUserMock.mockReturnValue({
        user: undefined,
        avatarUrl: null,
        isLoading: false,
        isError: error,
      } as any);

      const logoutFn = jest.fn();
      useAuthMock.mockReturnValue({
        logout: logoutFn,
      } as any);

      usePlayerMock.mockReturnValue({
        players: undefined,
        teams: [],
      } as any);

      render(<AppShellHandler>page content</AppShellHandler>);
      expect(screen.getByText('Error loading user data')).toBeInTheDocument();
      // TODO: figure out how to test the toast error message as well likely by mocking useToast
    });
  });

  describe('when logout button is clicked', () => {
    it('redirects to the login page', () => {
      const testUser = {
        id: 'someId',
        displayName: 'someName',
        timeZoneId: 'America/New_York',
        organizations: [],
      };
      useUserMock.mockReturnValue({
        user: testUser,
        isLoading: false,
        isError: undefined,
      } as any);

      const logoutFn = jest.fn();
      useAuthMock.mockReturnValue({
        logout: logoutFn,
      } as any);

      usePlayerMock.mockReturnValue({
        players: undefined,
        teams: [],
      } as any);

      render(<AppShellHandler>page content</AppShellHandler>);
      fireEvent.click(screen.getByRole('button', { name: 'Open menu' }));
      fireEvent.click(screen.getByText(/Logout/, { exact: true }));
      expect(logoutFn).toHaveBeenCalled();
    });
  });
});
