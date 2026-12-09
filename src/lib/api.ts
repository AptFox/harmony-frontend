import { post, get, put, apiClientDelete, request } from '@/lib/apiClient';
import { authRateLimitExceeded } from '@/lib/RateLimiter';
import {
  ClientRateLimitError,
  NoAccessTokenError,
} from '@/lib/errors/HarmonyErrors';
import {
  AxiosRequestConfig,
  AxiosResponse,
  InternalAxiosRequestConfig,
  isAxiosError,
} from 'axios';
import { SWRConfiguration } from 'swr';
import {
  isForbiddenError,
  isBadRequestError,
  isNotFoundError,
  isApiRateLimitError,
  logWarn,
  isUnauthorizedError,
} from '@/lib/utils';

const ACCESS_TOKEN_STRING = 'harmony_access_token';
const REFRESH_TOKEN_URL = '/auth/refresh_token';
const LOGOUT_URL = '/auth/logout';

export async function getAccessTokenFromApi(
  axiosConfig?: AxiosRequestConfig
): Promise<string> {
  if (authRateLimitExceeded()) throw new ClientRateLimitError();

  const response = await post(REFRESH_TOKEN_URL, null, {
    signal: axiosConfig?.signal,
    withCredentials: true,
  });
  return response.data[ACCESS_TOKEN_STRING];
}

export async function logoutOfApi(): Promise<void> {
  return await post(LOGOUT_URL, null, { withCredentials: true });
}

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  retriedAfterRefresh?: boolean;
};

/**
 * Builds an axios error handler that, when an authenticated request gets a 401, refreshes the
 * access token and retries the request once. `onSessionExpired` runs only if the refresh itself is rejected.
 */
export function createRefreshOnUnauthorizedHandler(
  refreshAccessToken: () => Promise<string>,
  onSessionExpired: () => void
) {
  return async function refreshOnUnauthorized(
    error: unknown
  ): Promise<AxiosResponse> {
    if (!isAxiosError(error) || !isUnauthorizedError(error)) throw error;

    const failedRequest = error.config as RetriableRequestConfig | undefined;
    const sentAccessToken = Boolean(failedRequest?.headers?.Authorization);
    const alreadyRetried = failedRequest?.retriedAfterRefresh === true;
    if (!failedRequest || !sentAccessToken || alreadyRetried) throw error;

    let newAccessToken: string;
    try {
      newAccessToken = await refreshAccessToken();
    } catch (refreshError: unknown) {
      if (isUnauthorizedError(refreshError)) onSessionExpired();
      throw error;
    }

    failedRequest.retriedAfterRefresh = true;
    failedRequest.headers.Authorization = `Bearer ${newAccessToken}`;
    return request(failedRequest);
  };
}

/** Returns when the given JWT expires, in epoch milliseconds, or undefined if it can't be read. */
export function getTokenExpiryMs(token: string): number | undefined {
  try {
    const base64UrlPayload = token.split('.')[1];
    const base64Payload = base64UrlPayload
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const payload = JSON.parse(atob(base64Payload));
    return typeof payload.exp === 'number' ? payload.exp * 1000 : undefined;
  } catch {
    return undefined;
  }
}

export async function apiPut<T>(
  endpoint: string,
  accessToken: string | undefined,
  obj: T
): Promise<T> {
  if (!accessToken) throw new NoAccessTokenError();
  const response = await put<T>(endpoint, obj, {
    headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
  });
  return response.data;
}

export async function apiPost<T>(
  endpoint: string,
  accessToken: string | undefined,
  obj: T
): Promise<T> {
  if (!accessToken) throw new NoAccessTokenError();
  const response = await post<T>(endpoint, obj, {
    headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
  });
  return response.data;
}

export async function apiDelete<T>(
  endpoint: string,
  accessToken: string | undefined
): Promise<T> {
  if (!accessToken) throw new NoAccessTokenError();
  const response = await apiClientDelete<T>(endpoint, {
    headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
  });
  return response.data;
}

export async function swrFetcher<T>(
  url: string,
  accessToken: string | undefined
): Promise<T> {
  if (!accessToken) throw new NoAccessTokenError();
  const response = await get<T>(url, {
    headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
  });
  return response.data;
}

export const swrConfig: SWRConfiguration = {
  errorRetryCount: 3,
  keepPreviousData: true,
  revalidateOnReconnect: true,
  revalidateOnFocus: false,
  shouldRetryOnError: true,
  onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
    if (!key) return;
    if (isForbiddenError(error)) return; // forbidden request, don't retry
    if (isBadRequestError(error)) return; // bad request, don't retry
    if (isNotFoundError(error)) return; // schedule not found, don't retry
    if (isApiRateLimitError(error)) return; // too many requests, don't retry
    if (isUnauthorizedError(error)) return; // access token expired, don't retry

    const retryIn = 2 ** retryCount * 1000; // exponential backoff
    logWarn(
      error,
      `Error fetching ${key}: ${error.message}. Retrying in ${retryIn}ms.`
    );
    setTimeout(() => revalidate({ retryCount }), retryIn);
  },
};
