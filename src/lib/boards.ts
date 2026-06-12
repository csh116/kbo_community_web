export type SortableCommunityBoard = {
  slug: string;
  name: string;
  team?: {
    slug: string;
    name: string;
    _count?: {
      users: number;
    };
  } | null;
};

export function sortCommunityBoards<T extends SortableCommunityBoard>(
  boards: T[],
  favoriteTeamSlug?: string | null
) {
  const favoriteBoard = favoriteTeamSlug
    ? boards.find((board) => board.team?.slug === favoriteTeamSlug)
    : undefined;
  const freeBoard = boards.find((board) => board.slug === "free");
  const excludedSlugs = new Set([favoriteBoard?.slug, freeBoard?.slug].filter(Boolean));

  const rankedTeamBoards = boards
    .filter((board) => board.team && !excludedSlugs.has(board.slug))
    .sort((a, b) => {
      const userDiff = (b.team?._count?.users ?? 0) - (a.team?._count?.users ?? 0);
      return userDiff || (a.team?.name ?? a.name).localeCompare(b.team?.name ?? b.name, "ko");
    });

  return [favoriteBoard, freeBoard, ...rankedTeamBoards].filter((board): board is T => Boolean(board));
}
