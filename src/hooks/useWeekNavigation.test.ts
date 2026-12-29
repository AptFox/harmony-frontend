import { act, renderHook } from '@testing-library/react';
import { useWeekNavigation } from './useWeekNavigation';
import { getCurrentWeekStart, MAX_WEEKS_AHEAD } from '@/lib/availabilityUtils';

const timeZoneId = 'America/New_York';

/** Days between the current week's Monday and the shown week's Monday. */
function daysAfterCurrentWeek(
  navigation: ReturnType<typeof useWeekNavigation>
) {
  return getCurrentWeekStart(timeZoneId).until(navigation.weekStart, {
    largestUnit: 'days',
  }).days;
}

describe('useWeekNavigation', () => {
  it('starts on the current week and cannot go back', () => {
    const { result } = renderHook(() => useWeekNavigation(timeZoneId));

    expect(result.current.isCurrentWeek).toBe(true);
    expect(daysAfterCurrentWeek(result.current)).toBe(0);
    expect(result.current.canGoToPreviousWeek).toBe(false);
    expect(result.current.canGoToNextWeek).toBe(true);
  });

  it('moves one week forward and back', () => {
    const { result } = renderHook(() => useWeekNavigation(timeZoneId));

    act(() => result.current.goToNextWeek());
    expect(result.current.isCurrentWeek).toBe(false);
    expect(daysAfterCurrentWeek(result.current)).toBe(7);

    act(() => result.current.goToPreviousWeek());
    expect(result.current.isCurrentWeek).toBe(true);
  });

  it(`stops ${MAX_WEEKS_AHEAD} weeks ahead`, () => {
    const { result } = renderHook(() => useWeekNavigation(timeZoneId));

    for (let step = 0; step <= MAX_WEEKS_AHEAD; step++) {
      act(() => result.current.goToNextWeek());
    }

    expect(daysAfterCurrentWeek(result.current)).toBe(MAX_WEEKS_AHEAD * 7);
    expect(result.current.canGoToNextWeek).toBe(false);
  });
});
