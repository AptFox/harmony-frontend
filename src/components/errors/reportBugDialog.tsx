'use client';

import { ReactNode } from 'react';
import { Bug } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  GITHUB_BUG_REPORT_URL,
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
} from '@/lib/links';

const openSourceTip = (
  <>
    Harmony is open source.{' '}
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="underline"
    >
      You might be able to fix the bug yourself.
    </a>
  </>
);

const bugReportTips: { key: string; content: ReactNode }[] = [
  {
    key: 'existing',
    content:
      'Check the pre-existing issues first. Yours may have already been reported.',
  },
  {
    key: 'screenshots',
    content: 'Take a screenshot.',
  },
  {
    key: 'describe',
    content:
      'Describe what you were doing, what happened, and what should have happened.',
  },
  {
    key: 'account',
    content: "You'll need a GitHub account to report bugs.",
  },
];

const drawerTrigger = (
  <Button
    variant="ghost"
    className="h-10 flex-1 border border-transparent text-lg font-semibold [&_svg]:size-5"
  >
    <Bug />
    Report bug
  </Button>
);

/** Dialog explaining how to report a bug on GitHub; defaults to the drawer's trigger and a blank bug report. */
export default function ReportBugDialog({
  trigger = drawerTrigger,
  reportUrl = GITHUB_BUG_REPORT_URL,
}: {
  trigger?: ReactNode;
  reportUrl?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-w-115 flex-col bg-secondary">
        <DialogHeader>
          <DialogTitle>Report bug</DialogTitle>
          <DialogDescription>{openSourceTip}</DialogDescription>
        </DialogHeader>
        <ul className="text-sm">
          {bugReportTips.map(({ key, content }) => (
            <li
              key={key}
              className="rounded-md border border-transparent p-2 even:border-primary/50 even:bg-primary/10"
            >
              {content}
            </li>
          ))}
        </ul>
        <DialogFooter className="gap-2">
          <Button variant="outline" asChild>
            <a href={reportUrl} target="_blank" rel="noopener noreferrer">
              Report a new bug
            </a>
          </Button>
          <Button asChild>
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              View issues
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
