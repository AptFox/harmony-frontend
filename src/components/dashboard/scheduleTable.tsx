'use client';

import {
  Table,
  TableCaption,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from '@/components/ui/table';
import DashboardCard from '@/components/dashboard/dashboardCard';
import { ScheduleTableDialog } from '@/components/dashboard/scheduleTableDialog';
import { HourOfDay } from '@/types/ScheduleTypes';
import { useSchedule, useUser } from '@/contexts';
import { CalendarX2 } from 'lucide-react';
import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  createHoursInDayArray,
  formatDateToCurrentLocale,
  getCurrentTimeZoneId,
  getDayCurrentDayOfWeekStr,
  getFormattedTimeZone,
  getAvailability,
  sortedDaysOfWeek,
  getDayOfWeekToDatesMap,
  getCurrentWeekStart,
} from '@/lib/availabilityUtils';
import ScheduleTableSkeleton from '@/components/dashboard/scheduleTableSkeleton';
import { useMinimumLoading } from '@/hooks/useMinimumLoading';

const hoursInDay: HourOfDay[] = createHoursInDayArray();

export default function ScheduleTable() {
  const { user } = useUser();
  const { availability, isLoading } = useSchedule();
  const showSkeleton = useMinimumLoading(isLoading);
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
  const firstAvailableHourRef = useRef<HTMLTableCellElement>(null);
  const hasFirstAvailableSlotBeenSetRef = useRef(false);
  const setFirstAvailableSlot = (coordinate: string) => {
    if (hasFirstAvailableSlotBeenSetRef.current) return;
    if (firstAvailableSlotCoordinate !== undefined) return;
    setFirstAvailableSlotCoordinate(coordinate);
    hasFirstAvailableSlotBeenSetRef.current = true;
  };

  useEffect(() => {
    if (!showSkeleton && scheduleSlots && firstAvailableSlotCoordinate) {
      firstAvailableHourRef.current?.scrollIntoView({
        behavior: 'auto',
        block: 'center',
      });
    }
  }, [firstAvailableSlotCoordinate, scheduleSlots, showSkeleton]);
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

  const renderScheduleTable =
    !showSkeleton &&
    scheduleSlots &&
    scheduleSlots.length > 0 &&
    submittedScheduleMatchesCurrentTimeZone;
  const renderScheduleErrorMessage =
    !showSkeleton &&
    ((scheduleSlots && scheduleSlots.length === 0) ||
      !submittedScheduleMatchesCurrentTimeZone);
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
      childrenClassName="@container h-96"
    >
      {showSkeleton && <ScheduleTableSkeleton />}
      {renderScheduleTable && (
        <Table className="relative">
          {formattedTimeZone && (
            <TableCaption className="font-mono">
              TO = Time Off, TZ: {formattedTimeZone}
            </TableCaption>
          )}
          <TableHeader className="sticky top-0 z-10 bg-secondary shadow-lg/30">
            <TableRow className="h-6">
              {sortedDaysOfWeek.map((day) => (
                <TableHead
                  key={day}
                  className={`px-0 h-6 text-center text-primary-foreground font-semibold font-mono`}
                >
                  <div
                    className={`flex-col ${currentDayOfWeek === day ? 'border-y-3 border-primary bg-primary/45' : ''}`}
                  >
                    <div>
                      <span className="text-xs text-muted-foreground font-extralight text-shadow-[0_1.2px_1.2px_rgba(0,0,0,0.8)]">
                        {/* Day number only on mobile so narrow columns don't crowd */}
                        <span className="@sm:hidden">
                          {formatDateToCurrentLocale(
                            dayOfWeekToDatesMap.get(day),
                            undefined,
                            { day: 'numeric' }
                          )}
                        </span>
                        <span className="hidden @sm:inline">
                          {formatDateToCurrentLocale(
                            dayOfWeekToDatesMap.get(day)
                          )}
                        </span>
                      </span>
                    </div>
                    <div>{day}</div>
                  </div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {availabilityMap &&
              Array.from(availabilityMap.entries()).map(
                ([hourOfDay, mapOfHourStatus]) => (
                  <TableRow key={hourOfDay.absHourStr} className="border-0">
                    {Array.from(mapOfHourStatus.entries()).map(
                      ([day, hourStatus]) => {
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
                                ? firstAvailableHourRef
                                : undefined
                            }
                            className={`text-center p-0.5 ${hourStatus.isAvailable ? 'bg-primary/50' : `border-b-1 ${isToday ? 'bg-primary/10' : 'bg-none'}`} ${isToday ? 'border-x border-primary' : ''}`}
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
                                <span className="text-sm font-mono text-muted-foreground font-extralight">
                                  TO
                                </span>
                              )}
                            </span>
                          </TableCell>
                        );
                      }
                    )}
                  </TableRow>
                )
              )}
          </TableBody>
        </Table>
      )}
      {renderScheduleErrorMessage && (
        <Empty className="h-full w-full">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <CalendarX2 />
            </EmptyMedia>
            <EmptyTitle>{scheduleErrorTitle}</EmptyTitle>
            <EmptyDescription>{scheduleErrorDesc}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </DashboardCard>
  );
}
