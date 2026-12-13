import { fireEvent, render, screen } from '@testing-library/react';
import ReportBugDialog from './reportBugDialog';
import {
  GITHUB_BUG_REPORT_URL,
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
} from '@/lib/links';

/** Renders the drawer item and opens its dialog. */
function openDialog() {
  render(<ReportBugDialog />);
  fireEvent.click(screen.getByRole('button', { name: 'Report bug' }));
}

describe('ReportBugDialog', () => {
  it('opens a dialog with bug reporting tips', () => {
    openDialog();

    expect(
      screen.getByRole('dialog', { name: 'Report bug' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Check the pre-existing issues first/)
    ).toBeInTheDocument();
  });

  it('links to a blank bug report form in a new tab by default', () => {
    openDialog();

    const reportLink = screen.getByRole('link', { name: 'Report a new bug' });
    expect(reportLink).toHaveAttribute('href', GITHUB_BUG_REPORT_URL);
    expect(reportLink).toHaveAttribute('target', '_blank');
  });

  it('links to the existing issues', () => {
    openDialog();

    expect(screen.getByRole('link', { name: 'View issues' })).toHaveAttribute(
      'href',
      GITHUB_ISSUES_URL
    );
  });

  it('links to the repo from the open source note', () => {
    openDialog();

    expect(
      screen.getByRole('link', {
        name: 'You might be able to fix the bug yourself.',
      })
    ).toHaveAttribute('href', GITHUB_REPO_URL);
  });

  it('opens from a custom trigger and links to the given report URL', () => {
    const prefilledReportUrl = `${GITHUB_BUG_REPORT_URL}&title=prefilled`;
    render(
      <ReportBugDialog
        trigger={<button type="button">Custom trigger</button>}
        reportUrl={prefilledReportUrl}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Custom trigger' }));

    expect(
      screen.getByRole('link', { name: 'Report a new bug' })
    ).toHaveAttribute('href', prefilledReportUrl);
  });
});
