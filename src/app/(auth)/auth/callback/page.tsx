'use client';

import OAuthCallbackHandler from '@/handlers/OAuthCallbackHandler';
import PageContainer from '@/components/layout/pageContainer';

export default function OAuthCallback() {
  return (
    <PageContainer>
      <OAuthCallbackHandler />
    </PageContainer>
  );
}
