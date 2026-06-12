import { TeamEmblem } from "@/components/team-emblem";

type TeamBadgeProps = {
  team?: {
    shortName: string;
    name?: string;
    color?: string | null;
    emblemUrl?: string | null;
  } | null;
  compact?: boolean;
};

export function TeamBadge({ team, compact = false }: TeamBadgeProps) {
  if (!team) return null;

  return (
    <span className={`team-badge ${compact ? "compact" : ""}`} title={team.name ?? team.shortName}>
      <TeamEmblem team={team} size={compact ? 18 : 22} />
      <span>{team.shortName}</span>
    </span>
  );
}
