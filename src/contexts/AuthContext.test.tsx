/* eslint-disable @typescript-eslint/no-explicit-any */
import { act, renderHook, waitFor } from '@testing-library/react';
import { ReactNode } from 'react';
import { mocked } from 'jest-mock';
import { SWRConfig } from 'swr';
import { usePathname, useRouter } from 'next/navigation';
import {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { AuthContextProvider, useAuth } from '@/contexts/AuthContext';
import { getAccessTokenFromApi } from '@/lib/api';
import { request, responseInterceptors } from '@/lib/apiClient';

jest.mock('next/navigation');
jest.mock('@/lib/apiClient');
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  getAccessTokenFromApi: jest.fn(),
  logoutOfApi: jest.fn(),
}));

const useRouterMock = mocked(useRouter, { shallow: true });
const usePathnameMock = mocked(usePathname, { shallow: true });
const getAccessTokenFromApiMock = mocked(getAccessTokenFromApi, {
  shallow: true,
});
const requestMock = mocked(request, { shallow: true });
const interceptorUseMock = mocked(responseInterceptors.use, { shallow: true });

const router = { replace: jest.fn() };
const ONE_MINUTE_MS = 60 * 1000;
const ONE_HOUR_MS = 60 * ONE_MINUTE_MS;

/** Wraps the hook under test in the auth provider with its own SWR cache. */
function wrapper({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={{ provider: () => new Map() }}>
      <AuthContextProvider>{children}</AuthContextProvider>
    </SWRConfig>
  );
}

/** Renders the auth hook, waits for the initial refresh to store the given token, then clears the refresh mock. */
async function renderAuthWithToken(token: string) {
  getAccessTokenFromApiMock.mockResolvedValueOnce(token);
  const view = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(view.result.current.accessToken).toBe(token));
  getAccessTokenFromApiMock.mockClear();
  return view;
}

/** Returns the 401 handler the provider registered on the axios client. */
function getRegisteredUnauthorizedHandler() {
  const latestUseCall = interceptorUseMock.mock.calls.at(-1);
  return latestUseCall?.[1] as (error: unknown) => Promise<AxiosResponse>;
}

/** Builds an unsigned JWT that expires at the given epoch milliseconds. */
function createTokenExpiringAt(expiryMs: number): string {
  const base64UrlPayload = btoa(JSON.stringify({ exp: expiryMs / 1000 }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${base64UrlPayload}.signature`;
}

/** Builds a 401 axios error, for a request that sent the given Authorization header if one is given. */
function createUnauthorizedError(authorizationHeader?: string): AxiosError {
  const headers = new AxiosHeaders();
  if (authorizationHeader) headers.set('Authorization', authorizationHeader);
  const config = { headers } as InternalAxiosRequestConfig;
  const response = { status: 401 } as AxiosResponse;
  return new AxiosError('Request failed', '401', config, null, response);
}

/** Sets the document's visibility state and fires the event the browser sends when it changes. */
function changeVisibilityState(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'info').mockImplementation(() => {});
    useRouterMock.mockReturnValue(router as any);
    usePathnameMock.mockReturnValue('/my-schedule');
    requestMock.mockResolvedValue({ status: 200 } as AxiosResponse);
  });

  afterEach(() => {
    delete (document as any).visibilityState;
  });

  describe('shared refresh request', () => {
    it('shares one refresh request between requests that get a 401 at the same time', async () => {
      await renderAuthWithToken(
        createTokenExpiringAt(Date.now() + ONE_HOUR_MS)
      );
      getAccessTokenFromApiMock.mockResolvedValue('new-token');
      const refreshOnUnauthorized = getRegisteredUnauthorizedHandler();
      const firstError = createUnauthorizedError('Bearer old-token');
      const secondError = createUnauthorizedError('Bearer old-token');

      await act(() =>
        Promise.all([
          refreshOnUnauthorized(firstError),
          refreshOnUnauthorized(secondError),
        ])
      );

      expect(getAccessTokenFromApiMock).toHaveBeenCalledTimes(1);
      expect(requestMock).toHaveBeenCalledTimes(2);
      expect(firstError.config?.headers.Authorization).toBe('Bearer new-token');
      expect(secondError.config?.headers.Authorization).toBe(
        'Bearer new-token'
      );
    });

    it('makes a new refresh request once the previous one has finished', async () => {
      await renderAuthWithToken(
        createTokenExpiringAt(Date.now() + ONE_HOUR_MS)
      );
      getAccessTokenFromApiMock.mockResolvedValue('new-token');
      const refreshOnUnauthorized = getRegisteredUnauthorizedHandler();

      await act(() =>
        refreshOnUnauthorized(createUnauthorizedError('Bearer old-token'))
      );
      await act(() =>
        refreshOnUnauthorized(createUnauthorizedError('Bearer new-token'))
      );

      expect(getAccessTokenFromApiMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('early refresh', () => {
    const startMs = new Date('2026-12-06T12:00:00Z').getTime();
    const expiryMs = startMs + 10 * ONE_MINUTE_MS;
    const refreshDueMs = expiryMs - 5 * ONE_MINUTE_MS;

    beforeEach(() => {
      jest.useFakeTimers({ now: startMs });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('refreshes the access token five minutes before it expires', async () => {
      const { result } = await renderAuthWithToken(
        createTokenExpiringAt(expiryMs)
      );
      getAccessTokenFromApiMock.mockResolvedValue('new-token');

      await act(async () =>
        jest.advanceTimersByTime(refreshDueMs - Date.now() - 1)
      );
      expect(getAccessTokenFromApiMock).not.toHaveBeenCalled();

      await act(async () => jest.advanceTimersByTime(1));
      expect(getAccessTokenFromApiMock).toHaveBeenCalledTimes(1);
      expect(result.current.accessToken).toBe('new-token');
    });

    it('sends the user to login when the early refresh is rejected as unauthorized', async () => {
      await renderAuthWithToken(createTokenExpiringAt(expiryMs));
      getAccessTokenFromApiMock.mockRejectedValue(createUnauthorizedError());

      await act(async () =>
        jest.advanceTimersByTime(refreshDueMs - Date.now())
      );

      expect(router.replace).toHaveBeenCalledWith('/login');
    });

    it('refreshes when the tab becomes visible after the refresh was due', async () => {
      await renderAuthWithToken(createTokenExpiringAt(expiryMs));
      getAccessTokenFromApiMock.mockResolvedValue('new-token');
      jest.setSystemTime(refreshDueMs + ONE_MINUTE_MS);

      await act(async () => changeVisibilityState('visible'));

      expect(getAccessTokenFromApiMock).toHaveBeenCalledTimes(1);
    });

    it('does not refresh when the tab becomes visible before the refresh is due', async () => {
      await renderAuthWithToken(createTokenExpiringAt(expiryMs));

      await act(async () => changeVisibilityState('visible'));

      expect(getAccessTokenFromApiMock).not.toHaveBeenCalled();
    });

    it('does not refresh when the tab is hidden', async () => {
      await renderAuthWithToken(createTokenExpiringAt(expiryMs));
      jest.setSystemTime(refreshDueMs + ONE_MINUTE_MS);

      await act(async () => changeVisibilityState('hidden'));

      expect(getAccessTokenFromApiMock).not.toHaveBeenCalled();
    });
  });
});
