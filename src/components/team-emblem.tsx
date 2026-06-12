import Image from "next/image";

type TeamEmblemProps = {
  team: {
    shortName: string;
    name?: string | null;
    color?: string | null;
    emblemUrl?: string | null;
  };
  size?: number;
  className?: string;
};

export function TeamEmblem({ team, size = 32, className = "" }: TeamEmblemProps) {
  const label = team.name ?? team.shortName;

  if (!team.emblemUrl) {
    return (
      <span
        className={`team-emblem fallback ${className}`}
        style={{ width: size, height: size, background: team.color ?? "var(--surface-2)" }}
        aria-label={label}
      />
    );
  }

  return (
    <Image
      className={`team-emblem ${className}`}
      src={team.emblemUrl}
      alt={label}
      width={size}
      height={size}
      sizes={`${size}px`}
    />
  );
}
