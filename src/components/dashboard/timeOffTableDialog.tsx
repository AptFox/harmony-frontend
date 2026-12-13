'use client';

import { HourOfDay, TimeOffRequest } from '@/types/ScheduleTypes';
import {
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import React, {
  Dispatch,
  ReactNode,
  SetStateAction,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Circle, CircleCheckBig, MessageSquareDashed } from 'lucide-react';
import { toast } from 'sonner';
import { Spinner } from '@/components/ui/spinner';
import { useSchedule, useUser } from '@/contexts';
import { Calendar } from '@/components/ui/calendar';
import { Textarea } from '@/components/ui/textarea';
import { getDefaultClassNames, Matcher } from 'react-day-picker';
import { cn } from '@/lib/utils';
import {
  createHoursInDayArray,
  getCurrentUserLocale,
} from '@/lib/availabilityUtils';
import HourRangePicker from '@/components/dashboard/hourRangePicker';
import PresetButton from '@/components/dashboard/presetButton';

const defaultCalendarClassNames = getDefaultClassNames();
const calendarNavButtonClassName = cn(
  buttonVariants({ variant: 'outline' }),
  'size-9 select-none p-0 aria-disabled:opacity-50 [&_svg]:size-5'
);
const hideLineOnWeekWithOnlyHiddenDays =
  '[&:not(:has(>:not([data-hidden])))]:border-transparent';
const calendarClassNames = {
  month_caption: cn(
    'flex h-9 w-full items-center justify-center px-9',
    defaultCalendarClassNames.month_caption
  ),
  button_previous: cn(
    calendarNavButtonClassName,
    defaultCalendarClassNames.button_previous
  ),
  button_next: cn(
    calendarNavButtonClassName,
    defaultCalendarClassNames.button_next
  ),
  weekdays: cn('flex border-b pb-1', defaultCalendarClassNames.weekdays),
  week: cn(
    'flex w-full border-b py-1',
    hideLineOnWeekWithOnlyHiddenDays,
    defaultCalendarClassNames.week
  ),
  day_button: cn(
    'data-[selected-single=true]:border data-[selected-single=true]:font-medium data-[selected-single=true]:shadow data-[selected-single=true]:hover:bg-primary/40 data-[selected-single=true]:hover:text-primary-foreground',
    defaultCalendarClassNames.day_button
  ),
};

const DEFAULT_START_HOUR = 18;
const DEFAULT_END_HOUR = 22;
const START_OF_DAY_HOUR = 0;
const END_OF_DAY_HOUR = 24;

function addDaysToDate(initialDate: Date, daysToAdd: number): Date {
  const newDate = new Date(initialDate);
  newDate.setDate(newDate.getDate() + daysToAdd);

  return newDate;
}

const hoursInDay: HourOfDay[] = createHoursInDayArray();

export function TimeOffTableDialog({
  setDialogOpen,
}: {
  setDialogOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const currentDate = new Date();
  const tomorrow = addDaysToDate(currentDate, 1);
  const ninetyDaysFromToday = addDaysToDate(currentDate, 90);
  const currentTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { user } = useUser();
  const {
    availability,
    addTimeOff,
    isLoading: isLoadingAvailability,
  } = useSchedule();
  const twelveHourClock = user?.twelveHourClock ?? true;
  const oldTimeOffRequests: TimeOffRequest[] = useMemo(() => {
    const timeOff = availability?.timeOffs ?? [];
    return timeOff.map((timeOff) => {
      const fields = {
        startTime: new Date(timeOff.startTime).toISOString(),
        endTime: new Date(timeOff.endTime).toISOString(),
      };
      const id = Object.values(fields).toString();
      return {
        ...fields,
        id: id,
        comment: timeOff.comment,
      };
    });
  }, [availability]);
  const [selectedStartTime, setSelectedStartTime] =
    useState<number>(START_OF_DAY_HOUR);
  const [selectedEndTime, setSelectedEndTime] =
    useState<number>(END_OF_DAY_HOUR);
  const [isSendingToApi, setIsSendingToApi] = useState<boolean>(false);
  const [isAllDay, setIsAllDay] = useState<boolean>(true);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [comment, setComment] = useState<string>('');
  const [isCommentOpen, setIsCommentOpen] = useState<boolean>(false);
  const commentRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isCommentOpen) commentRef.current?.focus();
  }, [isCommentOpen]);

  const changeHourRange = (startHour: number, endHour: number) => {
    setSelectedStartTime(startHour);
    setSelectedEndTime(endHour);
  };

  const clearInputFields = () => {
    changeHourRange(START_OF_DAY_HOUR, END_OF_DAY_HOUR);
    setSelectedDate(undefined);
    setIsAllDay(true);
    setComment('');
    setIsCommentOpen(false);
  };

  const toggleComment = () => {
    if (isCommentOpen) setComment('');
    setIsCommentOpen(!isCommentOpen);
  };

  function timeOffAlreadyScheduled(
    newRequest: TimeOffRequest,
    preExistingRequests: TimeOffRequest[]
  ): boolean {
    const preExistingRequest = preExistingRequests.find(
      (request) => request.id === newRequest.id
    );
    return !!preExistingRequest;
  }

  const getSelectedTime = (selectedHour: number, initialDate: Date): string => {
    const newDate = new Date(initialDate);
    if (selectedHour === 24) {
      newDate.setHours(23, 59, 59, 999);
    } else {
      newDate.setHours(selectedHour, 0, 0, 0);
    }
    return newDate.toISOString();
  };

  const save = async () => {
    if (selectedDate === undefined) {
      toast.error('You are missing required fields.');
      return;
    }
    const startTime = getSelectedTime(selectedStartTime, selectedDate);
    const endTime = getSelectedTime(selectedEndTime, selectedDate);
    const fields = {
      startTime,
      endTime,
    };
    const id = Object.values(fields).toString();
    const newRequest: TimeOffRequest = {
      ...fields,
      id: id,
      comment: comment === '' ? undefined : comment,
    };
    if (timeOffAlreadyScheduled(newRequest, oldTimeOffRequests)) {
      toast.error('Duplicate time off found. Skipping...');
      clearInputFields();
      setDialogOpen(false);
      return;
    }
    setIsSendingToApi(true);
    try {
      const response = await addTimeOff(newRequest);
      if (response) {
        toast.error(response.toString());
      } else {
        clearInputFields();
        setDialogOpen(false);
      }
    } catch {
      toast.error('Adding new timeOff failed');
    }
    setIsSendingToApi(false);
  };

  function getFormattedHour(hour: HourOfDay): string {
    if (!twelveHourClock) {
      return hour.absHourStr;
    }
    return hour.twelveHourStr;
  }

  const toggleAllDay = () => {
    if (isAllDay) {
      changeHourRange(DEFAULT_START_HOUR, DEFAULT_END_HOUR);
    } else {
      changeHourRange(START_OF_DAY_HOUR, END_OF_DAY_HOUR);
    }
    setIsAllDay(!isAllDay);
  };

  const formatDateToCurrentLocale = (
    date: Date | undefined,
    locale: string = getCurrentUserLocale(),
    options: Intl.DateTimeFormatOptions = {
      month: '2-digit',
      day: '2-digit',
    }
  ) => {
    const formatter = new Intl.DateTimeFormat(locale, options);

    return formatter.format(date);
  };

  const getCalendarFooter = (): ReactNode => {
    const formatOptions: Intl.DateTimeFormatOptions = {
      year: '2-digit',
      month: '2-digit',
      day: '2-digit',
    };
    return (
      <div className="mt-2 text-center font-mono text-xs">
        {selectedDate
          ? `Selected date: ${formatDateToCurrentLocale(selectedDate, undefined, formatOptions)}`
          : 'Pick a date'}
      </div>
    );
  };

  const saveButtonDisabled = () => {
    return selectedDate === undefined;
  };

  const disabledDaysMatcher: Matcher[] = [
    { before: tomorrow },
    { after: ninetyDaysFromToday },
  ];

  return (
    <DialogContent className="max-h-[100dvh] max-w-115 overflow-y-auto lg:max-h-fit lg:w-fit bg-secondary">
      <DialogHeader>
        <DialogTitle>Add Time Off (TO)</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col max-w-full lg:max-w-fit lg:h-fit">
        {!isLoadingAvailability && (
          <div className="flex flex-row justify-center">
            <Calendar
              className="lg:h-xs lg:w-xs h-full w-full"
              classNames={calendarClassNames}
              showOutsideDays={false}
              fixedWeeks
              disabled={disabledDaysMatcher}
              mode="single" // TODO: consider switching this to a range
              selected={selectedDate}
              startMonth={new Date(tomorrow.getFullYear(), tomorrow.getMonth())}
              endMonth={
                new Date(
                  ninetyDaysFromToday.getFullYear(),
                  ninetyDaysFromToday.getMonth()
                )
              }
              timeZone={currentTimeZone}
              onSelect={setSelectedDate}
              footer={getCalendarFooter()}
            />
          </div>
        )}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col items-center gap-3 w-full">
            {!isAllDay && (
              <HourRangePicker
                hoursInDay={hoursInDay}
                startHour={selectedStartTime}
                endHour={selectedEndTime}
                onChange={changeHourRange}
                formatHour={getFormattedHour}
                disabled={isLoadingAvailability}
              />
            )}
            <div className="flex w-full flex-row items-center gap-2">
              <PresetButton
                pressed={isCommentOpen}
                ariaLabel="Comment"
                onClick={toggleComment}
                className="h-10 flex-1"
              >
                <MessageSquareDashed />
              </PresetButton>
              <PresetButton
                pressed={isAllDay}
                disabled={isLoadingAvailability}
                onClick={toggleAllDay}
                className="h-10 flex-1 text-sm"
              >
                {isAllDay ? <CircleCheckBig /> : <Circle />}
                All day
              </PresetButton>
            </div>
          </div>
          {isCommentOpen && (
            <Textarea
              ref={commentRef}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Note - only you can see"
              id="comment"
            />
          )}
        </div>
      </div>
      <DialogFooter className="flex flex-row justify-end gap-4 lg:gap-2">
        <DialogClose asChild>
          <Button
            variant="outline"
            onClick={clearInputFields}
            disabled={isSendingToApi}
          >
            Cancel
          </Button>
        </DialogClose>
        <Button
          className="w-20"
          type="submit"
          onClick={save}
          disabled={
            isSendingToApi || isLoadingAvailability || saveButtonDisabled()
          }
        >
          Save
          {isSendingToApi && <Spinner />}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
