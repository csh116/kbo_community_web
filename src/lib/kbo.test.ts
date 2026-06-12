import { describe, expect, it } from "vitest";
import { getDayRange, ManualKboDataProvider, mapKboGameStatus, mapKboInningLabel, parseKboScoreboardHtml } from "@/lib/kbo";

describe("KBO data provider", () => {
  it("returns manual sample games for the seeded date", async () => {
    const provider = new ManualKboDataProvider();
    const games = await provider.getGamesByDate(new Date("2026-06-06T12:00:00+09:00"));

    expect(games).toHaveLength(2);
    expect(games[0].homeTeamSlug).toBe("lg");
  });

  it("builds a same-day range", () => {
    const { start, end } = getDayRange(new Date("2026-06-06T12:00:00+09:00"));

    expect(start.getHours()).toBe(0);
    expect(end.getDate()).toBe(start.getDate() + 1);
  });

  it("maps official status text to local game statuses", () => {
    expect(mapKboGameStatus("BEFORE", null, null)).toBe("SCHEDULED");
    expect(mapKboGameStatus("FINAL", 4, 1)).toBe("FINAL");
    expect(mapKboGameStatus("POSTPONED", null, null)).toBe("POSTPONED");
    expect(mapKboGameStatus("CANCELED", null, null)).toBe("CANCELED");
    expect(mapKboGameStatus("TOP 5", 2, 1)).toBe("LIVE");
  });

  it("maps official timer text to Korean inning labels", () => {
    expect(mapKboInningLabel("TOP 5")).toBe("5회초");
    expect(mapKboInningLabel("BOTTOM 7")).toBe("7회말");
    expect(mapKboInningLabel("BOT 7")).toBe("7회말");
    expect(mapKboInningLabel("FINAL")).toBe("종료");
    expect(mapKboInningLabel("BEFORE")).toBe("경기전");
  });

  it("parses official scoreboard cards", () => {
    const html = `
      <div class="scoreboard_time">
        <span class="team_name">LG</span>
        <span class="team_score"><span>3</span></span>
        <span class="timer"><span>FINAL</span></span>
        <span class="team_score"><span>2</span></span>
        <span class="team_name">NC</span>
      </div>
      <div class="scoreboard_local">
        <span class="local_time">CHANGWON 17:00</span>
      </div>
    `;

    expect(parseKboScoreboardHtml(html, new Date("2026-06-07T12:00:00+09:00"))).toEqual([
      expect.objectContaining({
        externalId: "kbo-2026-06-07-lg-nc",
        awayTeamSlug: "lg",
        homeTeamSlug: "nc",
        awayScore: 3,
        homeScore: 2,
        stadium: "CHANGWON",
        status: "FINAL",
        inningLabel: "종료"
      })
    ]);
  });

  it("parses live official inning labels", () => {
    const html = `
      <div class="scoreboard_time">
        <span class="team_name">DOOSAN</span>
        <span class="team_score"><span>2</span></span>
        <span class="timer"><span>TOP 5</span></span>
        <span class="team_score"><span>1</span></span>
        <span class="team_name">LG</span>
      </div>
      <div class="scoreboard_local">
        <span class="local_time">JAMSIL 18:30</span>
      </div>
    `;

    expect(parseKboScoreboardHtml(html, new Date("2026-06-07T12:00:00+09:00"))[0]).toEqual(
      expect.objectContaining({
        status: "LIVE",
        inningLabel: "5회초"
      })
    );
  });
});
