import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getPopularScore } from "@/lib/community";
import { prisma } from "@/lib/db";
import { PostCard } from "@/components/post-card";

export default async function PopularPage() {
  const session = await getServerSession(authOptions);
  const blockedAuthorIds = session?.user?.id
    ? (await prisma.block.findMany({ where: { blockerId: session.user.id }, select: { blockedId: true } })).map((block) => block.blockedId)
    : [];
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const posts = await prisma.post.findMany({
    where: { status: "ACTIVE", createdAt: { gte: since }, authorId: { notIn: blockedAuthorIds } },
    include: {
      author: { include: { team: true } },
      board: true,
      team: true,
      game: { include: { awayTeam: true, homeTeam: true } },
      attachments: { orderBy: { position: "asc" } },
      comments: true,
      reactions: true,
      _count: { select: { comments: true, reactions: true } }
    },
    take: 100
  });

  const ranked = posts
    .map((post) => ({
      post,
      score: getPopularScore({
        createdAt: post.createdAt,
        upVotes: post.reactions.filter((reaction) => reaction.type === "UP").length,
        downVotes: post.reactions.filter((reaction) => reaction.type === "DOWN").length,
        commentCount: post.comments.length,
        viewCount: post.viewCount
      })
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);

  return (
    <main className="container">
      <section className="section">
        <div className="section-header">
          <h1 className="section-title">인기글</h1>
          <span className="pill">최근 7일</span>
        </div>
        <div className="list">
          {ranked.length ? ranked.map(({ post }) => <PostCard key={post.id} post={post} />) : <div className="empty">아직 인기글이 없습니다.</div>}
        </div>
      </section>
    </main>
  );
}
