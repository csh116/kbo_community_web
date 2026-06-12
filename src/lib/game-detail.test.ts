import { describe, expect, it } from "vitest";
import { buildGamePrediction, type HeadToHead, type TeamComparison } from "@/lib/game-detail";

describe("game detail helpers", () => {
  it("holds prediction when there is not enough provider data", () => {
    const comparison: TeamComparison = {
      status: "FAILED",
      home: {
        rank: null,
        games: 2,
        wins: 1,
        losses: 1,
        draws: 0,
        winRate: null,
        recentFive: null,
        battingAverage: null,
        homeRuns: null,
        era: null,
        whip: null,
        runsFor: null,
        runsAgainst: null,
        source: "local"
      },
      away: {
        rank: null,
        games: 2,
        wins: 1,
        losses: 1,
        draws: 0,
        winRate: null,
        recentFive: null,
        battingAverage: null,
        homeRuns: null,
        era: null,
        whip: null,
        runsFor: null,
        runsAgainst: null,
        source: "local"
      }
    };
    const headToHead: HeadToHead = { status: "PENDING", games: 0, wins: 0, losses: 0, draws: 0, source: null };

    expect(buildGamePrediction(comparison, headToHead)).toEqual(expect.objectContaining({
      status: "INSUFFICIENT_DATA",
      homeWinProbability: null,
      summary: "예측에 필요한 시즌 데이터가 부족해 예측을 보류합니다."
    }));
  });

  it("builds a bounded app-owned prediction from season schedule data", () => {
    const comparison: TeamComparison = {
      status: "READY",
      home: {
        rank: null,
        games: 60,
        wins: 37,
        losses: 23,
        draws: 0,
        winRate: 0.617,
        recentFive: null,
        battingAverage: null,
        homeRuns: null,
        era: null,
        whip: null,
        runsFor: 297,
        runsAgainst: 274,
        source: "daum-schedule"
      },
      away: {
        rank: null,
        games: 60,
        wins: 26,
        losses: 33,
        draws: 1,
        winRate: 0.441,
        recentFive: null,
        battingAverage: null,
        homeRuns: null,
        era: null,
        whip: null,
        runsFor: 309,
        runsAgainst: 342,
        source: "daum-schedule"
      }
    };
    const headToHead: HeadToHead = { status: "READY", games: 8, wins: 6, losses: 2, draws: 0, source: "daum-schedule" };
    const prediction = buildGamePrediction(comparison, headToHead);

    expect(prediction.status).toBe("READY");
    expect(prediction.homeWinProbability).toBeGreaterThan(50);
    expect(prediction.homeWinProbability).toBeLessThanOrEqual(62);
    expect(prediction.awayWinProbability).toBe(100 - prediction.homeWinProbability!);
  });
});
