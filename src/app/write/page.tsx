import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { WriteForm } from "@/components/write-form";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function WritePage({
  searchParams
}: {
  searchParams: { boardSlug?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (!searchParams.boardSlug) redirect("/boards");

  const board = await prisma.board.findUnique({
    where: { slug: searchParams.boardSlug },
    include: { team: true }
  });
  if (!board) redirect("/boards");

  return (
    <main className="container">
      <section className="section" style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="section-header">
          <div>
            <h1 className="section-title">글쓰기</h1>
            <div className="meta">{board.team ? `${board.team.name} 게시판` : board.name}</div>
          </div>
          <span className="pill">{session.user.name}</span>
        </div>
        <WriteForm board={board} />
      </section>
    </main>
  );
}
