import CardSkeleton from '@/components/dashboard/cardSkeleton';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { PlayerEligibility } from '@/types/OrganizationTypes';

const ROW_HEIGHT_PX = 37;
export const ELIGIBILITY_CARD_ROWS = 7;

/**
 * Rows of player names and how long each stays eligible, shared by the eligibility cards.
 * Loading and loaded states are both at least `minRows` rows tall so the card doesn't jump.
 */
export default function EligibilityTable({
  eligibility,
  minRows,
  showSkeleton,
}: {
  eligibility: PlayerEligibility[] | undefined;
  minRows: number;
  showSkeleton: boolean;
}) {
  return (
    <div
      className="flex flex-1 flex-col py-0.5 px-1"
      style={{ minHeight: minRows * ROW_HEIGHT_PX }}
    >
      {showSkeleton ? (
        <CardSkeleton rows={minRows} />
      ) : (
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
      )}
    </div>
  );
}
