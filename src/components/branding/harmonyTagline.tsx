'use client';

import { useEffect, useState } from 'react';

export const taglines = [
  'Like eHarmony but your matches actually show up.',
  'Keeping gamers, gaming.',
  'Your teammates still ghost you, but now you know when.',
  'We found your perfect match: Tuesday, 8pm.',
  "It's not you, it's your schedule.",
  'The only relationship status that matters: available.',
  'Commitment issues? Me too.',
];

/** Picks one tagline at random. */
function pickRandomTagline(): string {
  const index = Math.floor(Math.random() * taglines.length);
  return taglines[index];
}

/** A random funny tagline, picked after mount so the server and client renders match. */
export default function HarmonyTagline() {
  const [tagline, setTagline] = useState<string | undefined>(undefined);

  useEffect(() => {
    setTagline(pickRandomTagline());
  }, []);

  return (
    <p className="mt-2 min-h-10 text-sm text-center italic text-muted-foreground">
      {tagline}
    </p>
  );
}
