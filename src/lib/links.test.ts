import {
  buildNewIssueUrl,
  GITHUB_ISSUES_URL,
  MAX_ERROR_MESSAGE_LENGTH,
  toOneLineErrorMessage,
} from './links';

/** Parses a new-issue URL into its base, template, title and description. */
function parseIssueUrl(url: string) {
  const parsed = new URL(url);
  return {
    base: `${parsed.origin}${parsed.pathname}`,
    template: parsed.searchParams.get('template'),
    title: parsed.searchParams.get('title'),
    description: parsed.searchParams.get('description'),
  };
}

describe('buildNewIssueUrl', () => {
  it('links to a new bug report in the frontend repo', () => {
    const url = buildNewIssueUrl({ errorCode: '500', pagePath: '/team' });

    const { base, template } = parseIssueUrl(url);
    expect(base).toBe(`${GITHUB_ISSUES_URL}/new`);
    expect(template).toBe('bug_report.yml');
  });

  it('puts the error code and page in the title and description', () => {
    const url = buildNewIssueUrl({
      errorCode: '503',
      pagePath: '/my-schedule',
    });

    const { title, description } = parseIssueUrl(url);
    expect(title).toBe('[BUG]: Error 503 on /my-schedule');
    expect(description).toContain('Error: 503');
    expect(description).toContain('Page: /my-schedule');
    expect(description).toContain('What happened?');
  });

  it('includes the Sentry error ID and message when given', () => {
    const url = buildNewIssueUrl({
      errorCode: '500',
      pagePath: '/team',
      errorId: 'abc123',
      errorMessage: 'TypeError: x is undefined',
    });

    const { description } = parseIssueUrl(url);
    expect(description).toContain('errorId: abc123');
    expect(description).toContain('Message: TypeError: x is undefined');
  });

  it('leaves out the error ID and message when not given', () => {
    const url = buildNewIssueUrl({ errorCode: '500', pagePath: '/team' });

    const { description } = parseIssueUrl(url);
    expect(description).not.toContain('errorId');
    expect(description).not.toContain('Message');
  });

  it('labels a missing error code as unknown', () => {
    const url = buildNewIssueUrl({ errorCode: undefined, pagePath: '/error' });

    expect(parseIssueUrl(url).title).toBe('[BUG]: Error unknown on /error');
  });
});

describe('toOneLineErrorMessage', () => {
  it('flattens line breaks and repeated whitespace', () => {
    expect(toOneLineErrorMessage('Error: bad\n  thing\thappened ')).toBe(
      'Error: bad thing happened'
    );
  });

  it('keeps a message at the maximum length unchanged', () => {
    const message = 'a'.repeat(MAX_ERROR_MESSAGE_LENGTH);

    expect(toOneLineErrorMessage(message)).toBe(message);
  });

  it('cuts a longer message and adds an ellipsis', () => {
    const message = 'a'.repeat(MAX_ERROR_MESSAGE_LENGTH + 50);

    expect(toOneLineErrorMessage(message)).toBe(
      `${'a'.repeat(MAX_ERROR_MESSAGE_LENGTH)}…`
    );
  });
});
