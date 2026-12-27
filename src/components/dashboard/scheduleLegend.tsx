import IconPopover from '@/components/dashboard/iconPopover';
import { timeOffTextClassName } from '@/components/dashboard/scheduleTableBody';

/** Help icon explaining the schedule table's abbreviations and naming its time zone. */
export default function ScheduleLegend({
  formattedTimeZone,
}: {
  formattedTimeZone: string;
}) {
  return (
    <IconPopover label="Schedule legend">
      <div className="flex flex-col">
        <span className="text-muted-foreground font-extralight">
          <span className={timeOffTextClassName}>TO</span> = Time Off
        </span>
        <span className="text-muted-foreground font-extralight">
          TZ: {formattedTimeZone}
        </span>
      </div>
    </IconPopover>
  );
}
