import { prisma } from "@/lib/db";

export type KboGameStatus = "SCHEDULED" | "LIVE" | "FINAL" | "POSTPONED" | "CANCELED";

export type KboGameInput = {
  externalId: string;
  startsAt: Date;
  stadium: string;
  homeTeamSlug: string;
  awayTeamSlug: string;
  homeScore?: number | null;
  awayScore?: number | null;
  status?: KboGameStatus;
  inningLabel?: string | null;
};

export interface KboDataProvider {
  source: string;
  getGamesByDate(date: Date): Promise<KboGameInput[]>;
}

const KBO_TEAM_SLUGS: Record<string, string> = {
  DOOSAN: "doosan",
  HANWHA: "hanwha",
  KIA: "kia",
  KIWOOM: "kiwoom",
  KT: "kt",
  LG: "lg",
  LOTTE: "lotte",
  NC: "nc",
  SAMSUNG: "samsung",
  SSG: "ssg"
};

function formatKboDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeText(value: string) {
  return decodeHtml(value).replace(/\s+/g, " ").trim();
}

function decodeHtml(value: string) {
  return value
    .replace(/&nbsp;/g, " ")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, "\"")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function stripTags(value: string) {
  return normalizeText(value.replace(/<[^>]*>/g, " "));
}

function parseScore(value: string) {
  const trimmed = stripTags(value);
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

export function mapKboGameStatus(rawStatus: string, awayScore?: number | null, homeScore?: number | null): KboGameStatus {
  const normalized = normalizeText(rawStatus);
  const status = normalized.toUpperCase();

  if (!status || status === "BEFORE" || status === "SCHEDULED" || normalized === "경기전") return "SCHEDULED";
  if (status.includes("FINAL") || normalized.includes("종료")) return "FINAL";
  if (status.includes("POSTPON") || normalized.includes("연기")) return "POSTPONED";
  if (status.includes("CANCEL") || normalized.includes("취소")) return "CANCELED";
  if (awayScore != null || homeScore != null) return "LIVE";

  return "SCHEDULED";
}

export function mapKboInningLabel(rawStatus: string) {
  const normalized = normalizeText(rawStatus);
  const status = normalized.toUpperCase();
  const topMatch = status.match(/\bTOP\s*(\d{1,2})\b/);
  const bottomMatch = status.match(/\b(?:BOTTOM|BOT)\s*(\d{1,2})\b/);

  if (topMatch) return `${Number(topMatch[1])}회초`;
  if (bottomMatch) return `${Number(bottomMatch[1])}회말`;
  if (!status || status === "BEFORE" || status === "SCHEDULED" || normalized === "경기전") return "경기전";
  if (status.includes("FINAL") || normalized.includes("종료")) return "종료";
  if (status.includes("POSTPON") || normalized.includes("연기")) return "연기";
  if (status.includes("CANCEL") || normalized.includes("취소")) return "취소";

  return normalized || null;
}

export function parseKboScoreboardHtml(html: string, date: Date): KboGameInput[] {
  const games: KboGameInput[] = [];
  const dateText = formatKboDate(date);
  const gamePattern =
    /<div class="scoreboard_time">([\s\S]*?)<\/div>\s*<div class="scoreboard_local">([\s\S]*?)<\/div>/g;

  for (const match of html.matchAll(gamePattern)) {
    const scoreboardHtml = match[1];
    const localHtml = match[2];
    const teams = [...scoreboardHtml.matchAll(/<span class="team_name">([\s\S]*?)<\/span>/g)].map((team) =>
      stripTags(team[1]).toUpperCase()
    );
    if (teams.length < 2) continue;

    const awayTeamSlug = KBO_TEAM_SLUGS[teams[0]];
    const homeTeamSlug = KBO_TEAM_SLUGS[teams[1]];
    if (!awayTeamSlug || !homeTeamSlug) continue;

    const scores = [...scoreboardHtml.matchAll(/<span class="team_score">([\s\S]*?)<\/span>/g)].map((score) =>
      parseScore(score[1])
    );
    const rawStatus = stripTags(scoreboardHtml.match(/<span class="timer">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const localTime = stripTags(localHtml.match(/<span class="local_time">([\s\S]*?)<\/span>/)?.[1] ?? "");
    const timeMatch = localTime.match(/(.+?)\s+(\d{1,2}:\d{2})$/);
    const stadium = normalizeText(timeMatch?.[1] ?? localTime);
    const startTime = timeMatch?.[2] ?? "00:00";

    games.push({
      externalId: `kbo-${dateText}-${awayTeamSlug}-${homeTeamSlug}`,
      startsAt: new Date(`${dateText}T${startTime}:00+09:00`),
      stadium,
      awayTeamSlug,
      homeTeamSlug,
      awayScore: scores[0],
      homeScore: scores[1],
      status: mapKboGameStatus(rawStatus, scores[0], scores[1]),
      inningLabel: mapKboInningLabel(rawStatus)
    });
  }

  return games;
}

export class OfficialKboDataProvider implements KboDataProvider {
  source = "kbo-official";

  async getGamesByDate(date: Date) {
    const searchDate = formatKboDate(date);
    const response = await fetch(`https://eng.koreabaseball.com/Schedule/Scoreboard.aspx?searchDate=${searchDate}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 KBO Community schedule sync"
      },
      next: { revalidate: 60 }
    });

    if (!response.ok) {
      throw new Error(`KBO scoreboard request failed: ${response.status}`);
    }

    return parseKboScoreboardHtml(await response.text(), date);
  }
}

export class ManualKboDataProvider implements KboDataProvider {
  source = "manual";

  async getGamesByDate(date: Date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    if (month !== 6 || day !== 6) return [];

    return [
      {
        externalId: "manual-2026-06-06-lg-doosan",
        startsAt: new Date("2026-06-06T18:30:00+09:00"),
        stadium: "잠실야구장",
        homeTeamSlug: "lg",
        awayTeamSlug: "doosan"
      },
      {
        externalId: "manual-2026-06-06-kia-samsung",
        startsAt: new Date("2026-06-06T17:00:00+09:00"),
        stadium: "광주-KIA 챔피언스 필드",
        homeTeamSlug: "kia",
        awayTeamSlug: "samsung"
      }
    ];
  }
}

export function createKboDataProvider(): KboDataProvider {
  return new OfficialKboDataProvider();
}

export async function syncGamesForDate(date: Date, provider = createKboDataProvider()) {
  const games = await provider.getGamesByDate(date);
  const teams = await prisma.team.findMany();
  const teamsBySlug = new Map(teams.map((team) => [team.slug, team]));

  for (const game of games) {
    const homeTeam = teamsBySlug.get(game.homeTeamSlug);
    const awayTeam = teamsBySlug.get(game.awayTeamSlug);
    if (!homeTeam || !awayTeam) continue;

    await prisma.game.upsert({
      where: { externalId: game.externalId },
      update: {
        startsAt: game.startsAt,
        stadium: game.stadium,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        homeScore: game.homeScore,
        awayScore: game.awayScore,
        status: game.status ?? "SCHEDULED",
        inningLabel: game.inningLabel,
        source: provider.source
      },
      create: {
        externalId: game.externalId,
        startsAt: game.startsAt,
        stadium: game.stadium,
        homeTeamId: homeTeam.id,
        awayTeamId: awayTeam.id,
        homeScore: game.homeScore,
        awayScore: game.awayScore,
        status: game.status ?? "SCHEDULED",
        inningLabel: game.inningLabel,
        source: provider.source
      }
    });
  }

  return games.length;
}

export function getDayRange(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export async function getGamesWithCacheFallback(date: Date) {
  const { start, end } = getDayRange(date);

  try {
    await syncGamesForDate(date);
  } catch {
    // The UI falls back to the last cached DB state when upstream data fails.
  }

  return prisma.game.findMany({
    where: {
      startsAt: {
        gte: start,
        lt: end
      }
    },
    include: {
      homeTeam: true,
      awayTeam: true,
      _count: { select: { posts: true } }
    },
    orderBy: { startsAt: "asc" }
  });
}
