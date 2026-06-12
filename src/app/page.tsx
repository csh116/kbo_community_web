import Link from "next/link";
import { getServerSession } from "next-auth";
import { Bell, CloudSun, Star, UserRound } from "lucide-react";
import { BaseballNewsTicker } from "@/components/baseball-news-ticker";
import { HomeRightSidebar, getHomeRightSidebarData } from "@/components/home-right-sidebar";
import { TeamEmblem } from "@/components/team-emblem";
import { authOptions } from "@/lib/auth";
import { getBaseballNewsWithCacheFallback } from "@/lib/baseball-news";
import { sortCommunityBoards } from "@/lib/boards";
import { prisma } from "@/lib/db";
import { getShortKoreanStadiumName } from "@/lib/game-ui";
import { sortHomeGames } from "@/lib/home-games";
import { formatWeatherChip, getGameWeatherSummary } from "@/lib/weather";

const copy = {
  justNow: "\uBC29\uAE08",
  minutesAgo: "\uBD84 \uC804",
  landingTitle: "KBO \uC57C\uAD6C \uCEE4\uBBA4\uB2C8\uD2F0",
  login: "\uB85C\uADF8\uC778",
  signup: "\uD68C\uC6D0\uAC00\uC785",
  findAccount: "\uC544\uC774\uB514 \uBE44\uBC00\uBC88\uD638 \uCC3E\uAE30",
  teamRanking: "\uC751\uC6D0\uD300 \uAC00\uC785\uC790 \uC21C\uC704",
  people: "\uBA85",
  final: "\uC885\uB8CC",
  live: "\uC9C4\uD589\uC911",
  postponed: "\uC5F0\uAE30",
  canceled: "\uCDE8\uC18C",
  stadiumTbd: "\uAD6C\uC7A5 \uBBF8\uC815",
  todayGames: "\uC624\uB298 KBO \uACBD\uAE30",
  noGames: "\uC624\uB298 \uB4F1\uB85D\uB41C \uACBD\uAE30\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.",
  favoriteTeam: "\uB0B4 \uC751\uC6D0\uD300",
  noFavoriteTeam: "\uC751\uC6D0\uD300 \uBBF8\uC124\uC815",
  teamIntro: "\uC624\uB298\uC758 \uC57C\uAD6C \uC774\uC57C\uAE30\uB85C \uBC14\uB85C \uB4E4\uC5B4\uAC00\uBCF4\uC138\uC694.",
  myPosts: "\uB0B4 \uAE00",
  comments: "\uB313\uAE00",
  scraps: "\uC2A4\uD06C\uB7A9",
  write: "\uAE00\uC4F0\uAE30",
  todayMyTeamGame: "\uC624\uB298 \uB0B4 \uD300 \uACBD\uAE30",
  schedule: "\uC77C\uC815",
  reaction: "\uBC18\uC751",
  myActivity: "\uB0B4 \uD65C\uB3D9",
  manage: "\uAD00\uB9AC",
  notifications: "\uC54C\uB9BC",
  myPage: "\uB9C8\uC774\uD398\uC774\uC9C0",
  flowTitle: "\uC624\uB298\uC758 \uCEE4\uBBA4\uB2C8\uD2F0 \uD750\uB984",
  flowText: "\uC751\uC6D0\uD300, \uC790\uC720\uAC8C\uC2DC\uD310, \uD300\uBCC4 \uAC8C\uC2DC\uD310\uC758 \uCD5C\uC2E0 \uAE00\uC744 \uBE60\uB974\uAC8C \uC0B4\uD3B4\uBCF4\uC138\uC694.",
  favorite: "\uB0B4 \uD300",
  postCount: "\uAE00",
  noBoardPosts: "\uC544\uC9C1 \uC0C8 \uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4."
};

