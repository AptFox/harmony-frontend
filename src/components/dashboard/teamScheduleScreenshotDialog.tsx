'use client';

import { ComponentProps, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { Download, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import TeamScheduleExport, {
  EXPORT_SCALE,
  EXPORT_WIDTH,
} from '@/components/dashboard/teamScheduleExport';
import {
  canShareImage,
  captureElementAsPng,
  downloadImage,
  shareImage,
} from '@/lib/imageExport';
import { getCurrentWeekStart } from '@/lib/availabilityUtils';
import { useUser } from '@/contexts';

type ScreenshotProps = Omit<
  ComponentProps<typeof TeamScheduleExport>,
  'ref' | 'twelveHourClock'
>;

/** Builds a file name like "team-name-schedule-2027-01-04.png" from the team and the current week's Monday. */
function buildFileName(teamName: string, leagueTimeZoneId: string): string {
  const teamSlug = teamName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const weekStartDate = getCurrentWeekStart(leagueTimeZoneId)
    .toPlainDate()
    .toString();
  return `${teamSlug || 'team'}-schedule-${weekStartDate}.png`;
}

/** Dialog previewing a shareable image of the team schedule; its capture only starts once the dialog opens. */
export default function TeamScheduleScreenshotDialog(
  screenshotProps: ScreenshotProps
) {
  return (
    <DialogContent className="flex max-h-[100dvh] max-w-sm flex-col overflow-y-auto bg-secondary sm:max-w-115">
      <DialogHeader>
        <DialogTitle>Share team availability</DialogTitle>
        <DialogDescription>
          This is a preview of your teams availability
        </DialogDescription>
      </DialogHeader>
      <ScreenshotPreview {...screenshotProps} />
    </DialogContent>
  );
}

/** Draws the team schedule off-screen at a fixed width, captures it, and previews the image with download and share buttons. */
function ScreenshotPreview(screenshotProps: ScreenshotProps) {
  const { user } = useUser();
  const twelveHourClock = user?.twelveHourClock ?? true;
  const exportRef = useRef<HTMLDivElement>(null);
  const [image, setImage] = useState<Blob | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageHeight, setImageHeight] = useState(0);
  const [captureFailed, setCaptureFailed] = useState(false);
  const { teamName, leagueTimeZoneId } = screenshotProps;
  const fileName = buildFileName(teamName, leagueTimeZoneId);

  useEffect(() => {
    const exportElement = exportRef.current;
    if (!exportElement) return;
    let isCancelled = false;
    let createdUrl: string | null = null;

    captureElementAsPng(exportElement, EXPORT_SCALE)
      .then((capturedImage) => {
        if (isCancelled) return;
        createdUrl = URL.createObjectURL(capturedImage);
        setImageHeight(exportElement.offsetHeight);
        setImage(capturedImage);
        setImageUrl(createdUrl);
      })
      .catch(() => {
        if (isCancelled) return;
        setCaptureFailed(true);
        toast.error('Could not create the schedule image');
      });

    return () => {
      isCancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, []);

  const share = async () => {
    if (!image) return;
    try {
      await shareImage(image, fileName, `${teamName} schedule`);
    } catch (error) {
      const userClosedShareMenu =
        error instanceof DOMException && error.name === 'AbortError';
      if (!userClosedShareMenu) toast.error('Could not share the image');
    }
  };

  const showShareButton = image !== null && canShareImage(image, fileName);

  /** The captured image once ready, a failure note if capturing failed, otherwise a spinner. */
  const previewContent = () => {
    if (imageUrl) {
      return (
        <Image
          src={imageUrl}
          alt={`${teamName} schedule`}
          width={EXPORT_WIDTH}
          height={imageHeight}
          unoptimized
          className="h-auto w-full"
        />
      );
    }
    if (captureFailed) {
      return <p className="text-sm text-muted-foreground">Image unavailable</p>;
    }
    return <Spinner />;
  };

  return (
    <>
      <div
        className="mx-auto flex min-h-40 w-full items-center justify-center overflow-hidden rounded-md border"
        style={{ maxWidth: EXPORT_WIDTH }}
      >
        {previewContent()}
      </div>
      <DialogFooter className="flex flex-row justify-end gap-1">
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
        <Button
          onClick={() => image && downloadImage(image, fileName)}
          disabled={!image}
        >
          Download
          <Download />
        </Button>
        {showShareButton && (
          <Button variant="outline" size="icon" onClick={share}>
            <Share2 />
            <span className="sr-only">Share image</span>
          </Button>
        )}
      </DialogFooter>
      {createPortal(
        <div
          aria-hidden
          className="pointer-events-none fixed top-0 -left-[10000px]"
        >
          <TeamScheduleExport
            ref={exportRef}
            twelveHourClock={twelveHourClock}
            {...screenshotProps}
          />
        </div>,
        document.body
      )}
    </>
  );
}
