/* eslint-disable import/namespace */
// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';
import { SENTRY_DATA_COLLECTION } from '@/lib/sentryDataCollection';

Sentry.init({
  dsn: 'https://a8463cf97f893999ad14a78e39e60917@o4509113825099776.ingest.us.sentry.io/4509114980630529',

  dataCollection: SENTRY_DATA_COLLECTION,

  // Add optional integrations for additional features
  integrations: [Sentry.replayIntegration()],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,

  // Define how likely Replay events are sampled.
  // This sets the sample rate to be 10%. You may want this to be 100% while
  // in development and sample at a lower rate in production
  replaysSessionSampleRate: 0.1,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  // Drop errors from non-browser JS runtimes (e.g. Deno-based crawlers),
  // identified by internal "ext:" stack frames that real browsers never produce.
  beforeSend(event) {
    const frames = event.exception?.values?.flatMap(
      (value) => value.stacktrace?.frames ?? []
    );
    if (frames?.some((frame) => frame.filename?.startsWith('ext:'))) {
      return null;
    }
    return event;
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
