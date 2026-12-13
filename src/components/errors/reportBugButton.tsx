'use client';

import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import ReportBugDialog from '@/components/errors/reportBugDialog';
import { buildNewIssueUrl } from '@/lib/links';

/** Outline button that opens the bug report dialog with a report pre-filled for the current page and error. */
export default function ReportBugButton({
  errorCode,
  errorId,
  errorMessage,
}: {
  errorCode?: string;
  errorId?: string;
  errorMessage?: string;
}) {
  const pagePath = usePathname();
  const newIssueUrl = buildNewIssueUrl({
    errorCode,
    pagePath,
    errorId,
    errorMessage,
  });

  return (
    <ReportBugDialog
      trigger={<Button variant="outline">Report bug</Button>}
      reportUrl={newIssueUrl}
    />
  );
}
