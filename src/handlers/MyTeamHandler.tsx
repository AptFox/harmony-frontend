'use client';
import { useOrganization } from '@/contexts';
import FranchiseScheduleCard from '@/components/dashboard/franchiseScheduleCard';
import EligibilityCard from '@/components/dashboard/eligibilityCard';

/** The "My team" page: the franchise's schedules and eligibility, each opening on the player's own team. */
export default function MyTeamHandler() {
  const { selectedOrg } = useOrganization();

  return (
    selectedOrg && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <FranchiseScheduleCard
          orgId={selectedOrg.id}
          orgTimeZoneId={selectedOrg.timeZoneId}
        />
        <EligibilityCard orgId={selectedOrg.id} />
      </div>
    )
  );
}
