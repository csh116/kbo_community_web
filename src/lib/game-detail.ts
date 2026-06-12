import { z } from "zod";
import { prisma } from "@/lib/db";
import { getGameWeatherSummary, type GameWeatherSummary } from "@/lib/weather";

const TEAM_ALIASES: Record<string, string[]> = {
  doosan: ["두산", "Doosan", "OB"],
  hanwha: ["한화", "Hanwha", "HH"],
  kia: ["KIA", "Kia", "HT"],
  kiwoom: ["키움", "Kiwoom", "WO"],
  kt: ["KT", "kt", "KT"],
  lg: ["LG", "LG", "LG"],
  lotte: ["롯데", "Lotte", "LT"],
  nc: ["NC", "NC", "NC"],
  samsung: ["삼성", "Samsung", "SS"],
  ssg: ["SSG", "SSG", "SK"]
};

const pitcherItemSchema = z.object({
  name: z.string(),
  throws: z.string().nullable().optional(),
  seasonRecord: z.string().nullable(),
  era: z.number().nullable(),
  vsOpponentRecord: z.string().nullable(),
  source: z.string()
});

const pitcherSchema = z.object({
  status: z.enum(["READY", "PENDING", "FAILED"]),
  message: z.string().nullable().optional(),
  home: pitcherItemSchema.nullable(),
  away: pitcherItemSchema.nullable()
});

const lineupSchema = z.object({
  status: z.enum(["CONFIRMED", "EXPECTED", "UNAVAILABLE"]),
  home: z.array(z.string()),
  away: z.array(z.string())
});

const headToHeadSchema = z.object({
  status: z.enum(["READY", "PENDING", "FAILED"]),
  games: z.number(),
  wins: z.number(),
  losses: z.number(),
  draws: z.number(),
  source: z.string().nullable(),
  sourceUpdatedAt: z.string().nullable().optional()
});

const teamStatsSchema = z.object({
  rank: z.number().nullable(),
  games: z.number(),
  wins: z.number(),
  losses: z.number(),
  draws: z.number(),
  winRate: z.number().nullable(),
  recentFive: z.string().nullable(),
  battingAverage: z.number().nullable(),
  homeRuns: z.number().nullable(),
  era: z.number().nullable(),
  whip: z.number().nullable(),
  runsFor: z.number().nullable(),
  runsAgainst: z.number().nullable(),
  source: z.string().nullable()
});

const teamComparisonSchema = z.object({
  status: z.enum(["READY", "PARTIAL", "FAILED"]),
  home: teamStatsSchema,
  away: teamStatsSchema
});

const predictionSchema = z.object({
  status: z.enum(["READY", "INSUFFICIENT_DATA"]),
  homeWinProbability: z.number().nullable(),
  awayWinProbability: z.number().nullable(),
  summary: z.string()
});

const daumScheduleResponseSchema = z.object({
  schedule: z.record(z.array(z.any()))
});

export type ProbablePitchers = z.infer<typeof pitcherSchema>;
export type Lineups = z.infer<typeof lineupSchema>;
export type HeadToHead = z.infer<typeof headToHeadSchema>;
export type TeamComparison = z.infer<typeof teamComparisonSchema>;
export type TeamStats = z.infer<typeof teamStatsSchema>;
export type GamePrediction = z.infer<typeof predictionSchema>;

type GameWithTeams = {
  id: string;
  startsAt: Date;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: { slug: string; shortName: string };
  awayTeam: { slug: string; shortName: string };
};

type ScoreLikeGame = {
  homeTeamId?: string;
  awayTeamId?: string;
  homeTeamName?: string | null;
  awayTeamName?: string | null;
  homeScore?: number | null;
  awayScore?: number | null;
  homeResult?: string | null;
  awayResult?: string | null;
  status?: string | null;
  gameStatus?: string | null;
  startDate?: string | null;
  startTime?: string | null;
};

function parseJson<T>(value: string | null | undefined, schema: z.ZodType<T>, fallback: T): T {
  if (!value) return fallback;

  try {
    return schema.parse(JSON.parse(value));
  } catch {
    return fallback;
  }
}

function emptyTeamStats(source: string | null = null): TeamStats {
  return {
    rank: null,
    games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    winRate: null,
    recentFive: null,
    battingAverage: null,
    homeRuns: null,
    era: null,
    whip: null,
    runsFor: null,
    runsAgainst: null,
    source
  };
}

