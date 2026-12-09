import { PopoverArrow, PopoverContent } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

/** Popover content with the dashboard's thin bordered, shadowed style and a matching arrow. */
export default function DashboardPopoverContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof PopoverContent>) {
  return (
    <PopoverContent
      className={cn(
        'border-2 border-primary-foreground bg-secondary text-shadow-subtle shadow-[0_0_24px_8px_rgb(0_0_0/0.85)]',
        className
      )}
      {...props}
    >
      <PopoverArrow className="fill-primary-foreground" />
      {children}
    </PopoverContent>
  );
}
