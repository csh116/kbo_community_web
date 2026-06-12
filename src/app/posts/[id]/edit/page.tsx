import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { WriteForm } from "@/components/write-form";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function EditPostPage({ params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  const post = await prisma.post.findUnique({
    where: { id: params.id },
    include: {
      board: { include: { team: true } },
      attachments: { orderBy: { position: "asc" } }
    }
  });

  if (!post || post.status !== "ACTIVE") notFound();
  if (post.authorId !== session.user.id && session.user.role !== "ADMIN") redirect(`/posts/${post.id}`);

  return (
    <main className="container">
      <section className="section" style={{ maxWidth: 760, margin: "0 auto" }}>
        <div className="section-header">
          <div>
            <h1 className="section-title">게시글 수정</h1>
            <div className="meta">{post.board.team ? `${post.board.team.name} 게시판` : post.board.name}</div>
          </div>
          <span className="pill">{session.user.name}</span>
        </div>
        <WriteForm
          mode="edit"
          board={post.board}
          post={{
            id: post.id,
            title: post.title,
            body: post.body,
            isQuestion: post.isQuestion,
            imageUrl: post.imageUrl,
            attachments: post.attachments.map((attachment) => ({
              id: attachment.id,
              url: attachment.url,
              mediaType: attachment.mediaType === "VIDEO" ? "VIDEO" : "IMAGE",
              mimeType: attachment.mimeType,
              fileName: attachment.fileName,
              size: attachment.size,
              position: attachment.position
            }))
          }}
        />
      </section>
    </main>
  );
}
