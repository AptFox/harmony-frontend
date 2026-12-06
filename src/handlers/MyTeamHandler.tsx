'use client';
import { useOrganization } from '@/contexts';
import TeamScheduleCard from '@/components/dashboard/teamScheduleCard';
import FranchiseScheduleCard from '@/components/dashboard/franchiseScheduleCard';
import TeamEligibilityCard from '@/components/dashboard/teamEligibilityCard';
import FranchiseEligibilityCard from '@/components/dashboard/franchiseEligibilityCard';

/** The "My team" page: the team's and franchise's schedules, then their eligibility. */
export default function MyTeamHandler() {
  const { selectedOrg } = useOrganization();

  return (
    selectedOrg && (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <TeamScheduleCard
          orgId={selectedOrg.id}
          orgTimeZoneId={selectedOrg.timeZoneId}
        />
        <FranchiseScheduleCard
          orgId={selectedOrg.id}
          orgTimeZoneId={selectedOrg.timeZoneId}
        />
        <TeamEligibilityCard orgId={selectedOrg.id} />
        <FranchiseEligibilityCard orgId={selectedOrg.id} />
      </div>
    )
  );
}
