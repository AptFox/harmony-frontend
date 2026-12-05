import HarmonyMascot from '@/components/branding/harmonyMascot';
import { Spinner } from '@/components/ui/spinner';

/** Full-page loading card showing the Harmony logo above a message and spinner. */
export default function PageLoadingCard({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 bg-secondary rounded-lg p-8 border">
      <HarmonyMascot width={64} height={64} />
      <div className="flex flex-row items-center">
        <span className="text-xl font-bold">{message}</span>
        <Spinner className="ml-4 size-8 stroke-primary" />
      </div>
    </div>
  );
}
