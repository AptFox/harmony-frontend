import { ReactNode } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import { formatWeekRange } from '@/lib/availabilityUtils';
import { WeekNavigation } from '@/hooks/useWeekNavigation';

const weekNavButtonClassName = 'size-9 shrink-0 p-0 [&_svg]:size-5';

/**
 * Floating table caption with back and forward week buttons at its edges and, between them,
 * the given icons above the shown week's date range.
 */
export default function FloatingIconCaption({
  weekNavigation,
  children,
}: {
  weekNavigation: WeekNavigation;
  children: ReactNode;
}) {
  const {
    weekStart,
    canGoToPreviousWeek,
    canGoToNextWeek,
    goToPreviousWeek,
    goToNextWeek,
  } = weekNavigation;

  return (
    <FloatingTableCaption>
      <div className="flex items-center justify-between gap-2 px-2">
        <Button
          variant="outline"
          aria-label="Previous week"
          className={weekNavButtonClassName}
          disabled={!canGoToPreviousWeek}
          onClick={goToPreviousWeek}
        >
          <ChevronLeftIcon />
        </Button>
        <div className="flex min-w-0 flex-col items-center justify-center gap-1">
          <div className="flex items-center gap-2">{children}</div>
          <Separator />
          <span className="max-w-full truncate">
            {formatWeekRange(weekStart)}
          </span>
        </div>
        <Button
          variant="outline"
          aria-label="Next week"
          className={weekNavButtonClassName}
          disabled={!canGoToNextWeek}
          onClick={goToNextWeek}
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </FloatingTableCaption>
  );
}
