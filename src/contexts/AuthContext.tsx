'use client';

import { AuthContextType } from '@/types/AuthTypes';
import {
  createContext,
  useCallback,
  useEffect,
  useState,
  ReactNode,
  useContext,
  useRef,
} from 'react';
import {
  isApiRateLimitError,
  isUnauthorizedError,
  isBadRequestError,
  isCanceledError,
  isNetworkError,
  sendErrorToSentry,
  isClientRateLimitError,
  logError,
  logInfo,
  logWarn,
  isProdEnv,
} from '@/lib/utils';
import { useRouter, usePathname } from 'next/navigation';
import {
  logoutOfApi,
  getAccessTokenFromApi,
  createRefreshOnUnauthorizedHandler,
  getTokenExpiryMs,
} from '@/lib/api';
import { responseInterceptors } from '@/lib/apiClient';
import { toast } from 'sonner';
import { useSWRConfig } from 'swr';
import { USER_SWR_KEY } from '@/contexts';

const EARLY_REFRESH_MARGIN_MS = 5 * 60 * 1000;

export const AuthContextProvider = ({ children }: { children: ReactNode }) => {
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(accessToken === undefined);
  const [hasLoggedOut, setHasLoggedOut] = useState(false);
  const hasInitializedRef = useRef(false);
  const refreshPromiseRef = useRef<Promise<string> | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const { cache, mutate } = useSWRConfig();

  const resetAuth = useCallback(() => {
    setAccessToken(undefined);
    cache.delete(USER_SWR_KEY);
    mutate(USER_SWR_KEY, null, { revalidate: false });
    setIsLoading(false);
    router.replace('/login');
  }, [cache, mutate, router]);

  const logout = useCallback(async () => {
    setHasLoggedOut((prev) => {
      if (prev) return prev; // already logged out
      return true;
    });

    try {
      await logoutOfApi();
    } finally {
      resetAuth();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  /** Gets a new access token, sharing one request between concurrent callers because the backend rotates refresh tokens on every use. */
  const refreshAccessToken = useCallback((): Promise<string> => {
    const requestNewAccessToken = async () => {
      try {
        const token = await getAccessTokenFromApi();
        setAccessToken(token);
        return token;
      } finally {
        refreshPromiseRef.current = null;
      }
    };

    if (refreshPromiseRef.current === null) {
      refreshPromiseRef.current = requestNewAccessToken();
    }
    return refreshPromiseRef.current;
  }, []);

  /** Refreshes the access token without a failed request to retry, sending the user to login only if the session is gone. */
  const refreshAccessTokenEarly = useCallback(async () => {
    try {
      await refreshAccessToken();
    } catch (error: unknown) {
      if (isUnauthorizedError(error)) {
        resetAuth();
        return;
      }
      logWarn(error, 'Early access token refresh did not complete');
    }
  }, [refreshAccessToken, resetAuth]);

  useEffect(() => {
    const refreshOnUnauthorized = createRefreshOnUnauthorizedHandler(
      refreshAccessToken,
      resetAuth
    );
    const interceptorId = responseInterceptors.use(
      undefined,
      refreshOnUnauthorized
    );
    return () => responseInterceptors.eject(interceptorId);
  }, [refreshAccessToken, resetAuth]);

  useEffect(() => {
    if (!accessToken) return;
    const expiryMs = getTokenExpiryMs(accessToken);
    if (expiryMs === undefined) return;

    const refreshDueAtMs = expiryMs - EARLY_REFRESH_MARGIN_MS;
    const refreshTimerId = setTimeout(
      refreshAccessTokenEarly,
      refreshDueAtMs - Date.now()
    );
    const refreshIfDueWhenVisible = () => {
      const isVisible = document.visibilityState === 'visible';
      const isRefreshDue = Date.now() >= refreshDueAtMs;
      if (isVisible && isRefreshDue) refreshAccessTokenEarly();
    };
    document.addEventListener('visibilitychange', refreshIfDueWhenVisible);

    return () => {
      clearTimeout(refreshTimerId);
      document.removeEventListener('visibilitychange', refreshIfDueWhenVisible);
    };
  }, [accessToken, refreshAccessTokenEarly]);

  useEffect(() => {
    if (!isProdEnv() && hasInitializedRef.current) {
      logInfo('Strict Mode: Skipping duplicate auth call');
      return;
    }

    hasInitializedRef.current = true;
    const controller = new AbortController();
    const initAuth = async () => {
      if (accessToken || hasLoggedOut) return; // Access token is present, no need to refresh
      try {
        const token = await getAccessTokenFromApi({
          signal: controller.signal,
        });
        setAccessToken(token);
      } catch (error: unknown) {
        if (isUnauthorizedError(error)) {
          resetAuth();
          return;
        }
        if (isNetworkError(error) || isCanceledError(error)) {
          logWarn(error, 'Token refresh did not complete');
        } else if (!isBadRequestError(error)) {
          sendErrorToSentry(error);
        }
        if (isApiRateLimitError(error) || isClientRateLimitError(error)) {
          const rateLimitType = isClientRateLimitError(error)
            ? 'client'
            : 'api';
          logError(error, `${rateLimitType} rate limit triggered`);
          if (pathname !== '/login') {
            toast.error(
              'Too Many Requests: You are refreshing the page too often.'
            );
          }
          return;
        }

        if (pathname !== '/login') router.replace('/login');
      }
      setIsLoading(false);
    };

    initAuth();
    return () => {
      logInfo('AuthContext UNMOUNTED');
      // controller.abort(); // TODO: This doesn't work because of an extra unexpected mount/unmount, need to find it somehow
    };
  }, [accessToken, hasLoggedOut, pathname, resetAuth, router]);

  const triggerDiscordOAuth = () => {
    const backendBaseUrl = process.env.NEXT_PUBLIC_API_URL;
    router.replace(backendBaseUrl + '/oauth2/authorization/discord');
  };

  return (
    <AuthContext.Provider
      value={{
        accessToken,
        setAccessToken,
        isLoading,
        logout,
        triggerDiscordOAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context)
    throw new Error('useAuth must be used within AuthContextProvider');
  return context;
};
