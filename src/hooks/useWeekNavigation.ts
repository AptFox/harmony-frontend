import { useState } from 'react';
import { Temporal } from '@js-temporal/polyfill';
import { getWeekStart, MAX_WEEKS_AHEAD } from '@/lib/availabilityUtils';

export type WeekNavigation = {
  weekStart: Temporal.ZonedDateTime;
  isCurrentWeek: boolean;
  canGoToPreviousWeek: boolean;
  canGoToNextWeek: boolean;
  goToPreviousWeek: () => void;
  goToNextWeek: () => void;
  goToCurrentWeek: () => void;
};

/** Tracks which week a schedule table shows, from the current week up to MAX_WEEKS_AHEAD weeks later. */
export function useWeekNavigation(timeZoneId: string): WeekNavigation {
  const [weeksAhead, setWeeksAhead] = useState(0);

  const goToPreviousWeek = () =>
    setWeeksAhead((weeks) => Math.max(weeks - 1, 0));
  const goToNextWeek = () =>
    setWeeksAhead((weeks) => Math.min(weeks + 1, MAX_WEEKS_AHEAD));
  const goToCurrentWeek = () => setWeeksAhead(0);

  return {
    weekStart: getWeekStart(timeZoneId, weeksAhead),
    isCurrentWeek: weeksAhead === 0,
    canGoToPreviousWeek: weeksAhead > 0,
    canGoToNextWeek: weeksAhead < MAX_WEEKS_AHEAD,
    goToPreviousWeek,
    goToNextWeek,
    goToCurrentWeek,
  };
}
