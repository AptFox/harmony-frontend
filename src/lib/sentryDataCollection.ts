import type { init } from '@sentry/nextjs';

type SentryInitOptions = Parameters<typeof init>[0];
type SentryDataCollection = NonNullable<SentryInitOptions['dataCollection']>;

/** Keeps Sentry from sending tokens, cookies, OAuth codes or personal data, matching what v10 collected without sendDefaultPii. */
export const SENTRY_DATA_COLLECTION: SentryDataCollection = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  stackFrameVariables: false,
  databaseQueryData: false,
};
