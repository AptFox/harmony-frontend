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
import { PlusIcon, X, ClockAlert, CalendarRange, Clock } from 'lucide-react';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
} from '@/components/ui/item';
import React, {
  Dispatch,
  SetStateAction,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { toast } from 'sonner';
import { Spinner } from '@/components/ui/spinner';
import { useSchedule, useUser } from '@/contexts';
import { DAY_ORDER, getSelectedHourOfDay } from '@/lib/availabilityUtils';
import DayOfWeekToggleGroup from '@/components/dashboard/dayOfWeekToggleGroup';
import HourRangePicker from '@/components/dashboard/hourRangePicker';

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
    try {
      if (updatedScheduleSlots.length === 0) {
        await deleteSchedule();
      } else {
        const response = await overwriteSchedule(updatedScheduleSlots);
        if (response) {
          toast.error(response.toString());
        } else {
          setDialogOpen(false);
        }
      }
    } catch {
      toast.error('Schedule update failed');
    }
    setIsSendingToApi(false);
  };

  const removeSlot = (slot: ScheduleSlotRequest) => {
    const newSlots = updatedScheduleSlots.filter((s) => s.id !== slot.id);
    setUpdatedScheduleSlots(newSlots);
    const scheduleSlotsModified = !scheduleSlotsAreEqual(
      oldScheduleSlots,
      newSlots
    );
    setScheduleModified(scheduleSlotsModified);
  };

  function getFormattedTimeSlot(slot: ScheduleSlotRequest): string {
    const { startTime, endTime } = slot;
    const startHour = startTime.split(':').map(Number)[0];
    const endHour =
      endTime === '23:59:59' ? 24 : endTime.split(':').map(Number)[0];
    const startHourOfDay = hoursInDay.find((hour) => hour.hour === startHour);
    const endHourOfDay = hoursInDay.find((hour) => hour.hour === endHour);

    const startHourStr = !twelveHourClock
      ? startHourOfDay?.absHourStr
      : startHourOfDay?.twelveHourStr;
    const endHourStr = !twelveHourClock
      ? endHourOfDay?.absHourStr
      : endHourOfDay?.twelveHourStr;

    return `${startHourStr} - ${endHourStr}`;
  }

  function getFormattedHour(hour: HourOfDay): string {
    if (!twelveHourClock) {
      return hour.absHourStr;
    }
    return hour.twelveHourStr;
  }

  return (
    <DialogContent className="flex h-[100dvh] max-h-[100dvh] max-w-sm flex-col overflow-y-auto bg-secondary sm:grid sm:h-auto sm:max-w-md">
      <DialogHeader>
        <DialogTitle>Update schedule</DialogTitle>
      </DialogHeader>
      {!isLoadingAvailability && (
        <ScrollArea
          type="auto"
          className="relative flex min-h-[120px] w-full flex-1 flex-row border-y-2 sm:h-[250px] sm:flex-none"
        >
          {/* Gradient Overlay for the top edge */}
          {updatedScheduleSlots.length > 4 && (
            <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-b from-background/30 to-background/0 z-10 pointer-events-none" />
          )}

          {/* Gradient Overlay for the bottom edge */}
          {updatedScheduleSlots.length > 4 && (
            <div className="absolute bottom-0 left-0 right-0 h-2 bg-gradient-to-t from-background/30 to-background/0 z-10 pointer-events-none" />
          )}
          {updatedScheduleSlots.length === 0 && (
            <Empty className="h-full w-full">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ClockAlert />
                </EmptyMedia>
                <EmptyTitle>No Schedule set</EmptyTitle>
                <EmptyDescription>
                  You will appear as unavailable.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {updatedScheduleSlots.length > 0 && (
            <ItemGroup className="min-h-full gap-1 p-4">
              {updatedScheduleSlots?.map((slot) => (
                <Item
                  key={slot.id}
                  variant="outline"
                  size="sm"
                  className="border-2 px-4 py-2 min-w-fit "
                >
                  <ItemContent className="flex flex-row justify-center items-center">
                    <div className="flex flex-row gap-4 p-2">
                      <div className="flex flex-row gap-1.5 justify-center items-center">
                        <CalendarRange className="size-5 fill-primary stroke-secondary" />
                        <p className="font-semibold font-mono">{`${slot.dayOfWeek}`}</p>
                      </div>
                      <div className="flex flex-row gap-1.5 justify-center items-center">
                        <Clock className="size-5 fill-primary stroke-secondary" />
                        <p className="font-mono text-xs">
                          {getFormattedTimeSlot(slot)}
                        </p>
                      </div>
                    </div>
                  </ItemContent>
                  <ItemActions>
                    <Button
                      size="sm"
                      aria-label={`Remove ${slot.dayOfWeek} ${getFormattedTimeSlot(slot)}`}
                      onClick={() => removeSlot(slot)}
                    >
                      <X className="bg-primary" />
                    </Button>
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </ScrollArea>
      )}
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
