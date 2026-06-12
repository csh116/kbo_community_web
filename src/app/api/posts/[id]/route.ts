import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { maxPostAttachments } from "@/lib/post-attachments";

const attachmentSchema = z.object({
  url: z.string().startsWith("/uploads/posts/"),
  mediaType: z.enum(["IMAGE", "VIDEO"]),
  mimeType: z.string().min(1),
  fileName: z.string().min(1),
  size: z.number().int().nonnegative(),
  position: z.number().int().nonnegative()
});

const updatePostSchema = z.object({
  title: z.string().min(2).max(100).optional(),
  body: z.string().min(5).max(5000).optional(),
  imageUrl: z.string().startsWith("/uploads/posts/").nullable().optional(),
  attachments: z.array(attachmentSchema).max(maxPostAttachments).optional(),
  isQuestion: z.boolean().optional(),
  status: z.enum(["ACTIVE", "HIDDEN", "DELETED"]).optional()
});

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const { id } = params;
  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: { include: { team: true } },
      board: true,
      team: true,
      game: { include: { homeTeam: true, awayTeam: true } },
      attachments: { orderBy: { position: "asc" } },
      comments: {
        where: { status: "ACTIVE", parentId: null },
        include: {
          author: { include: { team: true } },
          replies: { where: { status: "ACTIVE" }, include: { author: { include: { team: true } } }, orderBy: { createdAt: "asc" } }
        },
        orderBy: { createdAt: "asc" }
      },
      reactions: true
    }
  });

  if (!post || post.status !== "ACTIVE") {
    return NextResponse.json({ error: "게시글을 찾을 수 없습니다." }, { status: 404 });
  }

  return NextResponse.json({ post });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { id } = params;
  const input = updatePostSchema.parse(await request.json());
  const post = await prisma.post.findUniqueOrThrow({ where: { id } });
  const canModerate = session.user.role === "ADMIN";

  if (post.authorId !== session.user.id && !canModerate) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  const { attachments, ...postInput } = input;
  const updated = await prisma.$transaction(async (tx) => {
    const nextPost = await tx.post.update({
      where: { id },
      data: {
        ...postInput,
        imageUrl: attachments?.length ? null : postInput.imageUrl
      }
    });

    if (attachments) {
      await tx.postAttachment.deleteMany({ where: { postId: id } });
      if (attachments.length) {
        await tx.postAttachment.createMany({
          data: attachments.map((attachment, index) => ({
            ...attachment,
            postId: id,
            position: index
          }))
        });
      }
    }

    return nextPost;
  });

  return NextResponse.json({ post: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { id } = params;
  const post = await prisma.post.findUniqueOrThrow({ where: { id } });
  if (post.authorId !== session.user.id && session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  await prisma.post.update({ where: { id }, data: { status: "DELETED" } });
  return NextResponse.json({ ok: true });
}
