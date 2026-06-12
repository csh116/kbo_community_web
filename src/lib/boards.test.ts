import { describe, expect, it } from "vitest";
import { sortCommunityBoards, type SortableCommunityBoard } from "@/lib/boards";

const boards: SortableCommunityBoard[] = [
  { slug: "team-kia", name: "KIA", team: { slug: "kia", name: "KIA", _count: { users: 50 } } },
  { slug: "free", name: "Free", team: null },
  { slug: "team-lg", name: "LG", team: { slug: "lg", name: "LG", _count: { users: 10 } } },
  { slug: "team-doosan", name: "Doosan", team: { slug: "doosan", name: "Doosan", _count: { users: 30 } } }
];

describe("sortCommunityBoards", () => {
  it("puts the favorite team board first, then free, then team boards by subscribers", () => {
    expect(sortCommunityBoards(boards, "lg").map((board) => board.slug)).toEqual([
      "team-lg",
      "free",
      "team-kia",
      "team-doosan"
    ]);
  });

  it("puts free first for users without a favorite team", () => {
    expect(sortCommunityBoards(boards).map((board) => board.slug)).toEqual([
      "free",
      "team-kia",
      "team-doosan",
      "team-lg"
    ]);
  });

  it("uses Korean name order when subscriber counts tie", () => {
    const tiedBoards: SortableCommunityBoard[] = [
      { slug: "free", name: "Free", team: null },
      { slug: "team-b", name: "B", team: { slug: "b", name: "나", _count: { users: 10 } } },
      { slug: "team-a", name: "A", team: { slug: "a", name: "가", _count: { users: 10 } } }
    ];

    expect(sortCommunityBoards(tiedBoards).map((board) => board.slug)).toEqual(["free", "team-a", "team-b"]);
  });
});
