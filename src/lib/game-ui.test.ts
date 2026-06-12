import { describe, expect, it } from "vitest";
import {
  formatPostGameSnapshotMeta,
  getKoreanGameStatus,
  getKoreanStadiumName,
  getShortKoreanStadiumName,
  hasGameScore
} from "@/lib/game-ui";

describe("game UI helpers", () => {
  it("maps English stadium names to Korean stadium labels", () => {
    expect(getKoreanStadiumName("CHANGWON")).toBe("창원NC파크");
    expect(getKoreanStadiumName("JAMSIL 18:30")).toBe("잠실야구장");
    expect(getKoreanStadiumName("광주-KIA 챔피언스 필드")).toBe("광주-KIA 챔피언스 필드");
  });

  it("maps stadium names to short Korean home labels", () => {
    expect(getShortKoreanStadiumName("JAMSIL 18:30")).toBe("잠실");
    expect(getShortKoreanStadiumName("SAJIK")).toBe("사직");
    expect(getShortKoreanStadiumName("SUWON KT위즈파크")).toBe("수원");
    expect(getShortKoreanStadiumName("DAEJEON")).toBe("대전");
    expect(getShortKoreanStadiumName("Unknown Park")).toBe("Unknown Park");
  });

  it("hides scheduled status and translates game states", () => {
    expect(getKoreanGameStatus("SCHEDULED")).toBe("");
    expect(getKoreanGameStatus("LIVE")).toBe("진행중");
    expect(getKoreanGameStatus("FINAL")).toBe("종료");
    expect(getKoreanGameStatus("POSTPONED")).toBe("연기");
    expect(getKoreanGameStatus("CANCELED")).toBe("취소");
  });

  it("requires both teams to have scores before showing a scoreline", () => {
    expect(hasGameScore(3, 2)).toBe(true);
    expect(hasGameScore(0, 0)).toBe(true);
    expect(hasGameScore(1, null)).toBe(false);
  });

  it("formats post game snapshots with home team first", () => {
    expect(formatPostGameSnapshotMeta({
      gameSnapshotTakenAt: new Date("2026-06-08T21:14:00+09:00"),
      gameSnapshotStatus: "LIVE",
      gameSnapshotInningLabel: "7회말",
      gameSnapshotAwayScore: 2,
      gameSnapshotHomeScore: 3,
      game: {
        awayTeam: { shortName: "두산" },
        homeTeam: { shortName: "LG" }
      }
    })).toBe("21:14 작성 · 7회말 · LG 3-2 두산");
  });
});
