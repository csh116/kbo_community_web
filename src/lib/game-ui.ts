export type GameStatus = "SCHEDULED" | "LIVE" | "FINAL" | "POSTPONED" | "CANCELED" | string;

const STADIUM_NAME_MAP: Array<[RegExp, string, string]> = [
  [/(JAMSIL|잠실)/i, "잠실야구장", "잠실"],
  [/(GOCHEOK|고척)/i, "고척스카이돔", "고척"],
  [/(INCHEON|MUNHAK|문학|인천)/i, "인천 SSG 랜더스필드", "문학"],
  [/(SUWON|수원)/i, "수원 KT위즈파크", "수원"],
  [/(DAEJEON|대전|HANWHA LIFE)/i, "대전 한화생명 볼파크", "대전"],
  [/(GWANGJU|광주|KIA CHAMPIONS)/i, "광주-KIA 챔피언스 필드", "광주"],
  [/(DAEGU|대구|LIONS PARK)/i, "대구 삼성 라이온즈 파크", "대구"],
  [/(CHANGWON|창원|NC PARK)/i, "창원NC파크", "창원"],
  [/(SAJIK|BUSAN|사직|부산)/i, "사직야구장", "사직"]
];

export function getKoreanStadiumName(stadium: string) {
  const normalized = stadium.trim();
  const mapped = STADIUM_NAME_MAP.find(([pattern]) => pattern.test(normalized));
  return mapped?.[1] ?? normalized;
}

export function getShortKoreanStadiumName(stadium: string) {
  const normalized = stadium.trim();
  const mapped = STADIUM_NAME_MAP.find(([pattern]) => pattern.test(normalized));
  return mapped?.[2] ?? normalized;
}

export function getKoreanGameStatus(status: GameStatus) {
  switch (status) {
    case "LIVE":
      return "진행중";
    case "FINAL":
      return "종료";
    case "POSTPONED":
      return "연기";
    case "CANCELED":
      return "취소";
    default:
      return "";
  }
}

export function hasGameScore(awayScore?: number | null, homeScore?: number | null) {
  return awayScore != null && homeScore != null;
}

export type PostGameSnapshotMeta = {
  gameSnapshotTakenAt?: Date | null;
  gameSnapshotStatus?: string | null;
  gameSnapshotInningLabel?: string | null;
  gameSnapshotAwayScore?: number | null;
  gameSnapshotHomeScore?: number | null;
  game?: {
    awayTeam: { shortName: string };
    homeTeam: { shortName: string };
  } | null;
};

export function formatKstHourMinute(date: Date) {
  const kstDate = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const hours = String(kstDate.getUTCHours()).padStart(2, "0");
  const minutes = String(kstDate.getUTCMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function formatPostGameSnapshotMeta(post: PostGameSnapshotMeta) {
  if (!post.gameSnapshotTakenAt || !post.game) return null;

  const time = formatKstHourMinute(post.gameSnapshotTakenAt);
  const statusLabel =
    post.gameSnapshotInningLabel ||
    (post.gameSnapshotStatus ? getKoreanGameStatus(post.gameSnapshotStatus) : "") ||
    post.gameSnapshotStatus ||
    "";
  const matchup = hasGameScore(post.gameSnapshotAwayScore, post.gameSnapshotHomeScore)
    ? `${post.game.homeTeam.shortName} ${post.gameSnapshotHomeScore}-${post.gameSnapshotAwayScore} ${post.game.awayTeam.shortName}`
    : `${post.game.homeTeam.shortName} vs ${post.game.awayTeam.shortName}`;

  return [time ? `${time} 작성` : null, statusLabel, matchup].filter(Boolean).join(" · ");
}
