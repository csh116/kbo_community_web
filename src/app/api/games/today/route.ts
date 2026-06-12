import { NextResponse } from "next/server";
import { getGamesWithCacheFallback } from "@/lib/kbo";
import { formatWeatherChip, getGameWeatherSummary } from "@/lib/weather";

export async function GET() {
  const games = await getGamesWithCacheFallback(new Date());
  const gamesWithWeather = await Promise.all(games.map(async (game) => {
    const weather = await getGameWeatherSummary(game.stadium, game.startsAt);

    return {
      ...game,
      weather: weather ? {
        chip: formatWeatherChip(weather),
        condition: weather.condition,
        temperature: weather.temperature,
        rainProbability: weather.precipitationProbability,
        isIndoor: weather.isIndoor
      } : null
    };
  }));

  return NextResponse.json({ games: gamesWithWeather });
}
