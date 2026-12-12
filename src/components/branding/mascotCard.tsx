import { type ReactNode } from 'react';
import HarmonyMascot from '@/components/branding/harmonyMascot';
import HarmonyHeader from '@/components/branding/harmonyHeader';
import HarmonySubHeader from '@/components/branding/harmonySubHeader';
import HarmonyTagline from '@/components/branding/harmonyTagline';

/** Branding card with the mascot, header, subtitle and a two-line tagline area above the given action. */
export default function MascotCard({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-lg bg-secondary w-sm p-8 border">
      <HarmonyMascot />
      <HarmonyHeader />
      <HarmonySubHeader />
      <HarmonyTagline className="flex items-center justify-center" />
      <div className="mt-4 flex items-center">{children}</div>
    </div>
  );
}
