'use client';

import { useEffect, useState } from 'react';
import { type ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

export const taglines = [
  'Like eHarmony but your matches actually show up.',
  'Keeping gamers, gaming.',
  'Good evening, gamer.',
  'Your teammates still ghost you, but now you know when.',
  'We found your perfect match: Tuesday, 8pm.',
  "It's not you, it's your schedule.",
  'The only relationship status that matters: available.',
  'Commitment issues? Me too.',
  'gg, no re',
  'brb, scheduling...',
];

/** Picks one tagline at random. */
function pickRandomTagline(): string {
  const index = Math.floor(Math.random() * taglines.length);
  return taglines[index];
}

/** A random funny tagline, picked after mount so the server and client renders match. */
export default function HarmonyTagline({
  className,
}: {
  className?: ClassValue;
}) {
  const [tagline, setTagline] = useState<string | undefined>(undefined);

  useEffect(() => {
    setTagline(pickRandomTagline());
  }, []);

  return (
    <p
      className={cn(
        'mt-2 min-h-10 text-sm text-center italic text-muted-foreground',
        className
      )}
    >
      {tagline}
    </p>
  );
}
