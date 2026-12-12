'use client';

import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { buildNewIssueUrl } from '@/lib/links';

/** Outline button that opens a pre-filled GitHub bug report for the current page in a new tab. */
export default function ReportIssueButton({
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
    <Button variant="outline" asChild>
      <a href={newIssueUrl} target="_blank" rel="noopener noreferrer">
        Report issue
      </a>
    </Button>
  );
}
