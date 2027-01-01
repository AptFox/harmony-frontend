'use client';

import { ComponentProps, useState } from 'react';
import { Camera } from 'lucide-react';
import { Dialog, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import TeamScheduleScreenshotDialog from '@/components/dashboard/teamScheduleScreenshotDialog';

/** Camera button that opens the team schedule screenshot dialog, calling `onOpen` as it opens. */
export default function TeamScheduleScreenshotButton({
  disabled,
  onOpen,
  ...screenshotProps
}: {
  disabled: boolean;
  onOpen: () => void;
} & ComponentProps<typeof TeamScheduleScreenshotDialog>) {
  const [isOpen, setIsOpen] = useState(false);

  const onOpenChange = (open: boolean) => {
    if (open) onOpen();
    setIsOpen(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button disabled={disabled}>
          <Camera />
          <span className="sr-only">Download/Share team availability</span>
        </Button>
      </DialogTrigger>
      <TeamScheduleScreenshotDialog {...screenshotProps} />
    </Dialog>
  );
}