function defaultPitchers(status: ProbablePitchers["status"], message?: string): ProbablePitchers {
  return { status, message: message ?? null, home: null, away: null };
}

function defaultHeadToHead(status: HeadToHead["status"], source: string | null = null): HeadToHead {
  return {
    status,
    games: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    source
  };
}

function defaultTeamComparison(status: TeamComparison["status"], source: string | null = null): TeamComparison {
  return {
    status,
    home: emptyTeamStats(source),
    away: emptyTeamStats(source)
  };
}

function toNumber(value: unknown) {
  if (value == null || value === "") return null;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : null;
}

function toDateText(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("");
}

function matchesTeamSlug(value: unknown, slug: string) {
  const text = String(value ?? "").trim();
  return TEAM_ALIASES[slug]?.some((alias) => alias.toLowerCase() === text.toLowerCase()) ?? false;
}

function getScheduleScore(game: ScoreLikeGame) {
  const homeScore = toNumber(game.homeScore ?? game.homeResult);
  const awayScore = toNumber(game.awayScore ?? game.awayResult);
  if (homeScore == null || awayScore == null) return null;
  return { homeScore, awayScore };
}

function addGameToRecord(record: TeamStats, isHome: boolean, game: ScoreLikeGame) {
  const score = getScheduleScore(game);
  if (!score) return;

  const runsFor = isHome ? score.homeScore : score.awayScore;
  const runsAgainst = isHome ? score.awayScore : score.homeScore;
  record.games += 1;
  record.runsFor = (record.runsFor ?? 0) + runsFor;
  record.runsAgainst = (record.runsAgainst ?? 0) + runsAgainst;

  if (runsFor > runsAgainst) record.wins += 1;
  else if (runsFor < runsAgainst) record.losses += 1;
  else record.draws += 1;
  record.winRate = record.wins / Math.max(1, record.games);
}

function isFinishedGame(game: ScoreLikeGame) {
  const status = String(game.gameStatus ?? game.status ?? "").toUpperCase();
  return status === "END" || status === "FINAL" || getScheduleScore(game) != null;
}

function isSameDaumMatch(game: ScoreLikeGame, target: GameWithTeams) {
  return (
    matchesTeamSlug(game.homeTeamName, target.homeTeam.slug) &&
    matchesTeamSlug(game.awayTeamName, target.awayTeam.slug) &&
    game.startDate === toDateText(target.startsAt)
  );
}

function getTeamSide(game: ScoreLikeGame, slug: string) {
  if (matchesTeamSlug(game.homeTeamName, slug)) return "home";
  if (matchesTeamSlug(game.awayTeamName, slug)) return "away";
  return null;
}

function makePitcher(value: any): ProbablePitchers["home"] {
  if (!value) return null;

  const person = value.person ?? value.player ?? value;
  const name = person.nameKo ?? person.nameMain ?? person.name ?? value.nameKo ?? value.nameMain ?? value.name;
  if (!name) return null;

  const stat = value.stat ?? person.stat ?? {};
  const wins = toNumber(stat.win ?? stat.wins ?? stat.w);
  const losses = toNumber(stat.lose ?? stat.losses ?? stat.l);
  const games = toNumber(stat.game ?? stat.games);
  const era = toNumber(stat.era ?? stat.ERA);
  const record = wins != null || losses != null || games != null
    ? `${games ?? "-"}경기 ${wins ?? "-"}승 ${losses ?? "-"}패`
    : null;

  return {
    name: String(name),
    throws: person.pitchingHand ?? person.throwHand ?? null,
    seasonRecord: record,
    era,
    vsOpponentRecord: null,
    source: "daum-game"
  };
}

