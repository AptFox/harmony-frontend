'use client';

import { HourOfDay, ScheduleSlotRequest } from '@/types/ScheduleTypes';
import {
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PlusIcon, ClockAlert, Trash2 } from 'lucide-react';
import { Table } from '@/components/ui/table';
import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { Spinner } from '@/components/ui/spinner';
import { useSchedule, useUser } from '@/contexts';
import {
  DAY_ORDER,
  getAvailability,
  getCurrentWeekStart,
  getDayCurrentDayOfWeekStr,
  getDayOfWeekToDatesMap,
  getSelectedHourOfDay,
} from '@/lib/availabilityUtils';
import DayOfWeekToggleGroup from '@/components/dashboard/dayOfWeekToggleGroup';
import HourRangePicker from '@/components/dashboard/hourRangePicker';
import ScheduleTableHeader from '@/components/dashboard/scheduleTableHeader';
import ScheduleTableBody from '@/components/dashboard/scheduleTableBody';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import ScheduleEmptyOverlay from '@/components/dashboard/scheduleEmptyOverlay';
const DEFAULT_START_HOUR = 18;
const DEFAULT_END_HOUR = 22;

export function ScheduleTableDialog({
  hoursInDay,
  setDialogOpen,
}: {
  hoursInDay: HourOfDay[];
  setDialogOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const { user } = useUser();
  const {
    availability,
    isLoading: isLoadingAvailability,
    overwriteSchedule,
    deleteSchedule,
  } = useSchedule();
  const twelveHourClock = user?.twelveHourClock ?? true;
  const currentTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const oldScheduleSlots: ScheduleSlotRequest[] = useMemo(() => {
    const scheduleSlots = availability?.weeklyAvailabilitySlots ?? [];
    return scheduleSlots.map((slot) => {
      const fields = {
        rank: DAY_ORDER[slot.dayOfWeek],
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        timeZoneId: currentTimeZone,
      };
      const id = Object.values(fields).toString();
      return {
        ...fields,
        id: id,
      };
    });
  }, [currentTimeZone, availability]);
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [updatedScheduleSlots, setUpdatedScheduleSlots] = useState<
    ScheduleSlotRequest[]
  >([]);
  const [selectedStartTime, setSelectedStartTime] =
    useState<number>(DEFAULT_START_HOUR);
  const [selectedEndTime, setSelectedEndTime] =
    useState<number>(DEFAULT_END_HOUR);
  const [isSendingToApi, setIsSendingToApi] = useState<boolean>(false);
  const [scheduleModified, setScheduleModified] = useState<boolean>(false);
  const addButtonDisabled = selectedDays.length < 1;

  const currentDayOfWeek = getDayCurrentDayOfWeekStr(currentTimeZone);
  const dayOfWeekToDatesMap = useMemo(
    () =>
      getDayOfWeekToDatesMap(
        currentTimeZone,
        getCurrentWeekStart(currentTimeZone)
      ),
    [currentTimeZone]
  );
  const schedulePreview = useMemo(() => {
    let firstAvailableSlotCoordinate: string | undefined;
    const rememberFirstAvailableSlot = (coordinate: string) => {
      if (firstAvailableSlotCoordinate === undefined) {
        firstAvailableSlotCoordinate = coordinate;
      }
    };
    const availabilityMap = getAvailability(
      currentTimeZone,
      hoursInDay,
      updatedScheduleSlots,
      undefined,
      true,
      dayOfWeekToDatesMap,
      rememberFirstAvailableSlot
    );
    return { availabilityMap, firstAvailableSlotCoordinate };
  }, [currentTimeZone, hoursInDay, updatedScheduleSlots, dayOfWeekToDatesMap]);

  useEffect(() => {
    setUpdatedScheduleSlots(oldScheduleSlots);
  }, [oldScheduleSlots, setUpdatedScheduleSlots]);

  const changeHourRange = (startHour: number, endHour: number) => {
    setSelectedStartTime(startHour);
    setSelectedEndTime(endHour);
  };

  const clearInputFields = () => {
    setSelectedDays([]);
  };

  const resetDialog = () => {
    clearInputFields();
    setSelectedStartTime(DEFAULT_START_HOUR);
    setSelectedEndTime(DEFAULT_END_HOUR);
    setScheduleModified(false);
    setUpdatedScheduleSlots(oldScheduleSlots);
  };

  const generateSelectedTimeString = (selectedHour: number): string => {
    if (selectedHour === 24) {
      return `23:59:59`;
    }

    const hourStr = selectedHour.toString().padStart(2, '0');
    return `${hourStr}:00:00`;
  };

  const addScheduleSlot = () => {
    if (selectedDays.length === 0) {
      toast.error('You are missing required fields');
      return;
    }
    const newScheduleSlots: ScheduleSlotRequest[] = [];
    selectedDays.forEach((dayOfWeek) => {
      const startTime = generateSelectedTimeString(selectedStartTime);
      const endTime = generateSelectedTimeString(selectedEndTime);
      const fields = {
        rank: DAY_ORDER[dayOfWeek],
        dayOfWeek,
        startTime,
        endTime,
        timeZoneId: currentTimeZone,
      };
      const id = Object.values(fields).toString();
      if (updatedScheduleSlots.find((slot) => slot.id === id) === undefined) {
        newScheduleSlots.push({
          ...fields,
          id: id,
        });
        setScheduleModified(true);
      } else {
        const startHour = getSelectedHourOfDay(
          selectedStartTime.toString(),
          hoursInDay
        );
        const endHour = getSelectedHourOfDay(
          selectedEndTime.toString(),
          hoursInDay
        );
        const startHourStr = getFormattedHour(startHour);
        const endHourStr = getFormattedHour(endHour);
        toast.error(
          `Duplicate(s) detected. ${dayOfWeek}, (${startHourStr} - ${endHourStr}) already in schedule.`
        );
      }
    });

    setUpdatedScheduleSlots(
      updatedScheduleSlots
        .concat(newScheduleSlots)
        .sort((a, b) => a.rank - b.rank)
    );
    clearInputFields();
  };

  function scheduleSlotsAreEqual(
    slotsA: ScheduleSlotRequest[],
    slotsB: ScheduleSlotRequest[]
  ): boolean {
    if (slotsA.length !== slotsB.length) return false;
    let aStr = '';
    let bStr = '';
    slotsA
      .sort((a, b) => a.rank - b.rank)
      .forEach((a) => {
        aStr = aStr.concat(a.id);
      });
    slotsB
      .sort((a, b) => a.rank - b.rank)
      .forEach((b) => {
        bStr = bStr.concat(b.id);
      });
    return aStr === bStr;
  }

  const save = async () => {
    if (scheduleSlotsAreEqual(oldScheduleSlots, updatedScheduleSlots)) {
      toast.info('Schedule unchanged.');
      resetDialog();
      setDialogOpen(false);
      return;
    }
    setIsSendingToApi(true);
    let validationErrors: string[] | void = undefined;
    try {
      if (updatedScheduleSlots.length === 0) {
        await deleteSchedule();
      } else {
        validationErrors = await overwriteSchedule(updatedScheduleSlots);
      }
    } catch {
      toast.error('Schedule update failed');
    }
    setIsSendingToApi(false);

    if (validationErrors) {
      toast.error(validationErrors.toString());
      return;
    }
    setDialogOpen(false);
  };

  const clearSchedule = () => {
    setUpdatedScheduleSlots([]);
    setScheduleModified(oldScheduleSlots.length > 0);
  };

  function getFormattedHour(hour: HourOfDay): string {
    if (!twelveHourClock) {
      return hour.absHourStr;
    }
    return hour.twelveHourStr;
  }

  return (
    <DialogContent className="flex h-[100dvh] max-h-[100dvh] max-w-sm flex-col overflow-y-auto bg-secondary sm:grid sm:h-auto sm:max-w-115">
      <DialogHeader>
        <DialogTitle>Update schedule</DialogTitle>
      </DialogHeader>
      <div className="@container relative flex min-h-[120px] w-full flex-1 border-y-2 sm:h-[320px] sm:flex-none">
        <Table>
          <FloatingTableCaption>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary text-shadow-contrast"
              onClick={clearSchedule}
              disabled={
                isSendingToApi ||
                isLoadingAvailability ||
                updatedScheduleSlots.length === 0
              }
            >
              <Trash2 />
              Clear schedule
            </Button>
          </FloatingTableCaption>
          <ScheduleTableHeader
            currentDayOfWeek={currentDayOfWeek}
            dayOfWeekToDatesMap={dayOfWeekToDatesMap}
            fullDatesFrom="md"
            showDates={false}
          />
          <ScheduleTableBody
            availabilityMap={schedulePreview.availabilityMap}
            currentDayOfWeek={currentDayOfWeek}
            twelveHourClock={twelveHourClock}
            firstAvailableSlotCoordinate={
              schedulePreview.firstAvailableSlotCoordinate
            }
          />
        </Table>
        {!isLoadingAvailability && updatedScheduleSlots.length === 0 && (
          <ScheduleEmptyOverlay
            icon={<ClockAlert />}
            title="No Schedule set"
            description="You will appear as unavailable."
          />
        )}
      </div>
      <div className="flex flex-col gap-4 w-full">
        <DayOfWeekToggleGroup
          value={selectedDays}
          onValueChange={setSelectedDays}
          disabled={isLoadingAvailability}
        />
        <div className="flex flex-row items-stretch justify-center gap-6">
          <HourRangePicker
            hoursInDay={hoursInDay}
            startHour={selectedStartTime}
            endHour={selectedEndTime}
            onChange={changeHourRange}
            formatHour={getFormattedHour}
            disabled={isLoadingAvailability}
          />
          <Button
            className="h-auto w-16 flex-col gap-1"
            onClick={addScheduleSlot}
            disabled={isLoadingAvailability || addButtonDisabled}
          >
            Add
            <PlusIcon />
          </Button>
        </div>
      </div>
      <Separator />
      <DialogFooter className="flex flex-row justify-end gap-2">
        <DialogClose asChild>
          <Button
            variant="outline"
            onClick={resetDialog}
            disabled={isSendingToApi}
          >
            Cancel
          </Button>
        </DialogClose>
        <Button
          type="submit"
          onClick={save}
          disabled={
            isSendingToApi || !scheduleModified || isLoadingAvailability
          }
        >
          Save
          {isSendingToApi && <Spinner />}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}
