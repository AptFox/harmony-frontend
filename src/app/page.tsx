import { Button } from '@/components/ui/button';
import Link from 'next/link';
import MascotCard from '@/components/branding/mascotCard';
import PageContainer from '@/components/layout/pageContainer';

export default function Home() {
  return (
    <PageContainer>
      <main className="flex flex-col items-center justify-center h-[60vh]">
        <MascotCard>
          <Link href="/login" className="no-underline">
            <Button variant="default">
              <span className="font-semibold text-lg">Try it now!</span>
            </Button>
          </Link>
        </MascotCard>
      </main>
    </PageContainer>
  );
}
