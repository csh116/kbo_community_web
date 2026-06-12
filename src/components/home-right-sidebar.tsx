import Link from "next/link";
import { Flame, MessageCircle, Search, ThumbsUp } from "lucide-react";
import { sortCommunityBoards } from "@/lib/boards";
import { getPopularScore } from "@/lib/community";
import { prisma } from "@/lib/db";
import { getGamesWithCacheFallback } from "@/lib/kbo";

const copy = {
  justNow: "\uBC29\uAE08",
  minutesAgo: "\uBD84 \uC804",
  searchLabel: "\uC804\uCCB4 \uAE00 \uAC80\uC0C9",
  searchPlaceholder: "\uAC8C\uC2DC\uAE00 \uC81C\uBAA9\uC774\uB098 \uB0B4\uC6A9\uC744 \uAC80\uC0C9\uD558\uC138\uC694",
  searchAria: "\uAC80\uC0C9",
  realtimePopular: "\uC2E4\uC2DC\uAC04 \uC778\uAE30 \uAE00",
  more: "\uB354 \uBCF4\uAE30",
  noPopular: "\uC544\uC9C1 \uC778\uAE30\uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
  commentLeaders: "\uB313\uAE00 \uB9CE\uC740 \uAE00",
  noCommentLeaders: "\uC544\uC9C1 \uB313\uAE00\uC774 \uB9CE\uC740 \uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.",
  recentGameReaction: "\uCD5C\uADFC \uACBD\uAE30 \uBC18\uC751",
  noGameReaction: "\uC544\uC9C1 \uACBD\uAE30 \uBC18\uC751 \uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4."
};

type SidebarPost = {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
  viewCount: number;
  board: { name: string; slug: string };
  team?: { shortName: string } | null;
  _count: { comments: number; reactions: number };
};

type SidebarGame = Awaited<ReturnType<typeof getGamesWithCacheFallback>>[number];

export type HomeRightSidebarData = {
  searchTarget: string;
  popularPosts: SidebarPost[];
  commentLeaders: SidebarPost[];
  gameReactionPosts: SidebarPost[];
  games: SidebarGame[];
  now: Date;
};

type HomeRightSidebarDataInput = {
  blockedAuthorIds: string[];
  teamSlug?: string | null;
  now?: Date;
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

function excerpt(text: string, length = 58) {
  return text.length > length ? `${text.slice(0, length)}...` : text;
}

export async function getHomeRightSidebarData({
  blockedAuthorIds,
  teamSlug,
  now = new Date()
}: HomeRightSidebarDataInput): Promise<HomeRightSidebarData> {
  const visiblePostWhere = { status: "ACTIVE", authorId: { notIn: blockedAuthorIds } };
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const [boards, popularCandidates, commentLeaders, gameReactionPosts, games] = await Promise.all([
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
      where: { ...visiblePostWhere, createdAt: { gte: since } },
      include: {
        board: true,
        team: true,
        comments: true,
        reactions: true,
        _count: { select: { comments: true, reactions: true } }
      },
      take: 100
    }),
    prisma.post.findMany({
      where: visiblePostWhere,
      include: {
        board: true,
        team: true,
        _count: { select: { comments: true, reactions: true } }
      },
      orderBy: [{ comments: { _count: "desc" } }, { createdAt: "desc" }],
      take: 6
    }),
    prisma.post.findMany({
      where: { ...visiblePostWhere, OR: [{ gameId: { not: null } }, { teamId: { not: null } }] },
      include: {
        board: true,
        team: true,
        _count: { select: { comments: true, reactions: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 6
    }),
    getGamesWithCacheFallback(now)
  ]);

  const sortedBoards = sortCommunityBoards(boards, teamSlug);
  const favoriteBoard = sortedBoards.find((board) => board.team?.slug === teamSlug);
  const freeBoard = sortedBoards.find((board) => board.slug === "free");
  const popularPosts = popularCandidates
    .map((post) => ({
      post,
      score: getPopularScore({
        createdAt: post.createdAt,
        upVotes: post.reactions.filter((reaction) => reaction.type === "UP").length,
        downVotes: post.reactions.filter((reaction) => reaction.type === "DOWN").length,
        commentCount: post.comments.length,
        viewCount: post.viewCount
      }, now)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ post }) => post);

  return {
    searchTarget: favoriteBoard?.slug ?? freeBoard?.slug ?? "free",
    popularPosts,
    commentLeaders,
    gameReactionPosts,
    games,
    now
  };
}

export function HomeRightSidebar({
  searchTarget,
  popularPosts,
  commentLeaders,
  gameReactionPosts,
  now
}: HomeRightSidebarData) {
  return (
    <aside className="home-right">
      <section className="portal-box search-box">
        <form action={`/boards/${searchTarget}`}>
          <label htmlFor="home-search">{copy.searchLabel}</label>
          <div className="search-control">
            <input id="home-search" name="q" placeholder={copy.searchPlaceholder} />
            <button type="submit" aria-label={copy.searchAria}>
              <Search size={18} />
            </button>
          </div>
        </form>
      </section>

      <section className="portal-box">
        <div className="portal-box-header blue">
          <h2><Flame size={16} /> {copy.realtimePopular}</h2>
          <Link href="/popular">{copy.more}</Link>
        </div>
        <div className="hot-list">
          {popularPosts.length ? popularPosts.map((post) => (
            <Link className="hot-post" href={`/posts/${post.id}`} key={post.id}>
              <strong>{post.title}</strong>
              <p>{excerpt(post.body)}</p>
              <span>
                {post.board.name}
                <b><ThumbsUp size={13} /> {post._count.reactions}</b>
                <b><MessageCircle size={13} /> {post._count.comments}</b>
              </span>
            </Link>
          )) : <div className="portal-empty">{copy.noPopular}</div>}
        </div>
      </section>

      <section className="portal-box">
        <div className="portal-box-header blue">
          <h2><MessageCircle size={16} /> {copy.commentLeaders}</h2>
        </div>
        <div className="rank-list">
          {commentLeaders.length ? commentLeaders.map((post, index) => (
            <Link className="rank-row" href={`/posts/${post.id}`} key={post.id}>
              <b>{index + 1}</b>
              <span>{post.title}</span>
              <small>{post._count.comments}</small>
            </Link>
          )) : <div className="portal-empty">{copy.noCommentLeaders}</div>}
        </div>
      </section>

      <section className="portal-box">
        <div className="portal-box-header blue">
          <h2>{copy.recentGameReaction}</h2>
        </div>
        <div className="rank-list">
          {gameReactionPosts.length ? gameReactionPosts.map((post) => (
            <Link className="reaction-row" href={`/posts/${post.id}`} key={post.id}>
              <span>{post.team?.shortName ?? post.board.name}</span>
              <strong>{post.title}</strong>
              <small>{formatRelativeTime(post.createdAt, now)}</small>
            </Link>
          )) : <div className="portal-empty">{copy.noGameReaction}</div>}
        </div>
      </section>
    </aside>
  );
}
