import Link from "next/link";
import { getServerSession } from "next-auth";
import { TeamEmblem } from "@/components/team-emblem";
import { authOptions } from "@/lib/auth";
import { sortCommunityBoards } from "@/lib/boards";
import { prisma } from "@/lib/db";

export default async function BoardsPage() {
  const session = await getServerSession(authOptions);
  const boards = await prisma.board.findMany({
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
  });

  const teamBoards = sortCommunityBoards(
    boards.filter((board) => board.teamId),
    session?.user?.teamSlug
  );
  const freeBoard = boards.find((board) => board.slug === "free");

  return (
    <main className="container grid">
      <section className="section">
        <div className="section-header">
          <div>
            <h1 className="section-title">게시판</h1>
            <div className="meta">팀별 게시판과 자유게시판을 따로 모았습니다.</div>
          </div>
        </div>
        <div className="board-section-label">
          <strong>팀별 게시판</strong>
          <span>응원팀 이야기를 빠르게 찾아보세요.</span>
        </div>
        <div className="team-grid">
          {teamBoards.map((board) => (
            <Link className="team-chip" href={`/boards/${board.slug}`} key={board.id}>
              {board.team ? <TeamEmblem team={board.team} size={42} /> : null}
              <strong>{board.team?.shortName ?? board.name}</strong>
              <span className="meta">
                {board.team?.name ?? board.description} · 글 {board._count.posts}
                {board.team ? ` · 가입 ${board.team._count.users.toLocaleString("ko-KR")}명` : ""}
              </span>
            </Link>
          ))}
        </div>
        {freeBoard ? (
          <div className="free-board-wrap">
            <div className="board-section-label compact">
              <strong>자유게시판</strong>
              <span>팀 구분 없이 KBO 이야기를 나누는 공간입니다.</span>
            </div>
            <Link className="free-board-panel" href={`/boards/${freeBoard.slug}`}>
              <div>
                <strong>{freeBoard.name}</strong>
                <span>{freeBoard.description}</span>
              </div>
              <span className="free-board-count">글 {freeBoard._count.posts}</span>
            </Link>
          </div>
        ) : null}
      </section>
    </main>
  );
}
