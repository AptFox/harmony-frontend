import { ReactNode } from 'react';
import { CircleHelp, LucideIcon } from 'lucide-react';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';

/** An icon (help by default) with optional text before or after it that reveals its content in a popover. */
export default function IconPopover({
  label,
  icon: Icon = CircleHelp,
  leadingText,
  iconText,
  iconClassName,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  leadingText?: string;
  iconText?: string;
  iconClassName?: string;
  children: ReactNode;
}) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={label}
        className="flex shrink-0 items-center justify-center gap-1"
      >
        {leadingText && <span>{leadingText}</span>}
        <Icon className={`h-5 w-5 ${iconClassName ?? ''}`} />
        {iconText && <span>{iconText}</span>}
      </PopoverTrigger>
      <DashboardPopoverContent className="w-fit max-w-80 text-sm font-mono">
        {children}
      </DashboardPopoverContent>
    </Popover>
  );
}
