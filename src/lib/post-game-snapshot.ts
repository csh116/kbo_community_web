import { getGamesWithCacheFallback } from "@/lib/kbo";

export type SnapshotCandidateGame = {
  id: string;
  startsAt: Date;
  status: string;
  inningLabel?: string | null;
  homeTeamId: string;
  awayTeamId: string;
  homeScore?: number | null;
  awayScore?: number | null;
};

export type PostGameSnapshot = {
  gameId: string;
  gameSnapshotTakenAt: Date;
  gameSnapshotStatus: string;
  gameSnapshotInningLabel: string | null;
  gameSnapshotAwayScore: number | null;
  gameSnapshotHomeScore: number | null;
};

function gamePriority(game: SnapshotCandidateGame, now: Date) {
  if (game.status === "LIVE") return 0;
  if (game.status === "SCHEDULED" && game.startsAt.getTime() >= now.getTime()) return 1;
  if (game.status === "FINAL") return 2;
  if (game.status === "POSTPONED" || game.status === "CANCELED") return 3;
  return 4;
}

function compareCandidateGames(a: SnapshotCandidateGame, b: SnapshotCandidateGame, now: Date) {
  const priorityDiff = gamePriority(a, now) - gamePriority(b, now);
  if (priorityDiff !== 0) return priorityDiff;

  if (a.status === "SCHEDULED" && b.status === "SCHEDULED") {
    return a.startsAt.getTime() - b.startsAt.getTime();
  }

  if (a.status === "FINAL" && b.status === "FINAL") {
    return b.startsAt.getTime() - a.startsAt.getTime();
  }

  return a.startsAt.getTime() - b.startsAt.getTime();
}

export function selectGameForTeamSnapshot<T extends SnapshotCandidateGame>(
  games: T[],
  teamId: string,
  now = new Date()
) {
  return games
    .filter((game) => game.homeTeamId === teamId || game.awayTeamId === teamId)
    .sort((a, b) => compareCandidateGames(a, b, now))[0] ?? null;
}

export function createPostGameSnapshot(game: SnapshotCandidateGame, now = new Date()): PostGameSnapshot {
  return {
    gameId: game.id,
    gameSnapshotTakenAt: now,
    gameSnapshotStatus: game.status,
    gameSnapshotInningLabel: game.inningLabel ?? null,
    gameSnapshotAwayScore: game.awayScore ?? null,
    gameSnapshotHomeScore: game.homeScore ?? null
  };
}

export async function getTeamBoardPostGameSnapshot(teamId?: string | null, now = new Date()) {
  if (!teamId) return null;

  const games = await getGamesWithCacheFallback(now);
  const game = selectGameForTeamSnapshot(games, teamId, now);
  return game ? createPostGameSnapshot(game, now) : null;
}
