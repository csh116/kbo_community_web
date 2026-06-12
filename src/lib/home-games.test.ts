import { describe, expect, it } from "vitest";
import { sortHomeGames } from "@/lib/home-games";

const games = [
  {
    id: "kia-samsung",
    startsAt: new Date("2026-06-07T17:00:00+09:00"),
    awayTeam: { slug: "kia" },
    homeTeam: { slug: "samsung" }
  },
  {
    id: "lg-nc",
    startsAt: new Date("2026-06-07T18:30:00+09:00"),
    awayTeam: { slug: "lg" },
    homeTeam: { slug: "nc" }
  },
  {
    id: "doosan-kiwoom",
    startsAt: new Date("2026-06-07T14:00:00+09:00"),
    awayTeam: { slug: "doosan" },
    homeTeam: { slug: "kiwoom" }
  }
];

describe("sortHomeGames", () => {
  it("puts the favorite team game first", () => {
    expect(sortHomeGames(games, "lg").map((game) => game.id)).toEqual([
      "lg-nc",
      "doosan-kiwoom",
      "kia-samsung"
    ]);
  });

  it("keeps time order when the favorite team has no game", () => {
    expect(sortHomeGames(games, "lotte").map((game) => game.id)).toEqual([
      "doosan-kiwoom",
      "kia-samsung",
      "lg-nc"
    ]);
  });

  it("keeps time order without a favorite team", () => {
    expect(sortHomeGames(games).map((game) => game.id)).toEqual([
      "doosan-kiwoom",
      "kia-samsung",
      "lg-nc"
    ]);
  });
});
