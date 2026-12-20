import { Users } from 'lucide-react';
import { TabsTrigger } from '@/components/ui/tabs';
import { Team } from '@/types/OrganizationTypes';

/** Returns the chosen team if it's one of the tabs, else the player's own team, else the first tab. */
export function getShownTeamId(
  teams: Team[] | undefined,
  chosenTeamId: string | undefined,
  playerTeamId: string | undefined
): string | undefined {
  const isTab = (teamId: string | undefined) =>
    teams?.some((team) => team.id === teamId);
  if (isTab(chosenTeamId)) return chosenTeamId;
  if (isTab(playerTeamId)) return playerTeamId;
  return teams?.[0]?.id;
}

/** A tab for one franchise team, labelled with its skill group acronym and marked with a users icon when it's the player's own team. */
export function FranchiseTeamTabTrigger({
  team,
  isPlayerTeam,
}: {
  team: Team;
  isPlayerTeam: boolean;
}) {
  return (
    <TabsTrigger className="grow gap-1.5" value={team.id}>
      {team.skillGroup.acronym}
      {isPlayerTeam && (
        <>
          <Users aria-hidden="true" className="size-3" />
          <span className="sr-only">(your team)</span>
        </>
      )}
    </TabsTrigger>
  );
}
