import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import DashboardCard from '@/components/dashboard/dashboardCard';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import { TimeOff } from '@/types/ScheduleTypes';
import { useSchedule } from '@/contexts';
import {
  CalendarX2,
  Maximize2,
  MessageSquareDashed,
  Minimize2,
  X,
  Pencil,
  PencilOff,
} from 'lucide-react';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dispatch, SetStateAction, useEffect, useRef, useState } from 'react';
import { TimeOffTableDialog } from '@/components/dashboard/timeOffTableDialog';
import { getCurrentUserLocale } from '@/lib/availabilityUtils';

/** Formats a time as a compact 12-hour label such as "6p", "6:30p" or "12a" (11:59 PM counts as midnight). */
function formatCompactTime(date: Date): string {
  const isEndOfDay = date.getHours() === 23 && date.getMinutes() === 59;
  if (isEndOfDay) {
    return '12a';
  }
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const suffix = hours < 12 ? 'a' : 'p';
  const twelveHour = hours % 12 === 0 ? 12 : hours % 12;
  const minuteText =
    minutes === 0 ? '' : `:${minutes.toString().padStart(2, '0')}`;
  return `${twelveHour}${minuteText}${suffix}`;
}

/** Comment text that truncates to one line and expands in place to show the full comment. */
function ExpandableComment({
  comment,
  deleteMode,
  onDelete,
}: {
  comment: string | undefined;
  deleteMode: boolean;
  onDelete: () => void;
}) {
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = textRef.current;
    if (element) {
      setIsOverflowing(element.scrollWidth > element.clientWidth);
    }
  }, [comment]);

  const textLayoutClassName = isExpanded
    ? 'whitespace-normal break-words'
    : 'truncate';
  const commentLayoutClassName = comment
    ? 'text-center'
    : 'flex items-center justify-center gap-2';
  const containerHeightClassName = isExpanded ? 'min-h-10' : 'h-10';
  const showExpandButton =
    !deleteMode && comment && (isOverflowing || isExpanded);

  return (
    <div
      className={`flex items-center justify-between gap-2 ${containerHeightClassName}`}
    >
      <div
        ref={textRef}
        className={`flex-1 text-xs font-mono min-w-0 ${textLayoutClassName} ${commentLayoutClassName}`}
      >
        {comment ? (
          <span className="text-primary-foreground font-semibold">
            {comment}
          </span>
        ) : (
          <>
            <span className="text-muted-foreground font-extralight">
              Empty comment
            </span>
            <MessageSquareDashed
              className="size-7 text-muted-foreground"
              strokeWidth={1.5}
            />
          </>
        )}
      </div>
      <div className="flex-shrink-0 p-2">
        {showExpandButton && (
          <Button
            size="icon"
            variant="outline"
            className="text-primary-foreground"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <Minimize2 /> : <Maximize2 />}
          </Button>
        )}
        {deleteMode && (
          <Button size="icon" onClick={onDelete}>
            <X className="bg-primary" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function TimeOffTable() {
  const { availability, deleteTimeOff, isLoading } = useSchedule();
  const scheduledTimeOff: TimeOff[] | undefined = availability?.timeOffs;
  const hasTimeOff =
    scheduledTimeOff !== undefined && scheduledTimeOff.length > 0;
  const hasNoTimeOff =
    scheduledTimeOff !== undefined && scheduledTimeOff.length === 0;
  const [deleteMode, setDeleteMode] = useState(false);
  useEffect(() => {
    if (hasNoTimeOff) {
      setDeleteMode(false);
    }
  }, [hasNoTimeOff]);
  const getDateCell = (startDateStr: string, endDateStr: string) => {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);
    const formatter = new Intl.DateTimeFormat(getCurrentUserLocale(), {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
    });

    let extraString: string | undefined = undefined;
    let topString: string | undefined = undefined;
    let bottomString: string | undefined = undefined;
    const multiDay = startDate.getDay() !== endDate.getDay();
    const timeRange = `${formatCompactTime(startDate)}-${formatCompactTime(endDate)}`;
    const [dayOfWeek, date] = formatter
      .formatRange(startDate, endDate)
      .split(',')
      .map((str) => str.trim());
    topString = `${dayOfWeek}, ${date}`;
    bottomString = timeRange === '12a-12a' ? 'All day' : timeRange;
    if (multiDay) {
      const [startStr, endStr] = formatter
        .formatRange(startDate, endDate)
        .split('–');
      const [startDayStr, startDateStr] = startStr.split(',');
      const [endDayStr, endDateStr] = endStr.split(',');
      extraString = `${startDayStr} - ${endDayStr}`;
      topString = `${startDateStr} - ${endDateStr}`;
      bottomString = timeRange;
    }

    return (
      <div>
        {multiDay && <Badge>multi-day</Badge>}
        {extraString && (
          <div>
            <span className={`text-xs text-primary-foreground font-mono`}>
              {extraString}
            </span>
          </div>
        )}
        {topString && (
          <div>
            <span className={`text-xs text-primary-foreground font-mono`}>
              {topString}
            </span>
          </div>
        )}
        {bottomString && (
          <div>
            <span className={`text-xs text-primary-foreground font-mono`}>
              {bottomString}
            </span>
          </div>
        )}
      </div>
    );
  };

  // allows adding timeOff
  const dialogContent = (setDialogOpen: Dispatch<SetStateAction<boolean>>) =>
    TimeOffTableDialog({ setDialogOpen });

  const toggleDeleteMode = () => {
    setDeleteMode(!deleteMode);
  };

  const deleteModeButton = (): React.ReactNode => {
    const buttonText = deleteMode ? <PencilOff /> : <Pencil />;
    return (
      <Button size="icon" onClick={toggleDeleteMode}>
        {buttonText}
      </Button>
    );
  };

  const timeOffSortFn = (a: TimeOff, b: TimeOff): number => {
    const timeA = new Date(a.startTime).getTime();
    const timeB = new Date(b.startTime).getTime();
    return timeA - timeB;
  };

  return (
    <DashboardCard
      title="Time Off (TO)"
      buttonContent="Add"
      dialogContent={dialogContent}
      secondElement={deleteModeButton}
      parentClassName="flex-auto basis-2xl"
      isLoading={isLoading}
    >
      {hasTimeOff && (
        <Table className="relative h-full">
          <TableHeader className="sticky top-0 bg-secondary shadow-lg/30">
            <TableRow className="h-6">
              <TableHead
                key="dateTime"
                className={`w-px whitespace-nowrap h-6 text-primary-foreground font-semibold font-mono`}
              >
                <span>Date/Time</span>
              </TableHead>
              <TableHead
                key="comment"
                className={`h-6 text-center text-primary-foreground font-semibold font-mono`}
              >
                <span>Comment</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {scheduledTimeOff
              .sort((a, b) => timeOffSortFn(a, b))
              .map((timeOff: TimeOff) => (
                <TableRow
                  key={timeOff.id}
                  className="even:*:bg-primary/10 even:*:border-y even:*:border-primary/50"
                >
                  <TableCell
                    key={`${timeOff.id}-date-time`}
                    className="whitespace-nowrap"
                  >
                    {getDateCell(timeOff.startTime, timeOff.endTime)}
                  </TableCell>
                  <TableCell
                    key={`${timeOff.id}-comment`}
                    className="w-full max-w-0"
                  >
                    <ExpandableComment
                      comment={timeOff.comment}
                      deleteMode={deleteMode}
                      onDelete={() => deleteTimeOff(timeOff)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            <TableRow
              aria-hidden
              className="h-full border-0 hover:bg-transparent"
            />
          </TableBody>
          <FloatingTableCaption>Date format: MM/DD/YY</FloatingTableCaption>
        </Table>
      )}
      {hasNoTimeOff && (
        <Empty className="h-full w-full">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarX2 />
            </EmptyMedia>
            <EmptyTitle>No time off scheduled</EmptyTitle>
            <EmptyDescription>
              Time off you add will show as TO on your schedule.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </DashboardCard>
  );
}
