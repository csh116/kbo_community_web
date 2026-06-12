type ContentStatus = string;
type UserRole = string;

export type PopularPostSignals = {
  createdAt: Date;
  upVotes: number;
  downVotes: number;
  commentCount: number;
  viewCount: number;
};

export function getDisplayName(input: {
  isAnonymous: boolean;
  nickname?: string | null;
  role?: UserRole;
}) {
  if (input.role === "ADMIN") return "운영자";
  if (input.isAnonymous) return "익명";
  return input.nickname ?? "탈퇴한 사용자";
}

export function getPopularScore(post: PopularPostSignals, now = new Date()) {
  const ageHours = Math.max(1, (now.getTime() - post.createdAt.getTime()) / 36e5);
  const engagement =
    post.upVotes * 4 - post.downVotes * 3 + post.commentCount * 2 + Math.log10(post.viewCount + 1);

  return Number((engagement / Math.pow(ageHours, 1.15)).toFixed(4));
}

export function getReportDrivenStatus(reportCount: number, currentStatus: ContentStatus) {
  if (currentStatus !== "ACTIVE") return currentStatus;
  return reportCount >= 5 ? "HIDDEN" : "ACTIVE";
}

export function containsBannedWord(text: string, bannedWords: string[]) {
  const normalized = text.replace(/\s+/g, "").toLowerCase();
  return bannedWords.some((word) => normalized.includes(word.replace(/\s+/g, "").toLowerCase()));
}
