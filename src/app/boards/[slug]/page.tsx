import Link from "next/link";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { Flame, MessageCircleQuestion } from "lucide-react";
import { BoardComposer } from "@/components/board-composer";
import { HomeRightSidebar, getHomeRightSidebarData } from "@/components/home-right-sidebar";
import { PostCard } from "@/components/post-card";
import { TeamEmblem } from "@/components/team-emblem";
import { authOptions } from "@/lib/auth";
import { getPopularScore } from "@/lib/community";
import { prisma } from "@/lib/db";

const copy = {
  boardSuffix: " \uAC8C\uC2DC\uD310",
  searchResult: "\uAC80\uC0C9 \uACB0\uACFC",
  featuredPosts: "\uAC8C\uC2DC\uD310 \uC8FC\uC694 \uAE00",
  noQuestions: "\uC544\uC9C1 \uC9C8\uBB38 \uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
  noPopular: "\uC544\uC9C1 \uC778\uAE30 \uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4",
  recommend: "\uCD94\uCC9C",
  postList: "\uAC8C\uC2DC\uAE00 \uBAA9\uB85D",
  emptyPosts: "\uC544\uC9C1 \uAC8C\uC2DC\uAE00\uC774 \uC5C6\uC2B5\uB2C8\uB2E4."
};

export default async function BoardPage({
  params,
  searchParams
}: {
  params: { slug: string };
  searchParams: { q?: string };
}) {
  const { slug } = params;
  const { q } = searchParams;
  const session = await getServerSession(authOptions);
  const blockedAuthorIds = session?.user?.id
    ? (await prisma.block.findMany({ where: { blockerId: session.user.id }, select: { blockedId: true } })).map((block) => block.blockedId)
    : [];

  const board = await prisma.board.findUnique({
    where: { slug },
    include: { team: true }
  });
  if (!board) notFound();

  const now = new Date();
  const [posts, sidebarData] = await Promise.all([
    prisma.post.findMany({
      where: {
        status: "ACTIVE",
        authorId: { notIn: blockedAuthorIds },
        board: { slug },
        ...(q
          ? {
              OR: [
                { title: { contains: q } },
                { body: { contains: q } }
              ]
            }
          : {})
      },
      include: {
        author: { include: { team: true } },
        board: true,
        team: true,
        game: { include: { awayTeam: true, homeTeam: true } },
        attachments: { orderBy: { position: "asc" } },
        _count: { select: { comments: true, reactions: true } }
      },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    getHomeRightSidebarData({
      blockedAuthorIds,
      teamSlug: session?.user?.teamSlug,
      now
    })
  ]);

  const questionChips = posts
    .filter((post) => post.isQuestion || post._count.comments > 0)
    .sort((a, b) => Number(b.isQuestion) - Number(a.isQuestion) || b._count.comments - a._count.comments)
    .slice(0, 5);
  const popularChips = posts
    .map((post) => ({
      post,
      score: getPopularScore({
        createdAt: post.createdAt,
        upVotes: post._count.reactions,
        downVotes: 0,
        commentCount: post._count.comments,
        viewCount: post.viewCount
      }, now)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ post }) => post)
    .filter((post) => post._count.reactions > 0 || post._count.comments > 0 || post.viewCount > 0);

  return (
    <main className="board-page container">
      <div className="board-layout">
        <section className="board-main-column">
          <section className="board-title-panel">
            <div className="board-title">
              {board.team ? <TeamEmblem team={board.team} size={40} /> : null}
              <div>
                <h1>{board.team ? `${board.team.name}${copy.boardSuffix}` : board.name}</h1>
                <p>{q ? `"${q}" ${copy.searchResult}` : board.description}</p>
              </div>
            </div>
          </section>

          <section className="board-chip-panel" aria-label={copy.featuredPosts}>
            <div className="chip-row">
              <MessageCircleQuestion className="chip-row-icon question" size={24} aria-hidden="true" />
              <div className="chip-scroll">
                {questionChips.length ? questionChips.map((post) => (
                  <Link className="topic-chip question" href={`/posts/${post.id}`} key={post.id}>
                    {post.title}
                  </Link>
                )) : (
                  <span className="topic-chip muted">{copy.noQuestions}</span>
                )}
              </div>
            </div>
            <div className="chip-row">
              <Flame className="chip-row-icon hot" size={24} aria-hidden="true" />
              <div className="chip-scroll">
                {popularChips.length ? popularChips.map((post) => (
                  <Link className="topic-chip hot" href={`/posts/${post.id}`} key={post.id}>
                    {post.title}
                    <span>{copy.recommend} {post._count.reactions}</span>
                  </Link>
                )) : (
                  <span className="topic-chip muted hot">{copy.noPopular}</span>
                )}
              </div>
            </div>
          </section>

          <BoardComposer board={board} />

          <section className="board-post-list" aria-label={copy.postList}>
            {posts.length ? posts.map((post) => <PostCard key={post.id} post={post} />) : <div className="empty">{copy.emptyPosts}</div>}
          </section>
        </section>

        <HomeRightSidebar {...sidebarData} />
      </div>
    </main>
  );
}
