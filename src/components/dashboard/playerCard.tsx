import { usePlayer } from '@/hooks/usePlayer';
import DashboardCard from '@/components/dashboard/dashboardCard';
import ScheduleTableSkeleton from '@/components/dashboard/scheduleTableSkeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

export default function PlayerCard({ orgId }: { orgId: string | undefined }) {
  const { player, isLoading } = usePlayer(orgId);
  const cardTitle = player ? `${player.name} Details` : 'Player Details';

  const rows: [string, string | number | undefined][] = [
    [
      'Organization',
      player?.organization.name + ` (${player?.organization.acronym})`,
    ],
    ['Skill Group', player?.team ? player.team.skillGroup.name : 'N/A'],
    ['Franchise', player?.team ? player.team.franchise.name : 'N/A'],
    ['Player name', player?.name],
    ['Team role', player?.teamRole ? player.teamRole : 'Player'],
    ['Salary', player?.salary ?? 'N/A'],
    ['Slot', player?.slot ?? 'N/A'],
    ['Scrim points', player?.currentScrimPoints ?? 'N/A'],
    ['Eligible through', player?.eligibleThrough ?? 'N/A'],
  ];

  return (
    orgId && (
      <DashboardCard
        title={cardTitle}
        parentClassName="flex-auto max-w-[543px]"
        childrenClassName="max-h-96 min-h-54"
      >
        {isLoading ? (
          <ScheduleTableSkeleton />
        ) : (
          <div className="p-4">
            {/* border-separate lets cells have rounded corners and gaps between rows,
                matching the ScheduleTableRowSkeleton look */}
            <Table className="font-mono text-sm rounded-md">
              <TableBody>
                {rows.map(([label, value]) => (
                  <TableRow
                    key={label}
                    className="border-0 hover:bg-transparent *:bg-primary/10 even:*:bg-primary/40 *:border *:border-primary/65"
                  >
                    <TableCell className="py-1.5">{label}:</TableCell>
                    <TableCell className="py-1.5">{value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </DashboardCard>
    )
  );
}
