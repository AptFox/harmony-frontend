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
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center">
      <div className="flex flex-row justify-center">
        <PageLoadingCard message="Logging you in..." />
      </div>
    </div>
  );
}