export function buildGamePrediction(comparison: TeamComparison, headToHead: HeadToHead): GamePrediction {
  const home = comparison.home;
  const away = comparison.away;
  const enoughTeamData =
    comparison.status !== "FAILED" &&
    home.games >= 3 &&
    away.games >= 3 &&
    home.winRate != null &&
    away.winRate != null &&
    home.runsFor != null &&
    away.runsFor != null &&
    home.runsAgainst != null &&
    away.runsAgainst != null;

  if (!enoughTeamData) {
    return {
      status: "INSUFFICIENT_DATA",
      homeWinProbability: null,
      awayWinProbability: null,
      summary: "예측에 필요한 시즌 데이터가 부족해 예측을 보류합니다."
    };
  }

  const homeWinRate = home.winRate ?? 0;
  const awayWinRate = away.winRate ?? 0;
  const homeRunDiff = ((home.runsFor ?? 0) - (home.runsAgainst ?? 0)) / Math.max(1, home.games);
  const awayRunDiff = ((away.runsFor ?? 0) - (away.runsAgainst ?? 0)) / Math.max(1, away.games);
  const winRateBoost = (homeWinRate - awayWinRate) * 0.42;
  const runDiffBoost = (homeRunDiff - awayRunDiff) * 0.06;
  const h2hBoost = headToHead.games ? ((headToHead.wins - headToHead.losses) / headToHead.games) * 0.08 : 0;
  const homeFieldBoost = 0.035;
  const score = winRateBoost + runDiffBoost + h2hBoost + homeFieldBoost;
  const homeWinProbability = Math.max(38, Math.min(62, Math.round(50 + score * 100)));

  return {
    status: "READY",
    homeWinProbability,
    awayWinProbability: 100 - homeWinProbability,
    summary: homeWinProbability >= 50
      ? "시즌 전적과 득실 흐름 기준으로 홈팀이 근소하게 우세합니다."
      : "시즌 전적과 득실 흐름 기준으로 원정팀이 근소하게 우세합니다."
  };
}

export async function fetchDaumSchedule(date?: Date) {
  const url = new URL("https://sports.daum.net/prx/hermes/api/game/schedule.json");
  url.searchParams.set("leagueCode", "kbo");
  if (date) url.searchParams.set("date", toDateText(date));

  const response = await fetch(url, {
    headers: {
      referer: "https://sports.daum.net/schedule/kbo",
      "user-agent": "Mozilla/5.0 KBO Community detail sync"
    },
    next: { revalidate: date ? 300 : 3600 }
  });

  if (!response.ok) throw new Error(`Daum schedule request failed: ${response.status}`);
  return daumScheduleResponseSchema.parse(await response.json());
}

async function fetchDaumGame(gameId: number | string) {
  const url = new URL("https://sports.daum.net/prx/hermes/api/game/get.json");
  url.searchParams.set("gameId", String(gameId));

  const response = await fetch(url, {
    headers: {
      referer: "https://sports.daum.net/schedule/kbo",
      "user-agent": "Mozilla/5.0 KBO Community detail sync"
    },
    next: { revalidate: 300 }
  });

  if (!response.ok) throw new Error(`Daum game request failed: ${response.status}`);
  return response.json();
}

function flattenSchedule(schedule: z.infer<typeof daumScheduleResponseSchema>) {
  return Object.values(schedule.schedule).flat() as any[];
}

function buildScheduleComparison(target: GameWithTeams, games: ScoreLikeGame[]) {
  const homeRecord = emptyTeamStats("daum-schedule");
  const awayRecord = emptyTeamStats("daum-schedule");
  const headToHead = defaultHeadToHead("PENDING", "daum-schedule");

  for (const item of games) {
    if (!isFinishedGame(item)) continue;
    const homeSide = getTeamSide(item, target.homeTeam.slug);
    const awaySide = getTeamSide(item, target.awayTeam.slug);

    if (homeSide) addGameToRecord(homeRecord, homeSide === "home", item);
    if (awaySide) addGameToRecord(awayRecord, awaySide === "home", item);

    if (homeSide && awaySide) {
      const score = getScheduleScore(item);
      if (!score) continue;
      const targetHomeRuns = homeSide === "home" ? score.homeScore : score.awayScore;
      const targetAwayRuns = awaySide === "home" ? score.homeScore : score.awayScore;
      headToHead.games += 1;
      if (targetHomeRuns > targetAwayRuns) headToHead.wins += 1;
      else if (targetHomeRuns < targetAwayRuns) headToHead.losses += 1;
      else headToHead.draws += 1;
    }
  }

  if (headToHead.games > 0) headToHead.status = "READY";

  return {
    headToHead,
    teamComparison: {
      status: homeRecord.games && awayRecord.games ? "READY" : "PARTIAL",
      home: homeRecord,
      away: awayRecord
    } satisfies TeamComparison
  };
}

