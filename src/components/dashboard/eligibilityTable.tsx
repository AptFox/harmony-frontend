import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { PlayerEligibility } from '@/types/OrganizationTypes';

/** Rows of player names and how long each stays eligible, shared by the team and franchise eligibility cards. */
export default function EligibilityTable({
  eligibility,
}: {
  eligibility: PlayerEligibility[] | undefined;
}) {
  return (
    <div className="flex-1 py-0.5 px-1">
      <Table className="border-separate border-spacing-0 font-mono text-sm">
        <TableBody>
          {eligibility?.map(({ playerId, playerName, eligibleThrough }) => (
            <TableRow
              key={playerId}
              className="hover:bg-transparent even:*:bg-primary/10 even:*:border-y even:*:border-primary/50 even:*:first:rounded-l-md even:*:first:border-l even:*:last:rounded-r-md even:*:last:border-r"
            >
              <TableCell className="truncate">{playerName}</TableCell>
              <TableCell className="whitespace-nowrap text-right">
                {eligibleThrough ?? 'N/A'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
