'use client';
import AppShellHandler from '@/handlers/AppShellHandler';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShellHandler>{children}</AppShellHandler>;
}
