import { z } from "zod";
import { getKoreanStadiumName } from "@/lib/game-ui";

export type StadiumLocation = {
  key: string;
  displayName: string;
  shortName: string;
  latitude: number;
  longitude: number;
  isDome?: boolean;
};

export type GameWeatherSummary = {
  stadium: StadiumLocation;
  forecastTime: string;
  temperature: number | null;
  precipitationProbability: number | null;
  precipitation: number | null;
  windSpeed: number | null;
  weatherCode: number | null;
  condition: string;
  isIndoor: boolean;
};

const STADIUM_LOCATIONS: Array<[RegExp, StadiumLocation]> = [
  [/(JAMSIL|잠실)/i, { key: "jamsil", displayName: "잠실야구장", shortName: "잠실", latitude: 37.5122, longitude: 127.0719 }],
  [/(GOCHEOK|고척)/i, { key: "gocheok", displayName: "고척스카이돔", shortName: "고척", latitude: 37.4982, longitude: 126.8671, isDome: true }],
  [/(INCHEON|MUNHAK|문학|인천)/i, { key: "incheon", displayName: "인천 SSG 랜더스필드", shortName: "문학", latitude: 37.437, longitude: 126.6933 }],
  [/(SUWON|수원)/i, { key: "suwon", displayName: "수원 KT위즈파크", shortName: "수원", latitude: 37.2998, longitude: 127.0097 }],
  [/(DAEJEON|대전|HANWHA LIFE)/i, { key: "daejeon", displayName: "대전 한화생명 볼파크", shortName: "대전", latitude: 36.3171, longitude: 127.4289 }],
  [/(GWANGJU|광주|KIA CHAMPIONS)/i, { key: "gwangju", displayName: "광주-KIA 챔피언스 필드", shortName: "광주", latitude: 35.1682, longitude: 126.8891 }],
  [/(DAEGU|대구|LIONS PARK)/i, { key: "daegu", displayName: "대구 삼성 라이온즈 파크", shortName: "대구", latitude: 35.8411, longitude: 128.6816 }],
  [/(CHANGWON|창원|NC PARK)/i, { key: "changwon", displayName: "창원NC파크", shortName: "창원", latitude: 35.2225, longitude: 128.5823 }],
  [/(SAJIK|BUSAN|사직|부산)/i, { key: "sajik", displayName: "사직야구장", shortName: "사직", latitude: 35.194, longitude: 129.0615 }]
];

const forecastSchema = z.object({
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(z.number().nullable()).optional(),
    precipitation_probability: z.array(z.number().nullable()).optional(),
    precipitation: z.array(z.number().nullable()).optional(),
    wind_speed_10m: z.array(z.number().nullable()).optional(),
    weather_code: z.array(z.number().nullable()).optional()
  })
});

export function getStadiumLocation(stadium: string): StadiumLocation | null {
  const normalized = getKoreanStadiumName(stadium);
  const matched = STADIUM_LOCATIONS.find(([pattern]) => pattern.test(`${stadium} ${normalized}`));
  return matched?.[1] ?? null;
}

export function getWeatherCondition(code?: number | null) {
  if (code == null) return "예보 준비 중";
  if (code === 0) return "맑음";
  if ([1, 2, 3].includes(code)) return "구름";
  if ([45, 48].includes(code)) return "안개";
  if ([51, 53, 55, 56, 57].includes(code)) return "이슬비";
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return "비";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "눈";
  if ([95, 96, 99].includes(code)) return "뇌우";
  return "예보 확인";
}

export function pickClosestForecastIndex(times: string[], target: Date) {
  if (!times.length) return -1;

  let closestIndex = 0;
  let closestDiff = Number.POSITIVE_INFINITY;

  times.forEach((time, index) => {
    const forecastTime = new Date(`${time}:00+09:00`);
    const diff = Math.abs(forecastTime.getTime() - target.getTime());
    if (diff < closestDiff) {
      closestDiff = diff;
      closestIndex = index;
    }
  });

  return closestIndex;
}

export async function getGameWeatherSummary(stadiumName: string, startsAt: Date): Promise<GameWeatherSummary | null> {
  const stadium = getStadiumLocation(stadiumName);
  if (!stadium) return null;

  const fallback: GameWeatherSummary = {
    stadium,
    forecastTime: startsAt.toISOString(),
    temperature: null,
    precipitationProbability: null,
    precipitation: null,
    windSpeed: null,
    weatherCode: null,
    condition: stadium.isDome ? "돔구장" : "예보 준비 중",
    isIndoor: Boolean(stadium.isDome)
  };

  if (stadium.isDome) return fallback;

  try {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(stadium.latitude));
    url.searchParams.set("longitude", String(stadium.longitude));
    url.searchParams.set("hourly", "temperature_2m,precipitation_probability,precipitation,wind_speed_10m,weather_code");
    url.searchParams.set("timezone", "Asia/Seoul");
    url.searchParams.set("forecast_days", "3");

    const response = await fetch(url, { next: { revalidate: 60 * 30 } });
    if (!response.ok) return fallback;

    const forecast = forecastSchema.parse(await response.json());
    const index = pickClosestForecastIndex(forecast.hourly.time, startsAt);
    if (index < 0) return fallback;

    const weatherCode = forecast.hourly.weather_code?.[index] ?? null;

    return {
      stadium,
      forecastTime: forecast.hourly.time[index],
      temperature: forecast.hourly.temperature_2m?.[index] ?? null,
      precipitationProbability: forecast.hourly.precipitation_probability?.[index] ?? null,
      precipitation: forecast.hourly.precipitation?.[index] ?? null,
      windSpeed: forecast.hourly.wind_speed_10m?.[index] ?? null,
      weatherCode,
      condition: getWeatherCondition(weatherCode),
      isIndoor: false
    };
  } catch {
    return fallback;
  }
}

export function formatWeatherChip(weather?: GameWeatherSummary | null) {
  if (!weather) return "날씨 준비 중";
  if (weather.isIndoor) return "돔구장";

  const temperature = weather.temperature == null ? "--" : `${Math.round(weather.temperature)}°`;
  const rain = weather.precipitationProbability == null ? "--" : `${Math.round(weather.precipitationProbability)}%`;
  return `${weather.condition} ${temperature} · 강수 ${rain}`;
}
