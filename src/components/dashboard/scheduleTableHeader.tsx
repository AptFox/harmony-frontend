import { TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  formatDateToCurrentLocale,
  sortedDaysOfWeek,
} from '@/lib/availabilityUtils';
import { DayOfWeekToDatesMap } from '@/types/ScheduleTypes';

const dateVisibilityClasses = {
  sm: { dayNumberOnly: '@sm:hidden', fullDate: 'hidden @sm:inline' },
  md: { dayNumberOnly: '@md:hidden', fullDate: 'hidden @md:inline' },
  never: { dayNumberOnly: '', fullDate: 'hidden' },
};

/** Height of a schedule header row (a two-line day cell plus today's borders); other table headers reuse it to match. */
export const headerRowHeightClassName = 'h-[46px]';

const headerCellClassName =
  'px-0 h-6 text-center text-primary-foreground font-semibold font-mono';

/**
 * Sticky day-of-week header shared by the schedule tables. Narrow containers
 * show only the day number so columns don't crowd; from the `fullDatesFrom`
 * container size up, the full date is shown, or never with `never`. Day cells keep a two-line height,
 * so with `showDates` off the day name is vertically centered.
 */
export default function ScheduleTableHeader({
  currentDayOfWeek,
  dayOfWeekToDatesMap,
  fullDatesFrom,
  showHourColumn = false,
  showDates = true,
}: {
  currentDayOfWeek: string;
  dayOfWeekToDatesMap: DayOfWeekToDatesMap;
  fullDatesFrom: keyof typeof dateVisibilityClasses;
  showHourColumn?: boolean;
  showDates?: boolean;
}) {
  const { dayNumberOnly, fullDate } = dateVisibilityClasses[fullDatesFrom];

  return (
    <TableHeader className="sticky top-0 z-10 bg-secondary shadow-lg/30">
      <TableRow className={headerRowHeightClassName}>
        {showHourColumn && (
          <TableHead
            className={`w-px whitespace-nowrap ${headerCellClassName}`}
          >
            Hr
          </TableHead>
        )}
        {sortedDaysOfWeek.map((day) => (
          <TableHead key={day} className={headerCellClassName}>
            <div
              className={`box-content flex h-10 flex-col justify-center ${currentDayOfWeek === day ? 'border-y-3 border-primary bg-primary/45' : ''}`}
            >
              {showDates && (
                <div>
                  <span className="text-xs text-muted-foreground font-extralight text-shadow-subtle">
                    <span className={dayNumberOnly}>
                      {formatDateToCurrentLocale(
                        dayOfWeekToDatesMap.get(day),
                        undefined,
                        { day: 'numeric' }
                      )}
                    </span>
                    <span className={fullDate}>
                      {formatDateToCurrentLocale(dayOfWeekToDatesMap.get(day))}
                    </span>
                  </span>
                </div>
              )}
              <div>{day}</div>
            </div>
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}
