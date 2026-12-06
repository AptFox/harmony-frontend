'use client';
import { useOrganization } from '@/contexts';
import ScheduleTable from '@/components/dashboard/scheduleTable';
import TimeOffTable from '@/components/dashboard/timeOffTable';
import PlayerCard from '@/components/dashboard/playerCard';
import PlayerStatCards from '@/components/dashboard/playerStatCards';

/** The "My schedule" page: the player's details, schedule and time off. */
export default function MyScheduleHandler() {
  const { selectedOrg } = useOrganization();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {selectedOrg && <PlayerCard orgId={selectedOrg.id} />}
      <div className="flex flex-col gap-2">
        {selectedOrg && <PlayerStatCards orgId={selectedOrg.id} />}
        <ScheduleTable />
      </div>
      <TimeOffTable />
    </div>
  );
}