async function buildLocalFallbackDetail(game: GameWithTeams) {
  const seasonStart = new Date(game.startsAt);
  seasonStart.setMonth(0, 1);
  seasonStart.setHours(0, 0, 0, 0);

  const finishedGames = await prisma.game.findMany({
    where: {
      status: "FINAL",
      startsAt: { gte: seasonStart, lt: game.startsAt },
      homeScore: { not: null },
      awayScore: { not: null },
      OR: [
        { homeTeamId: { in: [game.homeTeamId, game.awayTeamId] } },
        { awayTeamId: { in: [game.homeTeamId, game.awayTeamId] } }
      ]
    }
  });

  const mappedGames = finishedGames.map((finished) => ({
    homeTeamId: finished.homeTeamId,
    awayTeamId: finished.awayTeamId,
    homeScore: finished.homeScore,
    awayScore: finished.awayScore,
    status: "FINAL"
  }));
  const homeRecord = emptyTeamStats("local-final-games");
  const awayRecord = emptyTeamStats("local-final-games");
  const headToHead = defaultHeadToHead("PENDING", "local-final-games");

  for (const finished of mappedGames) {
    const homeSide = finished.homeTeamId === game.homeTeamId ? "home" : finished.awayTeamId === game.homeTeamId ? "away" : null;
    const awaySide = finished.homeTeamId === game.awayTeamId ? "home" : finished.awayTeamId === game.awayTeamId ? "away" : null;
    if (homeSide) addGameToRecord(homeRecord, homeSide === "home", finished);
    if (awaySide) addGameToRecord(awayRecord, awaySide === "home", finished);
    if (homeSide && awaySide) {
      const score = getScheduleScore(finished);
      if (!score) continue;
      const homeRuns = homeSide === "home" ? score.homeScore : score.awayScore;
      const awayRuns = awaySide === "home" ? score.homeScore : score.awayScore;
      headToHead.games += 1;
      if (homeRuns > awayRuns) headToHead.wins += 1;
      else if (homeRuns < awayRuns) headToHead.losses += 1;
      else headToHead.draws += 1;
    }
  }

  if (headToHead.games > 0) headToHead.status = "READY";

  return {
    probablePitchers: defaultPitchers("PENDING", "선발투수 발표 전입니다."),
    headToHead,
    teamComparison: { status: "PARTIAL", home: homeRecord, away: awayRecord } satisfies TeamComparison
  };
}

export async function buildDerivedGameDetail(gameId: string) {
  const game = await prisma.game.findUniqueOrThrow({
    where: { id: gameId },
    include: { homeTeam: true, awayTeam: true }
  });
  const fallback = await buildLocalFallbackDetail(game);
  const providerErrors: string[] = [];

  let broadcastChannels: string[] | null = null;
  let probablePitchers = fallback.probablePitchers;
  let headToHead = fallback.headToHead;
  let teamComparison: TeamComparison = fallback.teamComparison;
  let daumRaw: unknown = null;

  try {
    const [dateSchedule, seasonSchedule] = await Promise.all([
      fetchDaumSchedule(game.startsAt),
      fetchDaumSchedule()
    ]);
    const todayGames = flattenSchedule(dateSchedule);
    const seasonGames = flattenSchedule(seasonSchedule);
    const daumMatch = todayGames.find((item) => isSameDaumMatch(item, game));
    if (!daumMatch?.gameId) throw new Error("Daum schedule matchup not found");

    const daumGame = await fetchDaumGame(daumMatch.gameId);
    const broadcast = daumGame.op?.broadcast ?? daumMatch.op?.broadcast;
    broadcastChannels = broadcast ? String(broadcast).split(/[,/]/).map((item) => item.trim()).filter(Boolean) : null;

    const homePitcher = makePitcher(daumGame.homeStartPitcher);
    const awayPitcher = makePitcher(daumGame.awayStartPitcher);
    probablePitchers = {
      status: homePitcher || awayPitcher ? "READY" : "PENDING",
      message: homePitcher || awayPitcher ? null : "선발투수는 아직 발표되지 않았습니다.",
      home: homePitcher,
      away: awayPitcher
    };

    const scheduleDetail = buildScheduleComparison(game, seasonGames);
    headToHead = scheduleDetail.headToHead;
    teamComparison = scheduleDetail.teamComparison;
    daumRaw = { gameId: daumMatch.gameId, gameUrl: daumGame.gameUrl, source: "daum" };
  } catch (error) {
    providerErrors.push(error instanceof Error ? error.message : "Daum provider failed");
  }

  const prediction = buildGamePrediction(teamComparison, headToHead);

  return {
    broadcastChannels,
    probablePitchers,
    lineups: { status: "UNAVAILABLE", home: [], away: [] } satisfies Lineups,
    headToHead,
    teamComparison,
    prediction,
    rawJson: {
      generatedFrom: "daum-with-local-fallback",
      gameId,
      homeTeam: game.homeTeam.slug,
      awayTeam: game.awayTeam.slug,
      daum: daumRaw,
      providerErrors
    }
  };
}

