'use client';

import { Suspense, use, useState } from 'react';
import { browser } from 'react-dom';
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

/** Picks the tagline in the browser only, so the server's empty placeholder never mismatches it. */
function BrowserTagline() {
  use(browser('The tagline is picked at random.'));
  const [tagline] = useState(pickRandomTagline);
  return tagline;
}

/** A random funny tagline, rendered as an empty line on the server and filled in by the browser. */
export default function HarmonyTagline({
  className,
}: {
  className?: ClassValue;
}) {
  return (
    <p
      className={cn(
        'mt-2 min-h-10 text-sm text-center italic text-muted-foreground',
        className
      )}
    >
      <Suspense fallback={null}>
        <BrowserTagline />
      </Suspense>
    </p>
  );
}
