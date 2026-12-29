import { Popover, PopoverTrigger } from '@/components/ui/popover';
import DashboardPopoverContent from '@/components/dashboard/dashboardPopoverContent';
import { Button } from '@/components/ui/button';
import { ListFilter } from 'lucide-react';
import { PlayerSchedule } from '@/types/ScheduleTypes';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { splitSchedulesByConfirmation } from '@/lib/availabilityUtils';

/** Filter button and popover for picking players confirmed this week; with any selected, the table shows only hours where all of them are free. */
export default function PlayerFilterPopover({
  playerSchedules,
  leagueTimeZoneId,
  selectedPlayers,
  setSelectedPlayers,
}: {
  playerSchedules: PlayerSchedule[] | undefined;
  leagueTimeZoneId: string;
  selectedPlayers: string[];
  setSelectedPlayers: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const playersWithEmptySchedule = playerSchedules
    ?.filter(
      (schedule) => schedule.availability.weeklyAvailabilitySlots.length === 0
    )
    .map((player) => player.playerName);
  const { confirmed, unconfirmed } = splitSchedulesByConfirmation(
    playerSchedules,
    leagueTimeZoneId
  );
  const playersWithSchedules = confirmed.map((player) => player.playerName);
  const unconfirmedPlayers = unconfirmed.map((player) => player.playerName);
  const hasPlayersToFilter = playersWithSchedules.length > 0;
  const isFiltering = selectedPlayers.length > 0;
  const areAllPlayersSelected = playersWithSchedules.every((playerName) =>
    selectedPlayers.includes(playerName)
  );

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
          {hasPlayersToFilter && (
            <div className="grid grid-cols-2 px-3 py-2">
              {playersWithSchedules.map((playerName) => (
                <label
                  key={`${playerName}-filter`}
                  className="flex flex-row items-center p-0.5 cursor-pointer"
                >
                  <Checkbox
                    checked={selectedPlayers.includes(playerName)}
                    onCheckedChange={() => togglePlayer(playerName)}
                    className="h-6 w-6 border-secondary-foreground"
                  />
                  <span
                    className={cn(
                      'ml-1 px-1.5 rounded-sm border border-transparent text-sm truncate max-w-[10ch]',
                      selectedPlayers.includes(playerName) &&
                        'border-primary bg-primary/20'
                    )}
                  >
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
              onClick={() => setSelectedPlayers(playersWithSchedules)}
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
          {unconfirmedPlayers.length > 0 && (
            <>
              <Separator className="mx-5.5 w-auto" />
              <p className="font-mono px-3 py-2">
                <span className="text-sm text-muted-foreground">
                  Unconfirmed:{' '}
                </span>
                <span className="text-sm text-muted-foreground">
                  {unconfirmedPlayers.join(', ')}
                </span>
              </p>
            </>
          )}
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
