'use client';

import { Minus } from 'lucide-react';
import { HourOfDay } from '@/types/ScheduleTypes';
import HourWheelPicker from '@/components/dashboard/hourWheelPicker';
import {
  getEndHourForStart,
  getPossibleEndTimes,
  getPossibleStartTimes,
} from '@/lib/availabilityUtils';

/** A From / Until pair of hour wheels that keeps the end hour after the start hour. */
export default function HourRangePicker({
  hoursInDay,
  startHour,
  endHour,
  onChange,
  formatHour,
  disabled = false,
}: {
  hoursInDay: HourOfDay[];
  startHour: number;
  endHour: number;
  onChange: (startHour: number, endHour: number) => void;
  formatHour: (hour: HourOfDay) => string;
  disabled?: boolean;
}) {
  const changeStartHour = (newStartHour: number) => {
    onChange(newStartHour, getEndHourForStart(newStartHour, endHour));
  };

  const changeEndHour = (newEndHour: number) => {
    onChange(startHour, newEndHour);
  };

  return (
    <div className="flex flex-row justify-center items-center gap-0.5">
      <HourWheelPicker
        label="From"
        hours={getPossibleStartTimes(hoursInDay)}
        value={startHour}
        onChange={changeStartHour}
        formatHour={formatHour}
        disabled={disabled}
      />
      <Minus />
      <HourWheelPicker
        label="Until"
        hours={getPossibleEndTimes(startHour.toString(), hoursInDay)}
        value={endHour}
        onChange={changeEndHour}
        formatHour={formatHour}
        disabled={disabled}
      />
    </div>
  );
}
