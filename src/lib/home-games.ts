export type HomeGameTeam = {
  slug: string;
};

export type HomeGame = {
  startsAt: Date;
  homeTeam: HomeGameTeam;
  awayTeam: HomeGameTeam;
};

export function sortHomeGames<T extends HomeGame>(games: T[], favoriteTeamSlug?: string | null) {
  return [...games].sort((a, b) => {
    const aIsFavorite = Boolean(
      favoriteTeamSlug && (a.homeTeam.slug === favoriteTeamSlug || a.awayTeam.slug === favoriteTeamSlug)
    );
    const bIsFavorite = Boolean(
      favoriteTeamSlug && (b.homeTeam.slug === favoriteTeamSlug || b.awayTeam.slug === favoriteTeamSlug)
    );

    if (aIsFavorite !== bIsFavorite) return aIsFavorite ? -1 : 1;
    return a.startsAt.getTime() - b.startsAt.getTime();
  });
}
