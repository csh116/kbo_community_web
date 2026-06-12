import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { LogoutButton } from "@/components/logout-button";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function MePage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    include: {
      team: true,
      posts: { orderBy: { createdAt: "desc" }, take: 10 },
      comments: { orderBy: { createdAt: "desc" }, take: 10 },
      blocksMade: { include: { blocked: true }, orderBy: { createdAt: "desc" } }
    }
  });

  return (
    <main className="container grid two">
      <section className="section">
        <div className="section-header">
          <h1 className="section-title">마이페이지</h1>
          <div className="header-actions">
            {user.role === "ADMIN" ? <Link className="button primary" href="/admin">관리자</Link> : null}
            <LogoutButton />
          </div>
        </div>
        <div className="post-row">
          <strong>{user.nickname}</strong>
          <span className="meta">{user.email} · 응원팀 {user.team?.name ?? "미설정"} · {user.role}</span>
        </div>
        <div className="section-header"><h2 className="section-title">내 글</h2></div>
        <div className="list">
          {user.posts.length ? user.posts.map((post) => <Link className="post-row" href={`/posts/${post.id}`} key={post.id}>{post.title}</Link>) : <div className="empty">작성한 글이 없습니다.</div>}
        </div>
      </section>

      <aside className="section">
        <div className="section-header">
          <h2 className="section-title">차단 목록</h2>
        </div>
        <div className="list">
          {user.blocksMade.length ? user.blocksMade.map((block) => (
            <div className="admin-row" key={block.id}>{block.blocked.nickname}</div>
          )) : <div className="empty">차단한 사용자가 없습니다.</div>}
        </div>
      </aside>
    </main>
  );
}
