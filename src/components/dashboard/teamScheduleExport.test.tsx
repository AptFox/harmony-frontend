import { render, screen } from '@testing-library/react';
import TeamScheduleExport, { MAX_EXPORT_ROWS } from './teamScheduleExport';
import { PlayerSchedule } from '@/types/ScheduleTypes';

const timeZoneId = 'America/New_York';
const clippedHoursNote = 'Start of range clipped, exports favor evening hours';

/** Builds a player confirmed this week who is free on Monday between the given times. */
function mondayPlayer(startTime: string, endTime: string): PlayerSchedule {
  return {
    playerId: 1,
    playerName: 'Alice',
    availability: {
      weeklyAvailabilitySlots: [
        {
          id: 'alice-slot',
          userId: 'alice-user',
          dayOfWeek: 'Mon',
          startTime,
          endTime,
          timeZoneId,
        },
      ],
      timeOffs: [],
      confirmedAt: new Date().toISOString(),
    },
  };
}

/** The hour labels down the table's first column. */
function getHourColumnLabels(): string[] {
  const bodyRows = screen.getAllByRole('row').slice(1);
  return bodyRows.map((row) => row.querySelector('td')!.textContent!);
}

/** Renders the export for one player free on Monday between the given times, with 24-hour labels. */
function renderExport(startTime: string, endTime: string) {
  render(
    <TeamScheduleExport
      teamName="PL Spectre"
      confirmedSchedules={[mondayPlayer(startTime, endTime)]}
      selectedPlayers={[]}
      leagueTimeZoneId={timeZoneId}
      twelveHourClock={false}
    />
  );
}

describe('TeamScheduleExport', () => {
  it('shows every hour of a short range', () => {
    renderExport('18:00:00', '21:00:00');

    expect(getHourColumnLabels()).toEqual(['18h', '19h', '20h', '21h']);
    expect(screen.queryByText(clippedHoursNote)).not.toBeInTheDocument();
  });

  it('keeps the latest hours when the range is longer than the row limit', () => {
    renderExport('10:00:00', '22:00:00');

    const hourLabels = getHourColumnLabels();
    expect(hourLabels).toHaveLength(MAX_EXPORT_ROWS);
    expect(hourLabels[0]).toBe('14h');
    expect(hourLabels.at(-1)).toBe('22h');
    expect(screen.getByText(clippedHoursNote)).toBeInTheDocument();
  });
});
