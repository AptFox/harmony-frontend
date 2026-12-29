import { fireEvent, render, screen } from '@testing-library/react';
import ScheduleConfirmationStatus from './scheduleConfirmationStatus';
import { formatWeekRange, getCurrentWeekStart } from '@/lib/availabilityUtils';

const leagueTimeZoneId = 'America/New_York';
const leagueWeekRangeWithPlainSpaces = formatWeekRange(
  getCurrentWeekStart(leagueTimeZoneId)
).replace(/\s/g, ' ');

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

describe('ScheduleConfirmationStatus', () => {
  it('shows an empty square and the unconfirmed league week when not confirmed this week', () => {
    render(
      <ScheduleConfirmationStatus
        confirmedAt={null}
        confirmedThisWeek={false}
        leagueTimeZoneId={leagueTimeZoneId}
        twelveHourClock
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule not confirmed this week' })
    );

    expect(screen.getByText('Unconfirmed for:')).toBeInTheDocument();
    expect(
      screen.getByText(leagueWeekRangeWithPlainSpaces)
    ).toBeInTheDocument();
  });

  it('shows a checked square and the confirmation date, without its weekday, below "Confirmed:"', () => {
    render(
      <ScheduleConfirmationStatus
        confirmedAt="2026-12-28T12:00:00Z"
        confirmedThisWeek
        leagueTimeZoneId={leagueTimeZoneId}
        twelveHourClock
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule confirmed this week' })
    );

    expect(screen.getByText('Confirmed:')).toBeInTheDocument();
    expect(screen.getByText(/^Dec 2[89],/)).toBeInTheDocument();
  });

  it('names the league week the confirmation is valid for', () => {
    render(
      <ScheduleConfirmationStatus
        confirmedAt="2026-12-28T12:00:00Z"
        confirmedThisWeek
        leagueTimeZoneId={leagueTimeZoneId}
        twelveHourClock
      />
    );

    fireEvent.click(
      screen.getByRole('button', { name: 'Schedule confirmed this week' })
    );

    expect(
      screen.getByText(`Confirmed for: ${leagueWeekRangeWithPlainSpaces}`)
    ).toBeInTheDocument();
  });
});
