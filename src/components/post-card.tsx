import Link from "next/link";
import { Eye, Film, Image as ImageIcon, MessageCircle, ThumbsUp } from "lucide-react";
import { getDisplayName } from "@/lib/community";
import { formatPostGameSnapshotMeta } from "@/lib/game-ui";
import { TeamBadge } from "@/components/team-badge";

type PostCardProps = {
  post: {
    id: string;
    title: string;
    body: string;
    isAnonymous: boolean;
    isQuestion: boolean;
    viewCount: number;
    createdAt: Date;
    author: { nickname: string; role: string; team?: { shortName: string; name: string; color: string; emblemUrl?: string | null } | null };
    board: { name: string; slug: string };
    team?: { shortName: string; name?: string; color: string; emblemUrl?: string | null } | null;
    gameSnapshotTakenAt?: Date | null;
    gameSnapshotStatus?: string | null;
    gameSnapshotInningLabel?: string | null;
    gameSnapshotAwayScore?: number | null;
    gameSnapshotHomeScore?: number | null;
    game?: { awayTeam: { shortName: string }; homeTeam: { shortName: string } } | null;
    imageUrl?: string | null;
    attachments?: { mediaType: string }[];
    _count: { comments: number; reactions: number };
  };
};

export function PostCard({ post }: PostCardProps) {
  const attachmentCount = post.attachments?.length ?? (post.imageUrl ? 1 : 0);
  const hasVideo = post.attachments?.some((attachment) => attachment.mediaType === "VIDEO") ?? false;
  const gameSnapshotLabel = formatPostGameSnapshotMeta(post);

  return (
    <Link href={`/posts/${post.id}`} className="post-row">
      <div className="meta">
        <span className="pill">{post.board.name}</span>
        {post.team ? <TeamBadge team={post.team} compact /> : null}
        {post.isQuestion ? <span className="question-badge">질문</span> : null}
      </div>
      <h3 className="post-title">{post.title}</h3>
      <p style={{ margin: 0, color: "var(--muted)", lineHeight: 1.45 }}>
        {post.body.length > 86 ? `${post.body.slice(0, 86)}...` : post.body}
      </p>
      <div className="meta">
        <span className="author-inline">
          {getDisplayName({ isAnonymous: post.isAnonymous, nickname: post.author.nickname, role: post.author.role })}
          {!post.isAnonymous ? <TeamBadge team={post.author.team} compact /> : null}
        </span>
        <span>{new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(post.createdAt)}</span>
        {attachmentCount ? (
          <span>
            {hasVideo ? <Film size={14} /> : <ImageIcon size={14} />} {attachmentCount}
          </span>
        ) : null}
        <span><MessageCircle size={14} /> {post._count.comments}</span>
        <span><ThumbsUp size={14} /> {post._count.reactions}</span>
        <span><Eye size={14} /> {post.viewCount}</span>
      </div>
      {gameSnapshotLabel ? <div className="meta game-snapshot-meta">{gameSnapshotLabel}</div> : null}
    </Link>
  );
}
