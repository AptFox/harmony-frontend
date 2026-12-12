'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  getErrorMessage,
  getRandomErrorSubtitle,
} from '@/lib/errors/errorUtils';
import { logError, sendErrorToSentry } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import HarmonyMascot from '@/components/branding/harmonyMascot';
import PageContainer from '@/components/layout/pageContainer';
import ReportIssueButton from '@/components/errors/reportIssueButton';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const router = useRouter();
  const redirectToHomePage = () => {
    router.replace('/');
  };
  const [sentryErrorId, setSentryErrorId] = useState<string | undefined>();
  useEffect(() => {
    logError(error, 'Frontend Crash');
    setSentryErrorId(sendErrorToSentry(error));
  }, [error]);

  const header = getErrorMessage('500');
  const subtitle = getRandomErrorSubtitle();

  return (
    <PageContainer>
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
        <div className="flex flex-col gap-1 items-center rounded-lg bg-secondary w-sm p-8 border">
          <HarmonyMascot />
          <h2 className="text-lg text-center font-bold text-wrap">{header}</h2>
          <p className="text-center text-muted-foreground">{subtitle}</p>
          <div className="flex flex-wrap justify-center gap-2 mt-4">
            <Button variant="default" onClick={() => reset()}>
              Try again
            </Button>
            <Button variant="outline" onClick={redirectToHomePage}>
              Go Home
            </Button>
            <ReportIssueButton
              errorCode="500"
              errorId={sentryErrorId}
              errorMessage={`${error.name}: ${error.message}`}
            />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
