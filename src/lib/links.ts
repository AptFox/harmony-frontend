export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://harmony-schedlr.com';

export const GITHUB_REPO_URL = 'https://github.com/AptFox/harmony-frontend';
export const GITHUB_ISSUES_URL = `${GITHUB_REPO_URL}/issues`;
export const BUG_REPORT_TEMPLATE = 'bug_report.yml';
export const GITHUB_BUG_REPORT_URL = `${GITHUB_ISSUES_URL}/new?template=${BUG_REPORT_TEMPLATE}`;

export const MAX_ERROR_MESSAGE_LENGTH = 100;

/** Flattens an error message onto one line and cuts it to MAX_ERROR_MESSAGE_LENGTH characters. */
export function toOneLineErrorMessage(errorMessage: string): string {
  const oneLine = errorMessage.replace(/\s+/g, ' ').trim();
  if (oneLine.length <= MAX_ERROR_MESSAGE_LENGTH) return oneLine;
  return `${oneLine.slice(0, MAX_ERROR_MESSAGE_LENGTH)}…`;
}

/** Builds a link to a new bug report whose title and description are pre-filled with the error code, page, Sentry error ID and message. */
export function buildNewIssueUrl({
  errorCode,
  pagePath,
  errorId,
  errorMessage,
}: {
  errorCode: string | undefined;
  pagePath: string;
  errorId?: string;
  errorMessage?: string;
}): string {
  const errorLabel = errorCode ?? 'unknown';
  const descriptionLines = [`Error: ${errorLabel}`, `Page: ${pagePath}`];
  if (errorId) {
    descriptionLines.push(`errorId: ${errorId}`);
  }
  if (errorMessage) {
    descriptionLines.push(`Message: ${toOneLineErrorMessage(errorMessage)}`);
  }
  descriptionLines.push('', 'What happened?', '');

  const params = new URLSearchParams({
    template: BUG_REPORT_TEMPLATE,
    title: `[BUG]: Error ${errorLabel} on ${pagePath}`,
    description: descriptionLines.join('\n'),
  });
  return `${GITHUB_ISSUES_URL}/new?${params.toString()}`;
}
