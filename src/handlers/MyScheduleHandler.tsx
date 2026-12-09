'use client';
import { useOrganization } from '@/contexts';
import ScheduleTable from '@/components/dashboard/scheduleTable';
import TimeOffTable from '@/components/dashboard/timeOffTable';
import PlayerCard from '@/components/dashboard/playerCard';

/** The "My schedule" page: the player's details, schedule and time off. */
export default function MyScheduleHandler() {
  const { selectedOrg } = useOrganization();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {selectedOrg && (
        <div className="md:col-span-2">
          <PlayerCard orgId={selectedOrg.id} />
        </div>
      )}
      <ScheduleTable />
      <TimeOffTable />
    </div>
  );
}
