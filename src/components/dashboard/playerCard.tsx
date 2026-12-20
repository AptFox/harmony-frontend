import { useState } from 'react';
import Image from 'next/image';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useUser } from '@/contexts';
import { usePlayer } from '@/hooks/usePlayer';
import DashboardCard from '@/components/dashboard/dashboardCard';
import PlayerStatBadges from '@/components/dashboard/playerStatBadges';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';

type DetailImageSource = {
  src: string;
  alt: string;
};

type PlayerDetail = {
  label: string;
  value: string | number | undefined;
  image?: DetailImageSource;
};

/** A small logo badge shown after a detail's value; it hides itself if the image fails to load. */
function DetailImage({ src, alt }: DetailImageSource) {
  const [hasFailedToLoad, setHasFailedToLoad] = useState(false);
  if (hasFailedToLoad) return null;

  return (
    <div className="shrink-0 rounded-md bg-white p-0.5 shadow">
      <Image
        src={src}
        alt={alt}
        width={28}
        height={28}
        className="size-7 object-contain drop-shadow-md transition-transform duration-300 hover:scale-110"
        onError={() => setHasFailedToLoad(true)}
      />
    </div>
  );
}

export default function PlayerCard({ orgId }: { orgId: string | undefined }) {
  const { player, isLoading } = usePlayer(orgId);
  const { user, avatarUrl } = useUser();
  const [isCollapsed, setIsCollapsed] = useState(true);
  const cardTitle = player ? player.name : 'Player Details';

  const avatar = avatarUrl && (
    <div className="shrink-0 rounded-full border-3 border-primary-foreground">
      <Image
        src={avatarUrl}
        alt={`${user?.displayName}'s avatar`}
        width={64}
        height={64}
        loading="eager"
        className="rounded-full"
      />
    </div>
  );

  const collapseToggle = () => (
    <Button
      variant="outline"
      size="icon"
      aria-label={isCollapsed ? 'Show details' : 'Hide details'}
      aria-expanded={!isCollapsed}
      onClick={() => setIsCollapsed(!isCollapsed)}
    >
      {isCollapsed ? <ChevronDown /> : <ChevronUp />}
    </Button>
  );

  const skillGroup = player?.team?.skillGroup;
  const skillGroupLogo = skillGroup?.imageUrl
    ? { src: skillGroup.imageUrl, alt: `${skillGroup.name} logo` }
    : undefined;

  const franchise = player?.team?.franchise;
  const franchiseLogo = franchise?.imageUrl
    ? { src: franchise.imageUrl, alt: `${franchise.name} logo` }
    : undefined;

  const playerDetails: PlayerDetail[] = [
    {
      label: 'Team role',
      value: player?.teamRole ? player.teamRole : 'Player',
    },
    {
      label: 'Skill Group',
      value: skillGroup ? skillGroup.name : 'N/A',
      image: skillGroupLogo,
    },
    {
      label: 'Franchise',
      value: franchise ? franchise.name : 'N/A',
      image: franchiseLogo,
    },
    { label: 'Slot', value: player?.slot ?? 'N/A' },
  ];

  return (
    orgId && (
      <DashboardCard
        title={cardTitle}
        titleImage={avatar}
        subtitle={<PlayerStatBadges orgId={orgId} />}
        secondElement={collapseToggle}
        childrenClassName={isCollapsed ? 'hidden' : 'h-auto min-h-40'}
        showSeparator={!isCollapsed}
        parentClassName="max-w-none"
        isLoading={isLoading}
        skeletonRows={playerDetails.length}
      >
        <div className="flex-1 py-0.5 px-1 [&>div]:h-full">
          <Table className="h-full border-separate border-spacing-0 font-mono text-sm">
            <TableBody>
              {playerDetails.map(({ label, value, image }) => (
                <TableRow
                  key={label}
                  className="hover:bg-transparent even:*:bg-primary/10 even:*:border-y even:*:border-primary/50 even:*:first:rounded-l-md even:*:first:border-l even:*:last:rounded-r-md even:*:last:border-r"
                >
                  <TableCell className="whitespace-nowrap">{label}:</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2">
                      {value}
                      {image && (
                        <DetailImage
                          key={image.src}
                          src={image.src}
                          alt={image.alt}
                        />
                      )}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </DashboardCard>
    )
  );
}
