'use client';

import { useEffect } from 'react';
import { useAuth } from '@/contexts';
import { useRouter } from 'next/navigation';
import PageLoadingCard from '@/components/branding/pageLoadingCard';

export default function OAuthCallbackHandler() {
  const router = useRouter();
  const { accessToken } = useAuth();

  useEffect(() => {
    if (accessToken) router.replace('/my-schedule');
  }, [accessToken, router]);

  return (
    <main className="flex flex-col items-center justify-center h-[60vh]">
      <PageLoadingCard message="Logging you in..." />
    </main>
  );
}
