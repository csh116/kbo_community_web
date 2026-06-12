import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") redirect("/");

  const [reports, users] = await Promise.all([
    prisma.report.findMany({
      include: { reporter: true, post: true, comment: true },
      orderBy: { createdAt: "desc" },
      take: 50
    }),
    prisma.user.count()
  ]);

  return (
    <main className="container grid">
      <section className="section">
        <div className="section-header">
          <h1 className="section-title">관리자</h1>
          <span className="pill">회원 {users}</span>
        </div>
        <div className="list">
          {reports.length ? reports.map((report) => (
            <div className="admin-row" key={report.id}>
              <strong>{report.status} · {report.reason}</strong>
              <span className="meta">신고자 {report.reporter.nickname} · 대상 {report.post?.title ?? report.comment?.body ?? "알 수 없음"}</span>
            </div>
          )) : <div className="empty">처리할 신고가 없습니다.</div>}
        </div>
      </section>
    </main>
  );
}
