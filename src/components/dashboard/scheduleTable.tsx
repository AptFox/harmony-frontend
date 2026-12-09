'use client';

import { Table } from '@/components/ui/table';
import DashboardCard from '@/components/dashboard/dashboardCard';
import FloatingIconCaption from '@/components/dashboard/floatingIconCaption';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import ScheduleTableBody from '@/components/dashboard/scheduleTableBody';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import { ScheduleTableDialog } from '@/components/dashboard/scheduleTableDialog';
import { HourOfDay } from '@/types/ScheduleTypes';
import { useSchedule, useUser } from '@/contexts';
import { CalendarX2 } from 'lucide-react';
import React, { Dispatch, SetStateAction, useRef, useState } from 'react';
import {
  createHoursInDayArray,
  getCurrentTimeZoneId,
  getDayCurrentDayOfWeekStr,
  getFormattedTimeZone,
  getAvailability,
  getDayOfWeekToDatesMap,
  getCurrentWeekStart,
} from '@/lib/availabilityUtils';

const hoursInDay: HourOfDay[] = createHoursInDayArray();

export default function ScheduleTable() {
  const { user } = useUser();
  const { availability, isLoading } = useSchedule();
  const twelveHourClock =
    user?.twelveHourClock === undefined ? true : user?.twelveHourClock;
  const scheduleSlots = availability?.weeklyAvailabilitySlots;
  const timeOffSlots = availability?.timeOffs;
  const currentTimeZoneId = getCurrentTimeZoneId();
  const formattedTimeZone = getFormattedTimeZone(currentTimeZoneId);
  const currentDayOfWeek = getDayCurrentDayOfWeekStr(currentTimeZoneId);
  const scheduleSlotsNotInCurrentTimeZone =
    scheduleSlots?.filter((slot) => slot.timeZoneId !== currentTimeZoneId)
      .length || 0;
  const submittedScheduleMatchesCurrentTimeZone =
    scheduleSlotsNotInCurrentTimeZone === 0;
  const [firstAvailableSlotCoordinate, setFirstAvailableSlotCoordinate] =
    useState<string | undefined>(undefined);
  const hasFirstAvailableSlotBeenSetRef = useRef(false);
  const setFirstAvailableSlot = (coordinate: string) => {
    if (hasFirstAvailableSlotBeenSetRef.current) return;
    if (firstAvailableSlotCoordinate !== undefined) return;
    setFirstAvailableSlotCoordinate(coordinate);
    hasFirstAvailableSlotBeenSetRef.current = true;
  };
  const mondayOfCurrentWeek = getCurrentWeekStart(currentTimeZoneId);
  const dayOfWeekToDatesMap = getDayOfWeekToDatesMap(
    currentTimeZoneId,
    mondayOfCurrentWeek
  );
  const availabilityMap = getAvailability(
    currentTimeZoneId,
    hoursInDay,
    scheduleSlots,
    timeOffSlots,
    submittedScheduleMatchesCurrentTimeZone,
    dayOfWeekToDatesMap,
    setFirstAvailableSlot
  );

  const dialogContent = (setDialogOpen: Dispatch<SetStateAction<boolean>>) =>
    ScheduleTableDialog({ hoursInDay, setDialogOpen });

  const hasNoSchedule =
    scheduleSlots !== undefined && scheduleSlots.length === 0;
  const renderScheduleErrorMessage =
    hasNoSchedule || !submittedScheduleMatchesCurrentTimeZone;
  const scheduleErrorTitle = submittedScheduleMatchesCurrentTimeZone
    ? 'No Schedule set'
    : `Submitted schedule does not match current time zone (${formattedTimeZone})`;
  const scheduleErrorDesc = submittedScheduleMatchesCurrentTimeZone
    ? 'You will appear as unavailable.'
    : 'Please update your schedule. Your availability will reflect the time zone where you submitted it.';

  return (
    <DashboardCard
      title={`My Schedule (${formattedTimeZone})`}
      buttonContent="Update"
      dialogContent={dialogContent}
      parentClassName="flex-auto basis-xs"
      childrenClassName="@container"
      isLoading={isLoading}
      expandable
    >
      <Table className="relative">
        {formattedTimeZone && !hasNoSchedule && (
          <FloatingIconCaption label="Schedule legend">
            TO = Time Off, TZ: {formattedTimeZone}
          </FloatingIconCaption>
        )}
        <ScheduleTableHeader
          currentDayOfWeek={currentDayOfWeek}
          dayOfWeekToDatesMap={dayOfWeekToDatesMap}
          fullDatesFrom="sm"
        />
        <ScheduleTableBody
          availabilityMap={availabilityMap}
          currentDayOfWeek={currentDayOfWeek}
          twelveHourClock={twelveHourClock}
          firstAvailableSlotCoordinate={firstAvailableSlotCoordinate}
        />
      </Table>
      {renderScheduleErrorMessage && (
        <ScheduleEmptyOverlay
          icon={<CalendarX2 />}
          title={scheduleErrorTitle}
          description={scheduleErrorDesc}
        />
      )}
    </DashboardCard>
  );
}
