'use client';

import ErrorHandler from '@/handlers/ErrorHandler';
import PageContainer from '@/components/layout/pageContainer';

export default function ErrorPage() {
  return (
    <PageContainer>
      <ErrorHandler />
    </PageContainer>
  );
}
