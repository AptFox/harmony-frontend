'use client';
import { useUser, useAuth } from '@/contexts';
import { toast } from 'sonner';
import { ReactNode, useEffect } from 'react';
import { isApiRateLimitError, isNoAccessTokenError } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useInitialTimeZone } from '@/hooks/useInitialTimeZone';
import PageLoadingCard from '@/components/branding/pageLoadingCard';
import HarmonyMascot from '@/components/branding/harmonyMascot';
import NavDrawer from '@/components/navigation/navDrawer';
import NavPageTitle from '@/components/navigation/navPageTitle';
import PageContainer from '@/components/layout/pageContainer';

/** Shell for the logged-in pages: shows the user loading and error states, then a full-width sticky nav bar above the page. */
export default function AppShellHandler({ children }: { children: ReactNode }) {
  const { user, isLoading: isLoadingUser, isError: isErrorUser } = useUser();
  const { logout } = useAuth();

  useInitialTimeZone();

  useEffect(() => {
    if (isLoadingUser) return;
    if (isNoAccessTokenError(isErrorUser)) return;
    if (isErrorUser) {
      // TODO: centralize error to toasts logic
      if (isApiRateLimitError(isErrorUser)) {
        toast.error('Something went wrong');
        return;
      }
      toast.error(
        `${(isErrorUser as Error).name}: ${(isErrorUser as Error).message}`
      );
    }
  }, [isLoadingUser, isErrorUser]);

  const logoutButton = (): ReactNode => {
    return (
      <Button className="m-2" onClick={logout}>
        Logout
      </Button>
    );
  };

  return (
    <>
      {user && (
        <nav className="sticky top-0 z-30 w-full border-b bg-secondary shadow-md">
          <div className="px-2 sm:px-6 lg:px-8">
            <div className="mx-auto grid max-w-232 grid-cols-[1fr_auto_1fr] items-center gap-2 p-2">
              <div className="justify-self-start">
                <HarmonyMascot width={40} height={40} />
              </div>
              <NavPageTitle />
              <div className="col-start-3 justify-self-end">
                <NavDrawer />
              </div>
            </div>
          </div>
        </nav>
      )}
      <PageContainer className="pt-2">
        <div className="flex flex-col w-full max-w-232 mx-auto">
          <div className="flex flex-col h-full space-y-2">
            {isLoadingUser && (
              <div className="flex flex-col items-center justify-center h-[60vh]">
                <PageLoadingCard message="Loading..." />
              </div>
            )}
            {isErrorUser && (
              <div className="flex flex-col h-full justify-center">
                <div className="flex flex-row justify-center bg-primary/45 rounded-lg p-8 border border-primary">
                  <div className="flex flex-col justify-center items-center">
                    <span className="text-xl font-bold">
                      Error loading user data
                    </span>
                    <span className="text-md text-muted-foreground">
                      Try logging out and back in
                    </span>
                    {logoutButton()}
                  </div>
                </div>
              </div>
            )}
            {user && children}
          </div>
        </div>
      </PageContainer>
    </>
  );
}
