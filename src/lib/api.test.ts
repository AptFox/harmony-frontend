import {
  swrFetcher,
  getAccessTokenFromApi,
  logoutOfApi,
  apiPut,
  createRefreshOnUnauthorizedHandler,
  getTokenExpiryMs,
} from '@/lib/api';
import {
  AxiosError,
  AxiosHeaders,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from 'axios';
import { authRateLimitExceeded } from '@/lib/RateLimiter';
import { mocked } from 'jest-mock';
import {
  ClientRateLimitError,
  NoAccessTokenError,
} from './errors/HarmonyErrors';
import { post, get, put, request } from '@/lib/apiClient';

jest.mock('@/lib/RateLimiter');
jest.mock('@/lib/apiClient');

const mockApiClientPost = mocked(post, { shallow: true });
const mockApiClientGet = mocked(get, { shallow: true });
const mockApiClientPut = mocked(put, { shallow: true });
const mockApiClientRequest = mocked(request, { shallow: true });

const mockAuthRateLimitExceeded = mocked(authRateLimitExceeded, {
  shallow: true,
});

describe('api', () => {
  describe('getAccessTokenFromApi', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('throws if rate limit exceeded', async () => {
      mockAuthRateLimitExceeded.mockReturnValue(true);
      try {
        await getAccessTokenFromApi();
      } catch (e) {
        expect(e).toBeInstanceOf(ClientRateLimitError);
      }
      expect(mockAuthRateLimitExceeded).toHaveBeenCalledTimes(1);
    });

    it('returns access token on success', async () => {
      mockAuthRateLimitExceeded.mockReturnValue(false);

      mockApiClientPost.mockResolvedValue({
        data: { harmony_access_token: 'token-abc' },
      });

      const token = await getAccessTokenFromApi();
      expect(token).toBe('token-abc');
      expect(mockAuthRateLimitExceeded).toHaveBeenCalledTimes(1);
      expect(mockApiClientPost).toHaveBeenCalledWith(
        '/auth/refresh_token',
        null,
        {
          withCredentials: true,
        }
      );
    });
  });

  describe('logoutOfApi', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('calls logout endpoint', async () => {
      mockApiClientPost.mockResolvedValue({ data: {} });

      await logoutOfApi();
      expect(mockApiClientPost).toHaveBeenCalledWith('/auth/logout', null, {
        withCredentials: true,
      });
    });
  });

  describe('apiPut', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('throws if no access token provided', async () => {
      try {
        await apiPut('/some-endpoint', undefined, { foo: 'bar' });
      } catch (e) {
        expect(e).toBeInstanceOf(NoAccessTokenError);
      }
      expect(mockApiClientPut).not.toHaveBeenCalled();
    });

    it('sends PUT request when called with accessToken', async () => {
      mockApiClientPut.mockResolvedValue({ data: { foo: 'bar' } });

      const result = await apiPut('/some-endpoint', 'token-abc', {
        foo: 'bar',
      });
      expect(result).toEqual({ foo: 'bar' });
      expect(mockApiClientPut).toHaveBeenCalledWith(
        '/some-endpoint',
        { foo: 'bar' },
        {
          headers: { Authorization: 'Bearer token-abc' },
        }
      );
    });
  });

  describe('swrFetcher', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('throws if no access token provided', async () => {
      try {
        await swrFetcher<{ foo: string }>('/some-endpoint', undefined);
      } catch (e) {
        expect(e).toBeInstanceOf(NoAccessTokenError);
      }
      expect(mockApiClientGet).not.toHaveBeenCalled();
    });

    it('sends GET request when called with accessToken', async () => {
      mockApiClientGet.mockResolvedValue({ data: { foo: 'bar' } });

      const result = await swrFetcher<{ foo: string }>(
        '/some-endpoint',
        'token-abc'
      );
      expect(result).toEqual({ foo: 'bar' });
      expect(mockApiClientGet).toHaveBeenCalledWith('/some-endpoint', {
        headers: { Authorization: 'Bearer token-abc' },
      });
    });
  });

  describe('createRefreshOnUnauthorizedHandler', () => {
    const refreshAccessToken = jest.fn();
    const onSessionExpired = jest.fn();
    const refreshOnUnauthorized = createRefreshOnUnauthorizedHandler(
      refreshAccessToken,
      onSessionExpired
    );

    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('refreshes the token and retries the request with it', async () => {
      refreshAccessToken.mockResolvedValue('new-token');
      mockApiClientRequest.mockResolvedValue({ data: 'retried' });

      const response = await refreshOnUnauthorized(
        createHttpError(401, 'Bearer old-token')
      );

      expect(response).toEqual({ data: 'retried' });
      const retriedRequest = mockApiClientRequest.mock.calls[0][0];
      expect(retriedRequest.headers?.Authorization).toBe('Bearer new-token');
      expect(onSessionExpired).not.toHaveBeenCalled();
    });

    it('only retries a request once', async () => {
      const error = createHttpError(401, 'Bearer old-token');
      (error.config as { retriedAfterRefresh?: boolean }).retriedAfterRefresh =
        true;

      await expect(refreshOnUnauthorized(error)).rejects.toBe(error);
      expect(refreshAccessToken).not.toHaveBeenCalled();
    });

    it('rethrows errors that are not 401s without refreshing', async () => {
      const error = createHttpError(500, 'Bearer old-token');

      await expect(refreshOnUnauthorized(error)).rejects.toBe(error);
      expect(refreshAccessToken).not.toHaveBeenCalled();
    });

    it('rethrows 401s from requests that sent no access token', async () => {
      const error = createHttpError(401, undefined);

      await expect(refreshOnUnauthorized(error)).rejects.toBe(error);
      expect(refreshAccessToken).not.toHaveBeenCalled();
    });

    it('ends the session when the refresh is rejected with a 401', async () => {
      const error = createHttpError(401, 'Bearer old-token');
      refreshAccessToken.mockRejectedValue(createHttpError(401, undefined));

      await expect(refreshOnUnauthorized(error)).rejects.toBe(error);
      expect(onSessionExpired).toHaveBeenCalledTimes(1);
      expect(mockApiClientRequest).not.toHaveBeenCalled();
    });

    it('keeps the session when the refresh fails for another reason', async () => {
      const error = createHttpError(401, 'Bearer old-token');
      refreshAccessToken.mockRejectedValue(new Error('Network Error'));

      await expect(refreshOnUnauthorized(error)).rejects.toBe(error);
      expect(onSessionExpired).not.toHaveBeenCalled();
    });
  });

  describe('getTokenExpiryMs', () => {
    it('returns the exp claim in milliseconds', () => {
      const token = createJwtWithPayload({ exp: 1700000000 });

      expect(getTokenExpiryMs(token)).toBe(1700000000000);
    });

    it('returns undefined when the token has no exp claim', () => {
      const token = createJwtWithPayload({ sub: 'user-id' });

      expect(getTokenExpiryMs(token)).toBeUndefined();
    });

    it('returns undefined when the token is not a JWT', () => {
      expect(getTokenExpiryMs('not-a-jwt')).toBeUndefined();
    });
  });
});

/** Builds an axios error with the given status for a request that sent the given Authorization header. */
function createHttpError(
  status: number,
  authorizationHeader: string | undefined
): AxiosError {
  const headers = new AxiosHeaders();
  if (authorizationHeader) headers.set('Authorization', authorizationHeader);
  const config = { headers } as InternalAxiosRequestConfig;
  const response = { status } as AxiosResponse;
  return new AxiosError(
    'Request failed',
    String(status),
    config,
    null,
    response
  );
}

/** Builds an unsigned JWT whose payload is the given claims, base64url encoded like a real token. */
function createJwtWithPayload(claims: Record<string, unknown>): string {
  const base64UrlPayload = btoa(JSON.stringify(claims))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `header.${base64UrlPayload}.signature`;
}
