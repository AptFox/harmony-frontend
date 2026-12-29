'use client';

import { useState } from 'react';
import { CalendarX2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { Table } from '@/components/ui/table';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import ScheduleLegend from '@/components/dashboard/scheduleLegend';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import ScheduleTableBody from '@/components/dashboard/scheduleTableBody';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { useSchedule, useUser } from '@/contexts';
import { scrollTableToBottom } from '@/lib/utils';
import {
  getAvailability,
  getCurrentTimeZoneId,
  getFormattedTimeZone,
  getCurrentWeekStart,
  getDayCurrentDayOfWeekStr,
  getDayOfWeekToDatesMap,
} from '@/lib/availabilityUtils';
import { HourOfDay } from '@/types/ScheduleTypes';

/** Read-only view of this week's schedule with time off; Confirm confirms it and Update switches to editing. */
export default function SchedulePreviewDialog({
  hoursInDay,
  onUpdate,
  closeDialog,
}: {
  hoursInDay: HourOfDay[];
  onUpdate: () => void;
  closeDialog: () => void;
}) {
  const { user } = useUser();
  const { availability, isLoading, confirmSchedule } = useSchedule();
  const [isConfirming, setIsConfirming] = useState(false);
  const twelveHourClock = user?.twelveHourClock ?? true;
  const timeZoneId = getCurrentTimeZoneId();
  const scheduleSlots = availability?.weeklyAvailabilitySlots;
  const scheduleMatchesTimeZone =
    scheduleSlots?.every((slot) => slot.timeZoneId === timeZoneId) ?? true;
  const currentDayOfWeek = getDayCurrentDayOfWeekStr(timeZoneId);
  const dayOfWeekToDatesMap = getDayOfWeekToDatesMap(
    timeZoneId,
    getCurrentWeekStart(timeZoneId)
  );
  const availabilityMap = getAvailability(
    timeZoneId,
    hoursInDay,
    scheduleSlots,
    availability?.timeOffs,
    scheduleMatchesTimeZone,
    dayOfWeekToDatesMap
  );

  const confirm = async () => {
    setIsConfirming(true);
    try {
      await confirmSchedule();
      closeDialog();
    } catch {
      toast.error('Schedule confirmation failed');
    }
    setIsConfirming(false);
  };

  return (
    <DialogContent className="flex max-h-[100dvh] max-w-sm flex-col overflow-y-auto bg-secondary sm:grid sm:max-w-115">
      <DialogHeader>
        <DialogTitle>Confirm schedule</DialogTitle>
        <DialogDescription>Review/confirm your availability</DialogDescription>
      </DialogHeader>
      <div className="@container relative flex h-[320px] w-full flex-none border-y-1">
        <Table ref={scrollTableToBottom}>
          <FloatingTableCaption>
            <div className="flex justify-center">
              <ScheduleLegend
                formattedTimeZone={getFormattedTimeZone(timeZoneId)}
              />
            </div>
          </FloatingTableCaption>
          <ScheduleTableHeader
            currentDayOfWeek={currentDayOfWeek}
            dayOfWeekToDatesMap={dayOfWeekToDatesMap}
            fullDatesFrom="md"
          />
          <ScheduleTableBody
            availabilityMap={availabilityMap}
            currentDayOfWeek={currentDayOfWeek}
            twelveHourClock={twelveHourClock}
          />
        </Table>
        {!scheduleMatchesTimeZone && (
          <ScheduleEmptyOverlay
            icon={<CalendarX2 />}
            title="Schedule does not match current time zone"
            description="Update your schedule before confirming it."
          />
        )}
      </div>
      <DialogFooter className="flex flex-row justify-end gap-2">
        <DialogClose asChild>
          <Button variant="outline" disabled={isConfirming}>
            Cancel
          </Button>
        </DialogClose>
        <Button variant="outline" onClick={onUpdate} disabled={isConfirming}>
          Update
        </Button>
        <Button
          onClick={confirm}
          disabled={isConfirming || isLoading || !scheduleMatchesTimeZone}
        >
          Confirm
          {isConfirming && <Spinner />}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
