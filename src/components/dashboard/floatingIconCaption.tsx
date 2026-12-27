import { ReactNode } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleHelp,
  LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';
import { formatWeekRange } from '@/lib/availabilityUtils';
import { WeekNavigation } from '@/hooks/useWeekNavigation';

const weekNavButtonClassName = 'size-9 shrink-0 p-0 [&_svg]:size-5';

/**
 * Floating table caption with back and forward week buttons at its edges and, between them, an icon
 * (help by default) that reveals its content in a popover, above the shown week's date range.
 */
export default function FloatingIconCaption({
  label,
  icon: Icon = CircleHelp,
  iconText,
  weekNavigation,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  iconText?: string;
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
          <Popover>
            <PopoverTrigger
              aria-label={label}
              className="flex shrink-0 items-center justify-center gap-1"
            >
              <Icon className="h-5 w-5" />
              {iconText && <span>{iconText}</span>}
            </PopoverTrigger>
            <DashboardPopoverContent className="w-fit max-w-80 text-sm font-mono">
              {children}
            </DashboardPopoverContent>
          </Popover>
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
