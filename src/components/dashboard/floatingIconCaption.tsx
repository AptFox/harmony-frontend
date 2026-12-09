import { ReactNode } from 'react';
import { CircleHelp, LucideIcon } from 'lucide-react';
import { Popover, PopoverTrigger } from '@/components/ui/popover';
import FloatingTableCaption from '@/components/dashboard/floatingTableCaption';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';

/** Floating table caption that shows a centered icon (help by default) and optional text, revealing its content in a popover. */
export default function FloatingIconCaption({
  label,
  icon: Icon = CircleHelp,
  iconText,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  iconText?: string;
  children: ReactNode;
}) {
  return (
    <FloatingTableCaption>
      <div className="flex justify-center">
        <Popover>
          <PopoverTrigger
            aria-label={label}
            className="flex items-center justify-center gap-1"
          >
            <Icon className="h-5 w-5" />
            {iconText && <span>{iconText}</span>}
          </PopoverTrigger>
          <DashboardPopoverContent className="w-fit max-w-80 text-sm font-mono">
            {children}
          </DashboardPopoverContent>
        </Popover>
      </div>
    </FloatingTableCaption>
  );
}
