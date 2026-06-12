import Link from "next/link";
import { notFound } from "next/navigation";
import { BarChart3, CloudSun, MapPin, Radio, Shirt, Trophy, Users } from "lucide-react";
import { TeamEmblem } from "@/components/team-emblem";
import { getGameDetail, type ProbablePitchers, type TeamStats } from "@/lib/game-detail";
import { formatKstHourMinute, getKoreanGameStatus, getKoreanStadiumName, hasGameScore } from "@/lib/game-ui";
import { formatWeatherChip } from "@/lib/weather";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function formatRecord(wins: number, losses: number, draws: number) {
  const drawText = draws ? ` ${draws}무` : "";
  return `${wins}승 ${losses}패${drawText}`;
}

function formatNullableNumber(value: number | null | undefined, digits = 0) {
  if (value == null) return "-";
  return value.toFixed(digits);
}

function formatRate(value: number | null | undefined) {
  if (value == null) return "-";
  return value.toFixed(3);
}

function formatAverage(value: number | null | undefined) {
  if (value == null) return "-";
  return value.toFixed(3).replace(/^0/, "");
}

function PitcherCard({
  label,
  pitcher,
  status,
  message
}: {
  label: string;
  pitcher: ProbablePitchers["home"];
  status: ProbablePitchers["status"];
  message?: string | null;
}) {
  const emptyTitle = status === "FAILED" ? "정보 수집 실패" : "발표 전";
  const emptyMessage = status === "FAILED"
    ? (message ?? "선발투수 정보를 가져오지 못했습니다.")
    : (message ?? "선발투수 정보가 확인되면 표시됩니다.");

  return (
    <div className="game-detail-pitcher">
      <span>{label}</span>
      {pitcher ? (
        <>
          <strong>{pitcher.name}</strong>
          <small>
            시즌 {pitcher.seasonRecord ?? "-"} · ERA {formatNullableNumber(pitcher.era, 2)}
          </small>
          {pitcher.vsOpponentRecord ? <small>상대전적 {pitcher.vsOpponentRecord}</small> : null}
        </>
      ) : (
        <>
          <strong>{emptyTitle}</strong>
          <small>{emptyMessage}</small>
        </>
      )}
    </div>
  );
}

function statValue(stats: TeamStats, key: keyof TeamStats) {
  const value = stats[key];
  if (key === "winRate") return formatRate(value as number | null);
  if (key === "battingAverage") return formatAverage(value as number | null);
  if (key === "era" || key === "whip") return formatNullableNumber(value as number | null, 2);
  if (value == null) return "-";
  return String(value);
}