export async function refreshGameDetailCache(gameId: string) {
  const derived = await buildDerivedGameDetail(gameId);
  const source = derived.rawJson.providerErrors.length ? "daum-partial" : "daum";

  return prisma.gameDetailCache.upsert({
    where: { gameId },
    update: {
      source,
      broadcastChannels: derived.broadcastChannels ? JSON.stringify(derived.broadcastChannels) : null,
      probablePitchers: JSON.stringify(derived.probablePitchers),
      lineups: JSON.stringify(derived.lineups),
      headToHead: JSON.stringify(derived.headToHead),
      teamComparison: JSON.stringify(derived.teamComparison),
      prediction: JSON.stringify(derived.prediction),
      rawJson: JSON.stringify(derived.rawJson),
      fetchedAt: new Date()
    },
    create: {
      gameId,
      source,
      broadcastChannels: derived.broadcastChannels ? JSON.stringify(derived.broadcastChannels) : null,
      probablePitchers: JSON.stringify(derived.probablePitchers),
      lineups: JSON.stringify(derived.lineups),
      headToHead: JSON.stringify(derived.headToHead),
      teamComparison: JSON.stringify(derived.teamComparison),
      prediction: JSON.stringify(derived.prediction),
      rawJson: JSON.stringify(derived.rawJson)
    }
  });
}

export async function getGameDetail(gameId: string) {
  const game = await prisma.game.findUnique({
    where: { id: gameId },
    include: {
      homeTeam: true,
      awayTeam: true,
      detailCache: true,
      posts: {
        where: { status: "ACTIVE" },
        include: {
          board: true,
          team: true,
          _count: { select: { comments: true, reactions: true } }
        },
        orderBy: { createdAt: "desc" },
        take: 6
      }
    }
  });

  if (!game) return null;

  const cacheAge = game.detailCache ? Date.now() - game.detailCache.fetchedAt.getTime() : Number.POSITIVE_INFINITY;
  const staleSource = game.detailCache?.source && !game.detailCache.source.startsWith("daum");
  const cache = cacheAge > 30 * 60 * 1000 || staleSource ? await refreshGameDetailCache(gameId) : game.detailCache;
  const weather: GameWeatherSummary | null = await getGameWeatherSummary(game.stadium, game.startsAt);

  return {
    game,
    weather,
    broadcastChannels: parseJson<string[]>(cache?.broadcastChannels, z.array(z.string()), []),
    probablePitchers: parseJson<ProbablePitchers>(cache?.probablePitchers, pitcherSchema, defaultPitchers("PENDING", "선발투수 발표 전입니다.")),
    lineups: parseJson<Lineups>(cache?.lineups, lineupSchema, { status: "UNAVAILABLE", home: [], away: [] }),
    headToHead: parseJson<HeadToHead>(cache?.headToHead, headToHeadSchema, defaultHeadToHead("PENDING")),
    teamComparison: parseJson<TeamComparison>(cache?.teamComparison, teamComparisonSchema, defaultTeamComparison("FAILED")),
    prediction: parseJson<GamePrediction>(cache?.prediction, predictionSchema, {
      status: "INSUFFICIENT_DATA",
      homeWinProbability: null,
      awayWinProbability: null,
      summary: "예측에 필요한 시즌 데이터가 부족해 예측을 보류합니다."
    })
  };
}
