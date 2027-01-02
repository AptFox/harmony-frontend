'use client';

import { Circle, CircleCheckBig } from 'lucide-react';
import IconPopover from '@/components/dashboard/iconPopover';
import { timeOffTextClassName } from '@/components/dashboard/scheduleTableBody';
import {
  formatWeekRange,
  getCurrentUserLocale,
  getCurrentWeekStart,
} from '@/lib/availabilityUtils';

const confirmedIconClassName =
  'text-primary drop-shadow-[0_3px_3px_rgb(0_0_0/0.9)]';

/** Formats a confirmation time for the viewer, e.g. "Dec 28, 3:12 PM". */
function formatConfirmedAt(
  confirmedAt: string,
  twelveHourClock: boolean
): string {
  const formatter = new Intl.DateTimeFormat(getCurrentUserLocale(), {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: twelveHourClock,
  });
  return formatter.format(new Date(confirmedAt));
}

/** Circle icon showing whether this week's schedule is confirmed, checked and styled like the table's TO text once it is. */
export default function ScheduleConfirmationStatus({
  confirmedAt,
  confirmedThisWeek,
  leagueTimeZoneId,
  twelveHourClock,
}: {
  confirmedAt: string | null | undefined;
  confirmedThisWeek: boolean;
  leagueTimeZoneId: string;
  twelveHourClock: boolean;
}) {
  const confirmedWeekRange = formatWeekRange(
    getCurrentWeekStart(leagueTimeZoneId)
  );
  if (confirmedThisWeek && confirmedAt) {
    return (
      <IconPopover
        label="Schedule confirmed this week"
        icon={CircleCheckBig}
        leadingText="Confirmed"
        iconClassName={confirmedIconClassName}
      >
        <div className="flex flex-col">
          <span className="text-muted-foreground font-extralight">
            Confirmed:
          </span>
          <span className={timeOffTextClassName}>
            {formatConfirmedAt(confirmedAt, twelveHourClock)}
          </span>
          <span className="text-muted-foreground font-extralight mt-2">
            Confirmed for: {confirmedWeekRange}
          </span>
        </div>
      </IconPopover>
    );
  }

  return (
    <IconPopover
      label="Schedule not confirmed this week"
      icon={Circle}
      leadingText="Confirmed"
    >
      <div className="flex flex-col">
        <span className="text-muted-foreground font-extralight">
          Unconfirmed for:
        </span>
        <span className="text-muted-foreground font-extralight mt-2">
          {confirmedWeekRange}
        </span>
      </div>
    </IconPopover>
  );
}
