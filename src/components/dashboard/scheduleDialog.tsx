'use client';

import { Dispatch, SetStateAction, useState } from 'react';
import { ScheduleTableDialog } from '@/components/dashboard/scheduleTableDialog';
import SchedulePreviewDialog from '@/components/dashboard/schedulePreviewDialog';
import { HourOfDay } from '@/types/ScheduleTypes';

/** The schedule card's dialog: opens on the preview while the schedule needs confirming, otherwise straight on the editor. */
export default function ScheduleDialog({
  hoursInDay,
  needsConfirmation,
  dialogOpen,
  setDialogOpen,
}: {
  hoursInDay: HourOfDay[];
  needsConfirmation: boolean;
  dialogOpen: boolean;
  setDialogOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const [isEditing, setIsEditing] = useState(!needsConfirmation);
  const [wasOpen, setWasOpen] = useState(dialogOpen);
  if (dialogOpen !== wasOpen) {
    setWasOpen(dialogOpen);
    if (dialogOpen) setIsEditing(!needsConfirmation);
  }

  if (isEditing) {
    return (
      <ScheduleTableDialog
        hoursInDay={hoursInDay}
        setDialogOpen={setDialogOpen}
      />
    );
  }

  return (
    <SchedulePreviewDialog
      hoursInDay={hoursInDay}
      onUpdate={() => setIsEditing(true)}
      closeDialog={() => setDialogOpen(false)}
    />
  );
}
