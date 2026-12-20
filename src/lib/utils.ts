import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { AxiosError, HttpStatusCode, CanceledError } from 'axios';
import { captureException } from '@sentry/nextjs';
import {
  ApiRateLimitError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  BadRequestError,
} from '@/types/HarmonyErrorTypes';
import {
  ClientRateLimitError,
  NoAccessTokenError,
} from '@/lib/errors/HarmonyErrors';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Scrolls the table's own scroll container to the bottom, without scrolling the window.
 * Pass it directly as a table's `ref` so it only runs when the table mounts.
 */
export function scrollTableToBottom(table: HTMLTableElement | null) {
  const scrollContainer = table?.parentElement;
  if (!scrollContainer) return;
  scrollContainer.scrollTop = scrollContainer.scrollHeight;
}

export function isAxiosError(error: unknown): error is AxiosError {
  return error instanceof AxiosError;
}

export function isScheduleError(
  error: unknown
): error is AxiosError<{ errors: string[] }> {
  return isAxiosError(error);
}

export function isCanceledError(
  error: unknown
): error is CanceledError<AxiosError> {
  return error instanceof CanceledError;
}

export function isApiRateLimitError(
  error: unknown
): error is ApiRateLimitError {
  return isAxiosError(error) && error.status === HttpStatusCode.TooManyRequests;
}

export function isClientRateLimitError(
  error: unknown
): error is ClientRateLimitError {
  return error instanceof ClientRateLimitError;
}

export function isNoAccessTokenError(
  error: unknown
): error is NoAccessTokenError {
  return error instanceof NoAccessTokenError;
}

export function isUnauthorizedError(
  error: unknown
): error is UnauthorizedError {
  return isAxiosError(error) && error.status === HttpStatusCode.Unauthorized;
}

export function isForbiddenError(error: unknown): error is ForbiddenError {
  return isAxiosError(error) && error.status === HttpStatusCode.Forbidden;
}

export function isNotFoundError(error: unknown): error is NotFoundError {
  return isAxiosError(error) && error.status === HttpStatusCode.NotFound;
}

export function isBadRequestError(error: unknown): error is BadRequestError {
  return isAxiosError(error) && error.status === HttpStatusCode.BadRequest;
}

// Request never received a response (offline, aborted by page navigation/backgrounding, CORS, etc.)
export function isNetworkError(error: unknown): error is AxiosError {
  return isAxiosError(error) && error.code === AxiosError.ERR_NETWORK;
}

export const isProdEnv = () => process.env.NODE_ENV === 'production';

export function logInfo(message: string): void {
  if (!isProdEnv()) console.info(message);
}

export function logWarn(error: Error | unknown, message: string): void {
  if (!isProdEnv()) console.warn(message, error);
}

export function logError(
  error: Error | (Error & { digest?: string }) | unknown,
  message: string
): void {
  if (!isProdEnv()) {
    console.error(message, error);
    const digest =
      error && typeof error === 'object' && 'digest' in error
        ? (error as { digest: string }).digest
        : undefined;
    if (digest) {
      console.error('NextJs Digest', digest);
    }
  }
}

/** Whether an error gets reported to Sentry: only in production, and never for 403 Forbidden errors. */
export function shouldSendToSentry(error: unknown): boolean {
  return isProdEnv() && !isForbiddenError(error);
}

/** Creates an ID in Sentry's event ID format (32 hex characters), so it can be shown before the event is sent. */
export function createSentryEventId(): string {
  return crypto.randomUUID().replaceAll('-', '');
}

/** Reports the error to Sentry in production and returns its event ID, or undefined when it isn't reported. Pass `eventId` to choose the ID up front. */
export function sendErrorToSentry(
  error: unknown,
  eventId?: string
): string | undefined {
  if (!shouldSendToSentry(error)) return undefined;

  if (eventId) {
    return captureException(error, { event_id: eventId });
  }
  return captureException(error);
}
