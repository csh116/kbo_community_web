import { getGamesWithCacheFallback } from "@/lib/kbo";
import { GamesSchedule, type ScheduleGame } from "@/components/games-schedule";
import { formatWeatherChip, getGameWeatherSummary } from "@/lib/weather";

export default async function GamesPage({
  searchParams
}: {
  searchParams: { date?: string };
}) {
  const { date } = searchParams;
  const selectedDate = date ? new Date(`${date}T12:00:00+09:00`) : new Date();
  const games = await getGamesWithCacheFallback(selectedDate);
  const selectedDateText = selectedDate.toISOString().slice(0, 10);
  const initialGames: ScheduleGame[] = await Promise.all(games.map(async (game) => {
    const weather = await getGameWeatherSummary(game.stadium, game.startsAt);

    return {
      id: game.id,
      startsAt: game.startsAt.toISOString(),
      status: game.status,
      stadium: game.stadium,
      homeScore: game.homeScore,
      awayScore: game.awayScore,
      homeTeam: {
        id: game.homeTeam.id,
        slug: game.homeTeam.slug,
        name: game.homeTeam.name,
        shortName: game.homeTeam.shortName,
        color: game.homeTeam.color,
        emblemUrl: game.homeTeam.emblemUrl
      },
      awayTeam: {
        id: game.awayTeam.id,
        slug: game.awayTeam.slug,
        name: game.awayTeam.name,
        shortName: game.awayTeam.shortName,
        color: game.awayTeam.color,
        emblemUrl: game.awayTeam.emblemUrl
      },
      weather: weather ? {
        chip: formatWeatherChip(weather),
        condition: weather.condition,
        temperature: weather.temperature,
        rainProbability: weather.precipitationProbability,
        isIndoor: weather.isIndoor
      } : null,
      _count: game._count
    };
  }));

  return (
    <main className="container">
      <GamesSchedule initialDate={selectedDateText} initialGames={initialGames} />
    </main>
  );
}
