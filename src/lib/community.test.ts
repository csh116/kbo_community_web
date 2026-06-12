import { describe, expect, it } from "vitest";
import { containsBannedWord, getDisplayName, getPopularScore, getReportDrivenStatus } from "@/lib/community";

describe("community policy helpers", () => {
  it("uses anonymous display names unless admin", () => {
    expect(getDisplayName({ isAnonymous: true, nickname: "야구팬", role: "USER" })).toBe("익명");
    expect(getDisplayName({ isAnonymous: true, nickname: "운영자", role: "ADMIN" })).toBe("운영자");
  });

  it("ranks high engagement posts above low engagement posts", () => {
    const now = new Date("2026-06-06T12:00:00+09:00");
    const createdAt = new Date("2026-06-06T10:00:00+09:00");

    const low = getPopularScore({ createdAt, upVotes: 1, downVotes: 0, commentCount: 0, viewCount: 10 }, now);
    const high = getPopularScore({ createdAt, upVotes: 8, downVotes: 1, commentCount: 12, viewCount: 200 }, now);

    expect(high).toBeGreaterThan(low);
  });

  it("hides active content when open reports reach threshold", () => {
    expect(getReportDrivenStatus(4, "ACTIVE")).toBe("ACTIVE");
    expect(getReportDrivenStatus(5, "ACTIVE")).toBe("HIDDEN");
    expect(getReportDrivenStatus(10, "DELETED")).toBe("DELETED");
  });

  it("detects compacted banned words", () => {
    expect(containsBannedWord("욕 설 샘 플", ["욕설샘플"])).toBe(true);
    expect(containsBannedWord("평범한 댓글", ["욕설샘플"])).toBe(false);
  });
});
