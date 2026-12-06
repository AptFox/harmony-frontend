import { useState } from 'react';
import Image from 'next/image';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@/contexts';
import { usePlayer } from '@/hooks/usePlayer';
import DashboardCard from '@/components/dashboard/dashboardCard';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

type PlayerDetail = {
  label: string;
  value: string | number | undefined;
};

export default function PlayerCard({ orgId }: { orgId: string | undefined }) {
  const { player, isLoading } = usePlayer(orgId);
  const { user, avatarUrl } = useUser();
  const [isCollapsedOnMobile, setIsCollapsedOnMobile] = useState(true);
  const cardTitle = player ? `${player.name} Details` : 'Player Details';

  const avatar = avatarUrl && (
    <div className="shrink-0 rounded-full border-3 border-primary-foreground">
      <Image
        src={avatarUrl}
        alt={`${user?.displayName}'s avatar`}
        width={64}
        height={64}
        loading="eager"
        className="rounded-full"
      />
    </div>
  );

  const collapseToggle = () => (
    <Button
      variant="ghost"
      size="icon"
      className="md:hidden"
      aria-label={isCollapsedOnMobile ? 'Show details' : 'Hide details'}
      aria-expanded={!isCollapsedOnMobile}
      onClick={() => setIsCollapsedOnMobile(!isCollapsedOnMobile)}
    >
      {isCollapsedOnMobile ? <ChevronDown /> : <ChevronUp />}
    </Button>
  );

  const playerDetails: PlayerDetail[] = [
    { label: 'Eligible through', value: player?.eligibleThrough ?? 'N/A' },
    { label: 'Scrim points', value: player?.currentScrimPoints ?? 'N/A' },
    { label: 'Salary', value: player?.salary ?? 'N/A' },
    { label: 'Player name', value: player?.name },
    { label: 'Slot', value: player?.slot ?? 'N/A' },
    {
      label: 'Team role',
      value: player?.teamRole ? player.teamRole : 'Player',
    },
    {
      label: 'Franchise',
      value: player?.team ? player.team.franchise.name : 'N/A',
    },
    {
      label: 'Skill Group',
      value: player?.team ? player.team.skillGroup.name : 'N/A',
    },
    {
      label: 'Organization',
      value: player?.organization.name + ` (${player?.organization.acronym})`,
    },
  ];

  return (
    orgId && (
      <DashboardCard
        title={cardTitle}
        titleImage={avatar}
        secondElement={collapseToggle}
        childrenClassName={isCollapsedOnMobile && 'hidden md:flex'}
        parentClassName="flex-auto"
        isLoading={isLoading}
        skeletonRows={playerDetails.length}
      >
        <div className="flex-1 py-0.5 px-1 [&>div]:h-full">
          <Table className="h-full border-separate border-spacing-0 font-mono text-sm">
            <TableBody>
              {playerDetails.map(({ label, value }) => (
                <TableRow
                  key={label}
                  className="hover:bg-transparent even:*:bg-primary/10 even:*:border-y even:*:border-primary/50 even:*:first:rounded-l-md even:*:first:border-l even:*:last:rounded-r-md even:*:last:border-r"
                >
                  <TableCell className="whitespace-nowrap">{label}:</TableCell>
                  <TableCell>{value}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DashboardCard>
    )
  );
}
