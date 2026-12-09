'use client';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import PresetButton from '@/components/dashboard/presetButton';
import { Separator } from '@/components/ui/separator';
import { DAY_ORDER, sortedDaysOfWeek } from '@/lib/availabilityUtils';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const WEEKENDS = ['Sat', 'Sun'];

const DAY_NAMES: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

type DayPreset = {
  label: string;
  days: string[];
};

const DAY_PRESETS: DayPreset[] = [
  { label: 'Every day', days: sortedDaysOfWeek },
  { label: 'Weekdays', days: WEEKDAYS },
  { label: 'Weekends', days: WEEKENDS },
];

/** Returns true when both lists contain exactly the same days, ignoring order. */
function hasSameDays(daysA: string[], daysB: string[]): boolean {
  if (daysA.length !== daysB.length) return false;
  return daysA.every((day) => daysB.includes(day));
}

/** Sorts days Monday through Sunday. */
function sortDays(days: string[]): string[] {
  return [...days].sort((a, b) => DAY_ORDER[a] - DAY_ORDER[b]);
}

/** A row of day-of-week toggle buttons plus Every day / Weekdays / Weekends presets. */
export default function DayOfWeekToggleGroup({
  value,
  onValueChange,
  disabled = false,
}: {
  value: string[];
  onValueChange: (days: string[]) => void;
  disabled?: boolean;
}) {
  return (
    <div className="mx-auto flex w-fit flex-col items-center gap-3">
      <ToggleGroup
        type="multiple"
        variant="outline"
        value={value}
        onValueChange={(days) => onValueChange(sortDays(days))}
        disabled={disabled}
        className="gap-3"
      >
        {sortedDaysOfWeek.map((day) => (
          <ToggleGroupItem
            key={day}
            value={day}
            aria-label={DAY_NAMES[day]}
            className="size-[35px] min-w-0 px-0 font-mono data-[state=on]:bg-primary/50 data-[state=on]:text-primary-foreground data-[state=on]:border-primary"
          >
            {day.slice(0, 2)}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Separator />
      <div className="flex flex-row gap-2">
        {DAY_PRESETS.map((preset) => {
          const isActive = hasSameDays(value, preset.days);
          return (
            <PresetButton
              key={preset.label}
              pressed={isActive}
              disabled={disabled}
              onClick={() => onValueChange(isActive ? [] : preset.days)}
            >
              {preset.label}
            </PresetButton>
          );
        })}
      </div>
    </div>
  );
}
