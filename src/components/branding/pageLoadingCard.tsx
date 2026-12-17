import MascotCard from '@/components/branding/mascotCard';
import { Spinner } from '@/components/ui/spinner';

/** Full-page loading card matching the login card, with the message and spinner in place of the subtitle. */
export default function PageLoadingCard({ message }: { message: string }) {
  const messageWithSpinner = (
    <span className="flex items-center gap-2">
      {message}
      <Spinner className="size-5 stroke-primary" />
    </span>
  );

  return <MascotCard subtitle={messageWithSpinner} />;
}
