'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts';
import { useEffect } from 'react';
import LoginButton from '@/components/auth/LoginButton';
import MascotCard from '@/components/branding/mascotCard';

export default function LoginHandler() {
  const router = useRouter();
  const { accessToken, isLoading, triggerDiscordOAuth } = useAuth();

  useEffect(() => {
    if (accessToken) {
      router.replace('/my-schedule');
    }
  }, [accessToken, router]);

  return (
    <main className="flex flex-col items-center justify-center h-[60vh]">
      <MascotCard>
        <LoginButton onClickFn={triggerDiscordOAuth} isLoading={isLoading} />
      </MascotCard>
    </main>
  );
}
