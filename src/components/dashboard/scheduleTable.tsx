'use client';

import { Table } from '@/components/ui/table';
import DashboardCard from '@/components/dashboard/dashboardCard';
import FloatingIconCaption from '@/components/dashboard/floatingIconCaption';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import ScheduleTableBody from '@/components/dashboard/scheduleTableBody';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
import ScheduleDialog from '@/components/dashboard/scheduleDialog';
import ScheduleConfirmationStatus from '@/components/dashboard/scheduleConfirmationStatus';
import ScheduleLegend from '@/components/dashboard/scheduleLegend';
import { HourOfDay } from '@/types/ScheduleTypes';
import { useOrganization, useSchedule, useUser } from '@/contexts';
import { CalendarX2 } from 'lucide-react';
import React, { Dispatch, SetStateAction } from 'react';
import { scrollTableToBottom } from '@/lib/utils';
import { useWeekNavigation } from '@/hooks/useWeekNavigation';
import {
  createHoursInDayArray,
  getCurrentTimeZoneId,
  getDayCurrentDayOfWeekStr,
  getFormattedTimeZone,
  getAvailability,
  getDayOfWeekToDatesMap,
  isConfirmedThisWeek,
} from '@/lib/availabilityUtils';

const hoursInDay: HourOfDay[] = createHoursInDayArray();

/** The schedule legend in the card header, spaced off the card button. */
function HeaderScheduleLegend({
  formattedTimeZone,
}: {
  formattedTimeZone: string;
}) {
  return (
    <div className="mr-2 flex items-center">
      <ScheduleLegend formattedTimeZone={formattedTimeZone} />
    </div>
  );
}

/** The schedule card button: Add with no schedule, Confirm until it's confirmed this week, then Update. */
export function getScheduleButtonLabel(
  hasSchedule: boolean,
  confirmedThisWeek: boolean
): string {
  if (!hasSchedule) return 'Add';
  if (!confirmedThisWeek) return 'Confirm';
  return 'Update';
}

export default function ScheduleTable() {
  const { user } = useUser();
  const { availability, isLoading } = useSchedule();
  const { selectedOrg } = useOrganization();
  const twelveHourClock =
    user?.twelveHourClock === undefined ? true : user?.twelveHourClock;
  const scheduleSlots = availability?.weeklyAvailabilitySlots;
  const timeOffSlots = availability?.timeOffs;
  const currentTimeZoneId = getCurrentTimeZoneId();
  const formattedTimeZone = getFormattedTimeZone(currentTimeZoneId);
  const weekNavigation = useWeekNavigation(currentTimeZoneId);
  const highlightedDayOfWeek = weekNavigation.isCurrentWeek
    ? getDayCurrentDayOfWeekStr(currentTimeZoneId)
    : '';
  const scheduleSlotsNotInCurrentTimeZone =
    scheduleSlots?.filter((slot) => slot.timeZoneId !== currentTimeZoneId)
      .length || 0;
  const submittedScheduleMatchesCurrentTimeZone =
    scheduleSlotsNotInCurrentTimeZone === 0;
  const dayOfWeekToDatesMap = getDayOfWeekToDatesMap(
    currentTimeZoneId,
    weekNavigation.weekStart
  );
  const availabilityMap = getAvailability(
    currentTimeZoneId,
    hoursInDay,
    scheduleSlots,
    timeOffSlots,
    submittedScheduleMatchesCurrentTimeZone,
    dayOfWeekToDatesMap
  );

  const hasNoSchedule =
    scheduleSlots !== undefined && scheduleSlots.length === 0;
  const hasSchedule = (scheduleSlots?.length ?? 0) > 0;
  const leagueTimeZoneId = selectedOrg?.timeZoneId ?? currentTimeZoneId;
  const confirmedThisWeek = isConfirmedThisWeek(
    availability?.confirmedAt,
    leagueTimeZoneId
  );

  const dialogContent = (
    setDialogOpen: Dispatch<SetStateAction<boolean>>,
    dialogOpen: boolean
  ) => (
    <ScheduleDialog
      hoursInDay={hoursInDay}
      needsConfirmation={hasSchedule && !confirmedThisWeek}
      dialogOpen={dialogOpen}
      setDialogOpen={setDialogOpen}
    />
  );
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
      title="My Schedule"
      buttonContent={getScheduleButtonLabel(hasSchedule, confirmedThisWeek)}
      dialogContent={dialogContent}
      firstElement={() => (
        <HeaderScheduleLegend formattedTimeZone={formattedTimeZone} />
      )}
      parentClassName="flex-auto basis-xs"
      childrenClassName="@container"
      isLoading={isLoading}
      expandable
    >
      <Table className="relative" ref={scrollTableToBottom}>
        {formattedTimeZone && !hasNoSchedule && (
          <FloatingIconCaption weekNavigation={weekNavigation}>
            <ScheduleConfirmationStatus
              confirmedAt={availability?.confirmedAt}
              confirmedThisWeek={confirmedThisWeek}
              leagueTimeZoneId={leagueTimeZoneId}
              twelveHourClock={twelveHourClock}
            />
          </FloatingIconCaption>
        )}
        <ScheduleTableHeader
          currentDayOfWeek={highlightedDayOfWeek}
          dayOfWeekToDatesMap={dayOfWeekToDatesMap}
          fullDatesFrom="sm"
        />
        <ScheduleTableBody
          availabilityMap={availabilityMap}
          currentDayOfWeek={highlightedDayOfWeek}
          twelveHourClock={twelveHourClock}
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
