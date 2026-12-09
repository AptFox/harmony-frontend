/** Compact popover header: weekday | time with the date underneath in caption gray. */
export default function SlotPopoverHeader({
  weekday,
  time,
  date,
}: {
  weekday: string;
  time: string;
  date: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 border-b border-primary-foreground/30 px-3 py-2">
      <div className="flex items-center gap-1.5 font-mono text-xs font-semibold">
        <span>{weekday}</span>
        <span className="h-3 w-px bg-primary-foreground/50" />
        <span>{time}</span>
      </div>
      <p className="text-xs text-muted-foreground">{date}</p>
    </div>
  );
}
