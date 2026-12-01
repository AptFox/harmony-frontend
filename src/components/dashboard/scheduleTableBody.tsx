import { TableBody, TableCell, TableRow } from '@/components/ui/table';
import { AvailabilityMap } from '@/types/ScheduleTypes';
import { scrollCellToCenterOfTable } from '@/lib/utils';

/**
 * Hour-by-day grid of a single player's availability, shared by the schedule
 * table and the schedule dialog preview. Scrolls the first available hour into view.
 */
export default function ScheduleTableBody({
  availabilityMap,
  currentDayOfWeek,
  twelveHourClock,
  firstAvailableSlotCoordinate,
}: {
  availabilityMap: AvailabilityMap;
  currentDayOfWeek: string;
  twelveHourClock: boolean;
  firstAvailableSlotCoordinate: string | undefined;
}) {
  return (
    <TableBody>
      {Array.from(availabilityMap.entries()).map(
        ([hourOfDay, mapOfHourStatus]) => (
          <TableRow key={hourOfDay.absHourStr} className="border-0">
            {Array.from(mapOfHourStatus.entries()).map(([day, hourStatus]) => {
              const slotCoordinate = `${day}-${hourOfDay.absHourStr}`;
              const hourStr = twelveHourClock
                ? hourOfDay.twelveHourStr
                : hourOfDay.absHourStr;
              const isToday = day === currentDayOfWeek;
              return (
                <TableCell
                  key={slotCoordinate}
                  ref={
                    slotCoordinate === firstAvailableSlotCoordinate
                      ? scrollCellToCenterOfTable
                      : undefined
                  }
                  data-available={hourStatus.isAvailable}
                  className={`text-center p-0.5 ${hourStatus.isAvailable ? 'bg-primary/40' : isToday ? 'bg-primary/10' : 'border-b-1 bg-none'} ${isToday ? 'border-x border-primary' : ''}`}
                >
                  <span className="relative">
                    {!hourStatus.isTimeOff &&
                      (hourStatus.isAvailable ? (
                        <span className="text-sm font-mono text-white font-bold text-shadow-[0_3px_3px_rgba(0,0,0,0.9)]">
                          {hourStr}
                        </span>
                      ) : (
                        <span className="text-sm font-mono text-muted-foreground font-extralight">
                          {hourStr}
                        </span>
                      ))}
                    {hourStatus.isTimeOff && (
                      <span className="text-sm font-mono text-primary font-bold text-shadow-[0_3px_3px_rgba(0,0,0,0.9)]">
                        TO
                      </span>
                    )}
                  </span>
                </TableCell>
              );
            })}
          </TableRow>
        )
      )}
    </TableBody>
  );
}
