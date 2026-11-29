import {
  Table,
  TableHeader,
  TableCaption,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import DashboardCard from '@/components/dashboard/dashboardCard';
import { TimeOff } from '@/types/ScheduleTypes';
import { useSchedule, useUser } from '@/contexts';
import { CalendarX2, Maximize2, X, Pencil, PencilOff } from 'lucide-react';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dispatch,
  JSX,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react';
import { TimeOffTableDialog } from '@/components/dashboard/timeOffTableDialog';
import {
  Popover,
  PopoverArrow,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { getCurrentUserLocale } from '@/lib/availabilityUtils';

export default function TimeOffTable() {
  const { user } = useUser();
  const { availability, deleteTimeOff, isLoading } = useSchedule();
  const twelveHourClock = user?.twelveHourClock || true;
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
      hour: '2-digit',
      minute: '2-digit',
      hour12: twelveHourClock,
      weekday: 'short',
    });

    let extraString: string | undefined = undefined;
    let topString: string | undefined = undefined;
    let bottomString: string | undefined = undefined;
    const multiDay = startDate.getDay() !== endDate.getDay();
    const [dayOfWeek, date, timeRange] = formatter
      .formatRange(startDate, endDate)
      .split(',')
      .map((str) => str.trim());
    topString = `${dayOfWeek}, ${date}`;
    bottomString =
      timeRange.replace(/\s/g, '') === '12:00AM–11:59PM'
        ? 'All day'
        : timeRange;
    if (multiDay) {
      const [startStr, endStr] = formatter
        .formatRange(startDate, endDate)
        .split('–');
      const [startDayStr, startDateStr, startTimeStr] = startStr.split(',');
      const [endDayStr, endDateStr, endTimeStr] = endStr.split(',');
      extraString = `${startDayStr} - ${endDayStr}`;
      topString = `${startDateStr} - ${endDateStr}`;
      bottomString = `${startTimeStr} - ${endTimeStr}`;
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

  const timeOffCommentPopOver = (comment: string): JSX.Element => {
    return (
      <Popover>
        <PopoverTrigger asChild className="text-primary-foreground">
          <Button size="icon" variant="outline">
            <Maximize2 />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="bg-secondary border-foreground border-4"
          align="center"
        >
          <PopoverArrow className="fill-foreground" />
          <p className="flex text-wrap max-w-md text-sm font-mono">{comment}</p>
        </PopoverContent>
      </Popover>
    );
  };

  const ExpandableComment = ({
    comment,
    deleteMode,
    timeOff,
  }: {
    comment: string | undefined;
    deleteMode: boolean;
    timeOff: TimeOff;
  }) => {
    const [isOverflowing, setIsOverflowing] = useState(false);
    const textRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
      const element = textRef.current;
      if (element) {
        // Check if the content is wider than the container
        setIsOverflowing(element.scrollWidth > element.clientWidth);
      }
    }, [comment]); // Re-run if the comment text changes

    return (
      <div className="flex items-center justify-between gap-2 h-10">
        <div ref={textRef} className="text-xs font-mono truncate min-w-0">
          <span
            className={`${comment ? 'text-primary-foreground font-semibold' : 'text-muted-foreground font-extralight'}`}
          >
            {comment || 'Empty Comment'}
          </span>
        </div>
        <div className="flex-shrink-0 p-2">
          {!deleteMode &&
            comment &&
            isOverflowing &&
            timeOffCommentPopOver(comment)}
          {deleteMode && (
            <Button size="icon" onClick={() => deleteTimeOff(timeOff)}>
              <X className="bg-primary" />
            </Button>
          )}
        </div>
      </div>
    );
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
        <Table className="relative">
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
                className={`h-6 text-primary-foreground font-semibold font-mono`}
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
                  className="even:*:bg-primary/10 even:*:border-y even:*:border-primary"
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
                      timeOff={timeOff}
                    />
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
          <TableCaption className="font-mono">
            Date format: MM/DD/YY
          </TableCaption>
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
