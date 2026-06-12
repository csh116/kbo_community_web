import { describe, expect, it } from "vitest";
import { formatWeatherChip, getStadiumLocation, getWeatherCondition, pickClosestForecastIndex } from "@/lib/weather";

describe("weather helpers", () => {
  it("maps stadium names to forecast coordinates", () => {
    expect(getStadiumLocation("JAMSIL 18:30")?.key).toBe("jamsil");
    expect(getStadiumLocation("고척스카이돔")?.isDome).toBe(true);
    expect(getStadiumLocation("Unknown Park")).toBeNull();
  });

  it("picks the closest hourly forecast to game time", () => {
    expect(pickClosestForecastIndex([
      "2026-06-10T17:00",
      "2026-06-10T18:00",
      "2026-06-10T19:00"
    ], new Date("2026-06-10T18:30:00+09:00"))).toBe(1);
  });

  it("formats weather fallback and known conditions", () => {
    expect(getWeatherCondition(61)).toBe("비");
    expect(formatWeatherChip(null)).toBe("날씨 준비 중");
    expect(formatWeatherChip({
      stadium: {
        key: "gocheok",
        displayName: "고척스카이돔",
        shortName: "고척",
        latitude: 37,
        longitude: 126,
        isDome: true
      },
      forecastTime: "2026-06-10T18:00",
      temperature: null,
      precipitationProbability: null,
      precipitation: null,
      windSpeed: null,
      weatherCode: null,
      condition: "돔구장",
      isIndoor: true
    })).toBe("돔구장");
  });
});
