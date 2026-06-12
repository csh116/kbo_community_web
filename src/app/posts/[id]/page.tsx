import Image from "next/image";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PostActions } from "@/components/post-actions";
import { PostOwnerMenu } from "@/components/post-owner-menu";
import { PostViewTracker } from "@/components/post-view-tracker";
import { TeamBadge } from "@/components/team-badge";
import { getDisplayName } from "@/lib/community";
import { prisma } from "@/lib/db";
import { formatPostGameSnapshotMeta } from "@/lib/game-ui";

export default async function PostPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const session = await getServerSession(authOptions);
  const blockedAuthorIds = session?.user?.id
    ? (await prisma.block.findMany({ where: { blockerId: session.user.id }, select: { blockedId: true } })).map((block) => block.blockedId)
    : [];

  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: { include: { team: true } },
      board: true,
      team: true,
      game: { include: { awayTeam: true, homeTeam: true } },
      attachments: { orderBy: { position: "asc" } },
      comments: {
        where: { status: "ACTIVE", parentId: null, authorId: { notIn: blockedAuthorIds } },
        include: {
          author: { include: { team: true } },
          replies: {
            where: { status: "ACTIVE", authorId: { notIn: blockedAuthorIds } },
            include: { author: { include: { team: true } } },
            orderBy: { createdAt: "asc" }
          }
        },
        orderBy: { createdAt: "asc" }
      },
      reactions: true
    }
  });

  if (!post || post.status !== "ACTIVE") notFound();

  const up = post.reactions.filter((reaction) => reaction.type === "UP").length;
  const down = post.reactions.filter((reaction) => reaction.type === "DOWN").length;
  const canManage = session?.user?.id === post.authorId || session?.user?.role === "ADMIN";
  const gameSnapshotLabel = formatPostGameSnapshotMeta(post);
  const attachments = post.attachments.length
    ? post.attachments
    : post.imageUrl
      ? [{
          id: post.imageUrl,
          url: post.imageUrl,
          mediaType: "IMAGE",
          mimeType: "image/*",
          fileName: "",
          size: 0,
          position: 0,
          postId: post.id,
          createdAt: post.createdAt
        }]
      : [];

  return (
    <main className="container grid">
      <PostViewTracker postId={post.id} />
      <article className="section">
        <div className="section-header">
          <div className="grid" style={{ gap: 6 }}>
            <div className="meta">
              <span className="pill">{post.board.name}</span>
              {post.team ? <TeamBadge team={post.team} compact /> : null}
            </div>
            <h1 className="section-title">{post.title}</h1>
            <div className="meta">
              <span className="author-inline">
                {getDisplayName({ isAnonymous: post.isAnonymous, nickname: post.author.nickname, role: post.author.role })}
                {!post.isAnonymous ? <TeamBadge team={post.author.team} compact /> : null}
              </span>
              <span>조회 {post.viewCount}</span>
              <span>추천 {up}</span>
              <span>비추천 {down}</span>
            </div>
            {gameSnapshotLabel ? <div className="meta game-snapshot-meta">{gameSnapshotLabel}</div> : null}
          </div>
          {canManage ? <PostOwnerMenu postId={post.id} boardSlug={post.board.slug} /> : null}
        </div>
        {attachments.length ? (
          <div className="post-media-list">
            {attachments.map((attachment) => (
              <figure className="post-media-item" key={attachment.id}>
                {attachment.mediaType === "VIDEO" ? (
                  <video src={attachment.url} controls preload="metadata" />
                ) : (
                  <div className="post-image-frame">
                    <Image src={attachment.url} alt="" fill style={{ objectFit: "cover" }} />
                  </div>
                )}
              </figure>
            ))}
          </div>
        ) : null}
        <div style={{ padding: 16, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{post.body}</div>
      </article>

      <PostActions postId={post.id} authorId={post.authorId} />

      <section className="section">
        <div className="section-header">
          <h2 className="section-title">댓글 {post.comments.length}</h2>
        </div>
        <div className="list">
          {post.comments.length ? post.comments.map((comment) => (
            <div className="post-row" key={comment.id}>
              <div className="meta">
                <span className="author-inline">
                  {getDisplayName({ isAnonymous: comment.isAnonymous, nickname: comment.author.nickname, role: comment.author.role })}
                  {!comment.isAnonymous ? <TeamBadge team={comment.author.team} compact /> : null}
                </span>
              </div>
              <div>{comment.body}</div>
              {comment.replies.map((reply) => (
                <div key={reply.id} style={{ marginLeft: 18, paddingLeft: 12, borderLeft: "2px solid var(--line)" }}>
                  <div className="meta">
                    <span className="author-inline">
                      {getDisplayName({ isAnonymous: reply.isAnonymous, nickname: reply.author.nickname, role: reply.author.role })}
                      {!reply.isAnonymous ? <TeamBadge team={reply.author.team} compact /> : null}
                    </span>
                  </div>
                  <div>{reply.body}</div>
                </div>
              ))}
            </div>
          )) : <div className="empty">댓글이 없습니다.</div>}
        </div>
      </section>
    </main>
  );
}