function formatRelativeTime(date: Date, now = new Date()) {
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);

  if (diffMinutes < 1) return copy.justNow;
  if (diffMinutes < 60) return `${diffMinutes}${copy.minutesAgo}`;

  const sameDate =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (sameDate) {
    return new Intl.DateTimeFormat("ko-KR", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  return new Intl.DateTimeFormat("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function formatGameTime(date: Date) {
  return new Intl.DateTimeFormat("ko-KR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function gameStatusLabel(status: string) {
  if (status === "FINAL") return copy.final;
  if (status === "LIVE") return copy.live;
  if (status === "POSTPONED") return copy.postponed;
  if (status === "CANCELED") return copy.canceled;
  return "";
}

export default async function HomePage() {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    const teams = await prisma.team.findMany({
      include: { _count: { select: { users: true } } }
    });
    const rankedTeams = teams.sort((a, b) => {
      const countDiff = b._count.users - a._count.users;
      return countDiff || a.name.localeCompare(b.name, "ko");
    });

    return (
      <main className="landing">
        <section className="landing-main">
          <div className="landing-logo" aria-hidden="true">KBO</div>
          <h1>{copy.landingTitle}</h1>
          <div className="landing-actions">
            <Link className="button primary" href="/login">{copy.login}</Link>
            <Link className="button" href="/signup">{copy.signup}</Link>
            <Link className="button ghost" href="/find-account">{copy.findAccount}</Link>
          </div>
        </section>

        <section className="landing-ranking" aria-labelledby="team-ranking-title">
          <div className="section-header">
            <h2 id="team-ranking-title" className="section-title">{copy.teamRanking}</h2>
          </div>
          <div className="ranking-list">
            {rankedTeams.map((team, index) => (
              <div className="ranking-row" key={team.id}>
                <span className="ranking-rank">{index + 1}</span>
                <TeamEmblem team={team} size={34} />
                <strong>{team.name}</strong>
                <span className="ranking-count">{team._count.users.toLocaleString("ko-KR")}{copy.people}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    );
  }

  const now = new Date();
  const blockedAuthorIds = session.user.id
    ? (await prisma.block.findMany({ where: { blockerId: session.user.id }, select: { blockedId: true } })).map((block) => block.blockedId)
    : [];
  const visiblePostWhere = { status: "ACTIVE", authorId: { notIn: blockedAuthorIds } };

  const [boards, recentPosts, sidebarData, baseballNewsArticles] = await Promise.all([
    prisma.board.findMany({
      where: {
        OR: [{ slug: "free" }, { teamId: { not: null } }]
      },
      include: {
        team: {
          include: {
            _count: { select: { users: true } }
          }
        },
        _count: { select: { posts: true } }
      }
    }),
    prisma.post.findMany({
      where: visiblePostWhere,
      include: {
        board: true,
        team: true,
        _count: { select: { comments: true, reactions: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 80
    }),
    getHomeRightSidebarData({
      blockedAuthorIds,
      teamSlug: session.user.teamSlug,
      now
    }),
    getBaseballNewsWithCacheFallback()
  ]);

  const sortedBoards = sortCommunityBoards(boards, session.user.teamSlug);
  const favoriteBoard = sortedBoards.find((board) => board.team?.slug === session.user.teamSlug);
  const freeBoard = sortedBoards.find((board) => board.slug === "free");
  const favoriteTeam = favoriteBoard?.team ?? null;
  const boardPosts = new Map<string, typeof recentPosts>();

  for (const post of recentPosts) {
    const posts = boardPosts.get(post.board.slug) ?? [];
    if (posts.length < 4) {
      posts.push(post);
      boardPosts.set(post.board.slug, posts);
    }
  }

  const games = sidebarData.games;
  const homeGames = sortHomeGames(games, session.user.teamSlug);
  const homeGameWeather = new Map(
    await Promise.all(homeGames.map(async (game) => {
      const weather = await getGameWeatherSummary(game.stadium, game.startsAt);
      return [game.id, formatWeatherChip(weather)] as const;
    }))
  );
  const myTeamGames = favoriteTeam
    ? games.filter((game) => game.homeTeam.slug === favoriteTeam.slug || game.awayTeam.slug === favoriteTeam.slug)
    : games;

  return (
    <main className="home-portal">
      <BaseballNewsTicker articles={baseballNewsArticles} />

      <section className="home-game-strip" aria-label={copy.todayGames}>
        <div className="home-game-row">
          {homeGames.length ? homeGames.map((game) => {
            const isFavoriteGame =
              session.user.teamSlug &&
              (game.homeTeam.slug === session.user.teamSlug || game.awayTeam.slug === session.user.teamSlug);
            const statusLabel = gameStatusLabel(game.status);
            const hasScore = game.awayScore != null && game.homeScore != null;
            const stadiumLabel = game.stadium ? getShortKoreanStadiumName(game.stadium) : copy.stadiumTbd;
            const weatherLabel = homeGameWeather.get(game.id) ?? "날씨 준비 중";

            return (
              <Link
                className={`home-game-card ${isFavoriteGame ? "favorite" : ""}`}
                href={`/games/${game.id}`}
                key={game.id}
              >
                <div className="home-game-matchup">
                  <div className="home-game-team">
                    <TeamEmblem team={game.homeTeam} size={28} />
                    <span>{game.homeTeam.shortName}</span>
                  </div>
                  <div className="home-game-score">
                    <small className="home-game-stadium">{stadiumLabel}</small>
                    {game.status === "SCHEDULED" ? (
                      <>
                        <strong>vs</strong>
                        <small>{formatGameTime(game.startsAt)}</small>
                      </>
                    ) : hasScore ? (
                      <>
                        {game.status === "FINAL" ? <small>{copy.final}</small> : null}
                        <strong>{game.homeScore} - {game.awayScore}</strong>
                      </>
                    ) : (
                      <strong>{statusLabel || "vs"}</strong>
                    )}
                    <small className="home-game-weather"><CloudSun size={11} /> {weatherLabel}</small>
                  </div>
                  <div className="home-game-team right">
                    <TeamEmblem team={game.awayTeam} size={28} />
                    <span>{game.awayTeam.shortName}</span>
                  </div>
                </div>
              </Link>
            );
          }) : (
            <div className="home-game-empty">{copy.noGames}</div>
          )}
        </div>
      </section>

      <section className="home-layout">
        <aside className="home-left">
          <section className="portal-box team-focus-card">
            <div className="team-focus-top">
              {favoriteTeam ? <TeamEmblem team={favoriteTeam} size={54} /> : <UserRound size={42} />}
              <div>
                <span className="portal-label">{copy.favoriteTeam}</span>
                <strong>{favoriteTeam?.name ?? copy.noFavoriteTeam}</strong>
                <p>{session.user.name}{copy.teamIntro}</p>
              </div>
            </div>
            <div className="quick-actions">
              <Link href="/me">{copy.myPosts}</Link>
              <Link href="/me">{copy.comments}</Link>
              <Link href="/me">{copy.scraps}</Link>
            </div>
            <Link className="button primary home-write-button" href={`/write?boardSlug=${favoriteBoard?.slug ?? freeBoard?.slug ?? "free"}`}>
              {copy.write}
            </Link>
          </section>

          <section className="portal-box my-game-card">
            <div className="portal-box-header">
              <h2>{copy.todayMyTeamGame}</h2>
              <Link href="/games">{copy.schedule}</Link>
            </div>
            <div className="compact-list">
              {myTeamGames.length ? myTeamGames.map((game) => {
                const stadiumLabel = game.stadium ? getShortKoreanStadiumName(game.stadium) : copy.stadiumTbd;
                const statusLabel = gameStatusLabel(game.status);

                return (
                  <Link className="compact-game" href={`/games/${game.id}`} key={game.id}>
                    <strong>{game.homeTeam.shortName} vs {game.awayTeam.shortName}</strong>
                    <span>{stadiumLabel}</span>
                    <small>
                      {formatGameTime(game.startsAt)}
                      {statusLabel ? ` / ${statusLabel}` : ""}
                      {` / ${copy.reaction} ${game._count.posts}`}
                    </small>
                  </Link>
                );
              }) : <div className="portal-empty">{copy.noGames}</div>}
            </div>
          </section>

          <section className="portal-box activity-card">
            <div className="portal-box-header">
              <h2>{copy.myActivity}</h2>
              <Link href="/me">{copy.manage}</Link>
            </div>
            <div className="activity-links">
              <Link href="/me"><Bell size={15} /> {copy.notifications}</Link>
              <Link href="/me"><Star size={15} /> {copy.scraps}</Link>
              <Link href="/me"><UserRound size={15} /> {copy.myPage}</Link>
            </div>
          </section>
        </aside>

        <section className="home-center">
          <div className="portal-info-slot">
            <strong>{copy.flowTitle}</strong>
            <span>{copy.flowText}</span>
          </div>

          <div className="board-feed-grid">
            {sortedBoards.map((board) => {
              const posts = boardPosts.get(board.slug) ?? [];
              return (
                <section className="board-feed-card" key={board.id}>
                  <div className="board-feed-header">
                    <Link href={`/boards/${board.slug}`}>{board.team?.shortName ?? board.name}</Link>
                    <span>{board.slug === favoriteBoard?.slug ? copy.favorite : `${copy.postCount} ${board._count.posts}`}</span>
                  </div>
                  <div className="mini-post-list">
                    {posts.length ? posts.map((post) => (
                      <Link href={`/posts/${post.id}`} className="mini-post-row" key={post.id}>
                        <span>{post.title}</span>
                        <time>{formatRelativeTime(post.createdAt, now)}</time>
                      </Link>
                    )) : <div className="mini-empty">{copy.noBoardPosts}</div>}
                  </div>
                </section>
              );
            })}
          </div>
        </section>

        <HomeRightSidebar {...sidebarData} />
      </section>
    </main>
  );
}
