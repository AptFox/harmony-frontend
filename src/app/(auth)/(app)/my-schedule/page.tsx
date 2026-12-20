import type { Metadata } from 'next';
import MyScheduleHandler from '@/handlers/MyScheduleHandler';
import { getAppPageTabTitle } from '@/components/navigation/appPages';

export const metadata: Metadata = {
  title: getAppPageTabTitle('/my-schedule'),
};

export default function MySchedule() {
  return <MyScheduleHandler />;
}