export default async function GameDetailPage({ params }: { params: { id: string } }) {
  const detail = await getGameDetail(params.id);
  if (!detail) notFound();

  const { game, weather, broadcastChannels, probablePitchers, lineups, headToHead, teamComparison, prediction } = detail;
  const statusLabel = getKoreanGameStatus(game.status) || (game.status === "SCHEDULED" ? "경기 전" : game.status);
  const scoreLabel = hasGameScore(game.awayScore, game.homeScore)
    ? `${game.homeScore} - ${game.awayScore}`
    : formatKstHourMinute(game.startsAt);
  const lineupStatus = lineups.status === "CONFIRMED" ? "확정 라인업" : lineups.status === "EXPECTED" ? "예상 라인업" : "라인업 발표 전";
  const h2hLabel = headToHead.status === "READY" ? `${headToHead.games}경기` : "수집 중";

  return (
    <main className="container game-detail-page">
      <section className="game-detail-hero">
        <div className="game-detail-team">
          <TeamEmblem team={game.homeTeam} size={58} />
          <span>홈</span>
          <strong>{game.homeTeam.name}</strong>
        </div>

        <div className="game-detail-score">
          <span>{statusLabel}</span>
          <strong>{scoreLabel}</strong>
          <small>{formatDate(game.startsAt)}</small>
        </div>

        <div className="game-detail-team away">
          <TeamEmblem team={game.awayTeam} size={58} />
          <span>원정</span>
          <strong>{game.awayTeam.name}</strong>
        </div>

        <div className="game-detail-meta">
          <span><MapPin size={15} /> {getKoreanStadiumName(game.stadium)}</span>
          <span><Radio size={15} /> {broadcastChannels.length ? broadcastChannels.join(", ") : "방송 정보 준비 중"}</span>
          <span><CloudSun size={15} /> {formatWeatherChip(weather)}</span>
        </div>
      </section>

      <section className="game-detail-grid">
        <article className="game-detail-panel weather-panel">
          <div className="game-detail-panel-title">
            <h2><CloudSun size={17} /> 구장 날씨</h2>
            <span>{weather?.stadium.shortName ?? "구장"}</span>
          </div>
          <div className="weather-summary">
            <strong>{formatWeatherChip(weather)}</strong>
            <span>{weather?.isIndoor ? "돔구장이라 우천 영향이 적습니다." : "경기 시작 시각 기준 가장 가까운 예보입니다."}</span>
          </div>
          <div className="detail-stat-row">
            <span>기온</span><strong>{weather?.temperature == null ? "-" : `${Math.round(weather.temperature)}°C`}</strong>
            <span>강수확률</span><strong>{weather?.precipitationProbability == null ? "-" : `${Math.round(weather.precipitationProbability)}%`}</strong>
            <span>풍속</span><strong>{weather?.windSpeed == null ? "-" : `${Math.round(weather.windSpeed)}km/h`}</strong>
          </div>
        </article>

        <article className="game-detail-panel">
          <div className="game-detail-panel-title">
            <h2><Trophy size={17} /> 선발투수</h2>
            <span>발표 데이터 기준</span>
          </div>
          <div className="pitcher-grid">
            <PitcherCard label={game.homeTeam.shortName} pitcher={probablePitchers.home} status={probablePitchers.status} message={probablePitchers.message} />
            <PitcherCard label={game.awayTeam.shortName} pitcher={probablePitchers.away} status={probablePitchers.status} message={probablePitchers.message} />
          </div>
        </article>

        <article className="game-detail-panel lineups-panel">
          <div className="game-detail-panel-title">
            <h2><Shirt size={17} /> {lineupStatus}</h2>
            <span>경기 전</span>
          </div>
          {lineups.home.length || lineups.away.length ? (
            <div className="lineup-grid">
              <ol>{lineups.home.map((player) => <li key={player}>{player}</li>)}</ol>
              <ol>{lineups.away.map((player) => <li key={player}>{player}</li>)}</ol>
            </div>
          ) : (
            <div className="detail-empty">라인업 정보가 아직 발표되지 않았습니다.</div>
          )}
        </article>

        <article className="game-detail-panel">
          <div className="game-detail-panel-title">
            <h2><Users size={17} /> 상대 전적</h2>
            <span>{h2hLabel}</span>
          </div>
          {headToHead.status === "READY" && headToHead.games ? (
            <div className="h2h-summary">
              <strong>{game.homeTeam.shortName} {formatRecord(headToHead.wins, headToHead.losses, headToHead.draws)}</strong>
              <span>{headToHead.source ?? "수집 데이터"} 기준</span>
            </div>
          ) : (
            <div className="detail-empty">상대 전적 수집 중입니다.</div>
          )}
        </article>

        <article className="game-detail-panel comparison-panel">
          <div className="game-detail-panel-title">
            <h2><BarChart3 size={17} /> 팀 비교</h2>
            <span>시즌 종료 경기 기준</span>
          </div>
          <div className="comparison-table">
            <span>지표</span><strong>{game.homeTeam.shortName}</strong><strong>{game.awayTeam.shortName}</strong>
            <span>순위</span><b>{teamComparison.home.rank ? `${teamComparison.home.rank}위` : "-"}</b><b>{teamComparison.away.rank ? `${teamComparison.away.rank}위` : "-"}</b>
            <span>전적</span><b>{formatRecord(teamComparison.home.wins, teamComparison.home.losses, teamComparison.home.draws)}</b><b>{formatRecord(teamComparison.away.wins, teamComparison.away.losses, teamComparison.away.draws)}</b>
            <span>승률</span><b>{statValue(teamComparison.home, "winRate")}</b><b>{statValue(teamComparison.away, "winRate")}</b>
            <span>득점</span><b>{statValue(teamComparison.home, "runsFor")}</b><b>{statValue(teamComparison.away, "runsFor")}</b>
            <span>실점</span><b>{statValue(teamComparison.home, "runsAgainst")}</b><b>{statValue(teamComparison.away, "runsAgainst")}</b>
            <span>타율</span><b>{statValue(teamComparison.home, "battingAverage")}</b><b>{statValue(teamComparison.away, "battingAverage")}</b>
            <span>홈런</span><b>{statValue(teamComparison.home, "homeRuns")}</b><b>{statValue(teamComparison.away, "homeRuns")}</b>
            <span>ERA</span><b>{statValue(teamComparison.home, "era")}</b><b>{statValue(teamComparison.away, "era")}</b>
          </div>
        </article>

        <article className="game-detail-panel prediction-panel">
          <div className="game-detail-panel-title">
            <h2>승부 예측</h2>
            <span>앱 자체 계산</span>
          </div>
          {prediction.status === "READY" && prediction.homeWinProbability != null && prediction.awayWinProbability != null ? (
            <>
              <div className="prediction-bars">
                <span style={{ width: `${prediction.homeWinProbability}%` }}>{game.homeTeam.shortName} {prediction.homeWinProbability}%</span>
                <b style={{ width: `${prediction.awayWinProbability}%` }}>{game.awayTeam.shortName} {prediction.awayWinProbability}%</b>
              </div>
              <p>{prediction.summary}</p>
            </>
          ) : (
            <div className="detail-empty">{prediction.summary}</div>
          )}
        </article>
      </section>

      <section className="game-detail-panel game-reaction-panel">
        <div className="game-detail-panel-title">
          <h2>관련 경기 반응</h2>
          <Link href={`/write?gameId=${game.id}`}>글쓰기</Link>
        </div>
        {game.posts.length ? (
          <div className="game-reaction-list">
            {game.posts.map((post) => (
              <Link href={`/posts/${post.id}`} key={post.id}>
                <strong>{post.title}</strong>
                <span>{post.board.name} · 댓글 {post._count.comments} · 추천 {post._count.reactions}</span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="detail-empty">아직 이 경기에 연결된 반응 글이 없습니다.</div>
        )}
      </section>
    </main>
  );
}
