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
 * Scrolls the table's own scroll container so `cell` is vertically centered,
 * without scrolling the window (unlike `scrollIntoView`).
 */
export function scrollCellToCenterOfTable(cell: HTMLTableCellElement | null) {
  const scrollContainer = cell?.closest('table')?.parentElement;
  if (!cell || !scrollContainer) return;
  const cellRect = cell.getBoundingClientRect();
  const containerRect = scrollContainer.getBoundingClientRect();
  const cellOffsetFromContainerTop = cellRect.top - containerRect.top;
  const centeringOffset = (containerRect.height - cellRect.height) / 2;
  scrollContainer.scrollTop += cellOffsetFromContainerTop - centeringOffset;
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

export function sendErrorToSentry(error: unknown): void {
  if (!isProdEnv()) return;
  if (isForbiddenError(error)) return;

  captureException(error);
}
