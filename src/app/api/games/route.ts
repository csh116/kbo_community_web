import { NextRequest, NextResponse } from "next/server";
import { getGamesWithCacheFallback } from "@/lib/kbo";
import { formatWeatherChip, getGameWeatherSummary } from "@/lib/weather";

export async function GET(request: NextRequest) {
  const dateParam = request.nextUrl.searchParams.get("date");
  const date = dateParam ? new Date(`${dateParam}T12:00:00+09:00`) : new Date();
  const games = await getGamesWithCacheFallback(date);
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
