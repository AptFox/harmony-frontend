'use client';
import {
  AuthContextProvider,
  OrganizationContextProvider,
  ScheduleContextProvider,
  UserContextProvider,
} from '@/contexts';

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthContextProvider>
      <UserContextProvider>
        <OrganizationContextProvider>
          <ScheduleContextProvider>{children}</ScheduleContextProvider>
        </OrganizationContextProvider>
      </UserContextProvider>
    </AuthContextProvider>
  );
}
