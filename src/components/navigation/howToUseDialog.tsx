'use client';

import { CircleHelp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type HelpTopic = {
  value: string;
  label: string;
  tips: string[];
};

const helpTopics: HelpTopic[] = [
  {
    value: 'my-schedule',
    label: 'My Schedule',
    tips: [
      'Pick the days and hours you are normally available.',
      'Your schedule repeats every week. Unless you update it.',
      'If your time zone changes, update your schedule.',
    ],
  },
  {
    value: 'time-off',
    label: 'Time Off (TO)',
    tips: [
      'Time Off is for scheduling exceptions to your normal availability.',
      'Time Off can be scheduled up to 90 days in the future.',
      'Notes added to Time Off entries are only visible to you.',
      'Teammates see you as unavailable during your time off, and it shows as "TO" on your schedule.',
      'Time off is removed automatically after it passes.',
    ],
  },
  {
    value: 'my-team',
    label: 'My Team',
    tips: [
      "Your team has it's own schedule table.",
      'There is a separate schedule table for the other teams on your franchise.',
      'The franchise schedule card has a tab for each of your franchises teams. (excluding yours)',
      'Each hour shows how many players are available. Darker hours have more players available.',
      'Tap an hour to see who is available.',
      'Use the time zone selector and player filter to change what the card shows.',
    ],
  },
];

/** Drawer item that opens a dialog explaining time off, recurring schedules and the franchise schedule card. */
export default function HowToUseDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="h-10 w-full justify-start border border-transparent text-xl font-semibold [&_svg]:size-5"
        >
          <CircleHelp />
          How to use
        </Button>
      </DialogTrigger>
      <DialogContent className="flex h-[70dvh] max-h-[70dvh] max-w-115 flex-col bg-secondary">
        <DialogHeader>
          <DialogTitle>How to use</DialogTitle>
          <DialogDescription>How Harmony works</DialogDescription>
        </DialogHeader>
        <Tabs
          defaultValue={helpTopics[0].value}
          className="flex min-h-0 flex-1 flex-col"
        >
          <TabsList className="w-full border">
            {helpTopics.map(({ value, label }) => (
              <TabsTrigger key={value} value={value} className="grow">
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
          {helpTopics.map(({ value, tips }) => (
            <TabsContent
              key={value}
              value={value}
              className="min-h-0 flex-1 overflow-y-auto"
            >
              <ul className="text-sm">
                {tips.map((tip) => (
                  <li
                    key={tip}
                    className="rounded-md border border-transparent p-2 even:border-primary/50 even:bg-primary/10"
                  >
                    {tip}
                  </li>
                ))}
              </ul>
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
