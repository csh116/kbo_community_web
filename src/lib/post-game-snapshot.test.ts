import { describe, expect, it } from "vitest";
import { createPostGameSnapshot, selectGameForTeamSnapshot, type SnapshotCandidateGame } from "@/lib/post-game-snapshot";

const now = new Date("2026-06-08T21:14:00+09:00");

function game(input: Partial<SnapshotCandidateGame> & Pick<SnapshotCandidateGame, "id" | "status" | "startsAt">): SnapshotCandidateGame {
  return {
    homeTeamId: "lg",
    awayTeamId: "doosan",
    homeScore: null,
    awayScore: null,
    inningLabel: null,
    ...input
  };
}

describe("post game snapshot helpers", () => {
  it("selects a live game for the board team before scheduled or final games", () => {
    const games = [
      game({ id: "scheduled", status: "SCHEDULED", startsAt: new Date("2026-06-08T22:00:00+09:00") }),
      game({ id: "final", status: "FINAL", startsAt: new Date("2026-06-08T18:00:00+09:00") }),
      game({ id: "live", status: "LIVE", startsAt: new Date("2026-06-08T19:00:00+09:00") })
    ];

    expect(selectGameForTeamSnapshot(games, "lg", now)?.id).toBe("live");
  });

  it("selects the nearest upcoming scheduled game when no game is live", () => {
    const games = [
      game({ id: "late", status: "SCHEDULED", startsAt: new Date("2026-06-08T23:00:00+09:00") }),
      game({ id: "soon", status: "SCHEDULED", startsAt: new Date("2026-06-08T21:30:00+09:00") })
    ];

    expect(selectGameForTeamSnapshot(games, "lg", now)?.id).toBe("soon");
  });

  it("selects the most recent final game when no live or upcoming scheduled game exists", () => {
    const games = [
      game({ id: "early", status: "FINAL", startsAt: new Date("2026-06-08T14:00:00+09:00") }),
      game({ id: "recent", status: "FINAL", startsAt: new Date("2026-06-08T18:00:00+09:00") })
    ];

    expect(selectGameForTeamSnapshot(games, "lg", now)?.id).toBe("recent");
  });

  it("returns null for a free board or team without a matching game", () => {
    const games = [
      game({ id: "other-team", status: "LIVE", startsAt: new Date("2026-06-08T19:00:00+09:00") })
    ];

    expect(selectGameForTeamSnapshot(games, "kia", now)).toBeNull();
  });

  it("creates a stable post snapshot from the selected game", () => {
    expect(createPostGameSnapshot(
      game({
        id: "live",
        status: "LIVE",
        startsAt: new Date("2026-06-08T19:00:00+09:00"),
        inningLabel: "7회말",
        awayScore: 2,
        homeScore: 3
      }),
      now
    )).toEqual({
      gameId: "live",
      gameSnapshotTakenAt: now,
      gameSnapshotStatus: "LIVE",
      gameSnapshotInningLabel: "7회말",
      gameSnapshotAwayScore: 2,
      gameSnapshotHomeScore: 3
    });
  });
});
