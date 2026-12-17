'use client';

import { KeyboardEvent, useEffect, useId, useRef } from 'react';
import { HourOfDay } from '@/types/ScheduleTypes';
import { cn } from '@/lib/utils';

export const ROW_HEIGHT_PX = 28;
const VISIBLE_ROWS = 3;
const SPACER_ROWS = Math.floor(VISIBLE_ROWS / 2);
const PAGE_SIZE = 4;
const SCROLL_SETTLE_MS = 100;

/** Converts a scroll offset into the index of the row snapped to the center of the wheel, or undefined when there are no rows. */
export function getWheelIndexFromScroll(
  scrollTop: number,
  rowHeight: number,
  rowCount: number
): number | undefined {
  if (rowCount === 0) return undefined;

  const index = Math.round(scrollTop / rowHeight);
  return Math.min(Math.max(index, 0), rowCount - 1);
}

/** Returns the row index a navigation key moves to, or undefined for keys the wheel ignores or when there are no rows. */
export function getIndexForKey(
  key: string,
  currentIndex: number,
  rowCount: number
): number | undefined {
  if (rowCount === 0) return undefined;

  const lastIndex = rowCount - 1;
  switch (key) {
    case 'ArrowUp':
      return Math.max(currentIndex - 1, 0);
    case 'ArrowDown':
      return Math.min(currentIndex + 1, lastIndex);
    case 'PageUp':
      return Math.max(currentIndex - PAGE_SIZE, 0);
    case 'PageDown':
      return Math.min(currentIndex + PAGE_SIZE, lastIndex);
    case 'Home':
      return 0;
    case 'End':
      return lastIndex;
    default:
      return undefined;
  }
}

/** A flat, scroll-snapping wheel for picking an hour that works with touch, mouse wheel, click and keyboard. */
export default function HourWheelPicker({
  label,
  hours,
  value,
  onChange,
  formatHour,
  disabled = false,
}: {
  label: string;
  hours: HourOfDay[];
  value: number;
  onChange: (hour: number) => void;
  formatHour: (hour: HourOfDay) => string;
  disabled?: boolean;
}) {
  const listId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hasScrolledOnceRef = useRef(false);
  const selectedIndex = hours.findIndex((hour) => hour.hour === value);
  const getOptionId = (hour: HourOfDay) => `${listId}-${hour.hour}`;

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || selectedIndex < 0) return;

    const targetScrollTop = selectedIndex * ROW_HEIGHT_PX;
    const isAlreadyCentered =
      Math.abs(container.scrollTop - targetScrollTop) < 1;
    if (isAlreadyCentered) return;

    container.scrollTo({
      top: targetScrollTop,
      behavior: hasScrolledOnceRef.current ? 'smooth' : 'instant',
    });
    hasScrolledOnceRef.current = true;
  }, [selectedIndex]);

  useEffect(() => {
    return () => clearTimeout(settleTimerRef.current);
  }, []);

  const selectHour = (hour: number) => {
    if (disabled || hour === value) return;
    onChange(hour);
  };

  const selectCenteredHour = () => {
    const container = scrollRef.current;
    if (!container) return;

    const centeredIndex = getWheelIndexFromScroll(
      container.scrollTop,
      ROW_HEIGHT_PX,
      hours.length
    );
    if (centeredIndex === undefined) return;

    selectHour(hours[centeredIndex].hour);
  };

  const handleScroll = () => {
    clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(selectCenteredHour, SCROLL_SETTLE_MS);
  };

  const handleOptionKeyDown = (
    event: KeyboardEvent<HTMLDivElement>,
    hour: HourOfDay
  ) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;

    event.preventDefault();
    selectHour(hour.hour);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nextIndex = getIndexForKey(event.key, selectedIndex, hours.length);
    if (nextIndex === undefined) return;

    event.preventDefault();
    selectHour(hours[nextIndex].hour);
  };

  const selectedHour = hours[selectedIndex];
  const spacer = <div style={{ height: SPACER_ROWS * ROW_HEIGHT_PX }} />;

  return (
    <div
      className={cn(
        'relative w-16 rounded-md border bg-background/40',
        disabled && 'pointer-events-none opacity-50'
      )}
    >
      <div
        className="pointer-events-none absolute inset-x-1 rounded-md border border-primary bg-primary/50 shadow"
        style={{ top: SPACER_ROWS * ROW_HEIGHT_PX, height: ROW_HEIGHT_PX }}
      />
      <div
        ref={scrollRef}
        role="listbox"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-activedescendant={
          selectedHour ? getOptionId(selectedHour) : undefined
        }
        aria-disabled={disabled}
        onScroll={handleScroll}
        onKeyDown={handleKeyDown}
        className="relative snap-y snap-mandatory overflow-y-scroll overscroll-contain rounded-md [mask-image:linear-gradient(to_bottom,rgb(0_0_0/0.3),black_33%,black_67%,rgb(0_0_0/0.3))] [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
        style={{ height: VISIBLE_ROWS * ROW_HEIGHT_PX }}
      >
        {spacer}
        {hours.map((hour, index) => {
          const isSelected = index === selectedIndex;
          return (
            <div
              key={hour.hour}
              id={getOptionId(hour)}
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => selectHour(hour.hour)}
              onKeyDown={(event) => handleOptionKeyDown(event, hour)}
              className={cn(
                'flex cursor-pointer snap-center items-center justify-center font-mono text-sm transition-colors focus:outline-none',
                isSelected
                  ? 'font-semibold text-primary-foreground'
                  : 'text-muted-foreground'
              )}
              style={{ height: ROW_HEIGHT_PX }}
            >
              {formatHour(hour)}
            </div>
          );
        })}
        {spacer}
      </div>
    </div>
  );
}
