import { Popover, PopoverTrigger } from '@/components/ui/popover';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';
import { Button } from '@/components/ui/button';
import { ListFilter } from 'lucide-react';
import { PlayerSchedule } from '@/types/ScheduleTypes';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

/** Filter button and popover for picking players; with any selected, the table shows only hours where all of them are free. */
export default function PlayerFilterPopover({
  playerSchedules,
  selectedPlayers,
  setSelectedPlayers,
}: {
  playerSchedules: PlayerSchedule[] | undefined;
  selectedPlayers: string[];
  setSelectedPlayers: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const playersWithEmptySchedule = playerSchedules
    ?.filter(
      (schedule) => schedule.availability.weeklyAvailabilitySlots.length === 0
    )
    .map((player) => player.playerName);
  const playersWithSchedules = playerSchedules
    ?.filter(
      (schedule) => schedule.availability.weeklyAvailabilitySlots.length > 0
    )
    .map((player) => player.playerName);
  const hasPlayersToFilter = (playersWithSchedules?.length ?? 0) > 0;
  const isFiltering = selectedPlayers.length > 0;
  const areAllPlayersSelected =
    playersWithSchedules?.every((playerName) =>
      selectedPlayers.includes(playerName)
    ) ?? false;

  const togglePlayer = (playerName: string) => {
    if (selectedPlayers.includes(playerName)) {
      setSelectedPlayers(selectedPlayers.filter((name) => name !== playerName));
    } else {
      setSelectedPlayers([...selectedPlayers, playerName]);
    }
  };

  return (
    <div className="p-1">
      <Popover>
        <PopoverTrigger asChild className="text-primary-foreground font-mono">
          <Button aria-label="Filter players" disabled={!hasPlayersToFilter}>
            <ListFilter />
            {isFiltering && <span>{selectedPlayers.length}</span>}
          </Button>
        </PopoverTrigger>
        <DashboardPopoverContent className="w-fit max-w-64 p-0" align="center">
          {playersWithSchedules && playersWithSchedules.length > 0 && (
            <div className="grid grid-cols-2 px-3 py-2">
              {playersWithSchedules.map((playerName) => (
                <label
                  key={`${playerName}-filter`}
                  className={cn(
                    'flex flex-row items-center p-0.5 rounded-sm border border-transparent cursor-pointer hover:border-primary/50 hover:bg-primary/10',
                    selectedPlayers.includes(playerName) &&
                      'border-primary/50 bg-primary/10'
                  )}
                >
                  <Checkbox
                    checked={selectedPlayers.includes(playerName)}
                    onCheckedChange={() => togglePlayer(playerName)}
                    className="h-6 w-6 border-secondary-foreground"
                  />
                  <span className="mx-1 text-sm truncate max-w-[10ch]">
                    {playerName}
                  </span>
                </label>
              ))}
            </div>
          )}
          <Separator className="mx-5.5 w-auto" />
          <div className="flex items-center gap-1 px-3 py-1">
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              disabled={areAllPlayersSelected}
              onClick={() => setSelectedPlayers(playersWithSchedules ?? [])}
            >
              Select all
            </Button>
            <Separator orientation="vertical" className="h-6" />
            <Button
              variant="ghost"
              size="sm"
              className="flex-1"
              disabled={!isFiltering}
              onClick={() => setSelectedPlayers([])}
            >
              Clear
            </Button>
          </div>
          {playersWithEmptySchedule && playersWithEmptySchedule.length > 0 && (
            <>
              <Separator className="mx-5.5 w-auto" />
              <p className="font-mono px-3 py-2">
                <span className="text-sm text-muted-foreground">
                  No schedule set for:{' '}
                </span>
                <span className="text-sm">
                  {playersWithEmptySchedule.join(', ')}
                </span>
              </p>
            </>
          )}
        </DashboardPopoverContent>
      </Popover>
    </div>
  );
}
