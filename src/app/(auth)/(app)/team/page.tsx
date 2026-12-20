import type { Metadata } from 'next';
import MyTeamHandler from '@/handlers/MyTeamHandler';
import { getAppPageTabTitle } from '@/components/navigation/appPages';

export const metadata: Metadata = {
  title: getAppPageTabTitle('/team'),
};

export default function MyTeam() {
  return <MyTeamHandler />;
}
