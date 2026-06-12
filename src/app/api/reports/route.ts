import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { getReportDrivenStatus } from "@/lib/community";
import { prisma } from "@/lib/db";

const reportSchema = z.object({
  reason: z.string().min(2).max(300),
  postId: z.string().optional(),
  commentId: z.string().optional()
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const input = reportSchema.parse(await request.json());
  if (!input.postId && !input.commentId) {
    return NextResponse.json({ error: "신고 대상이 필요합니다." }, { status: 400 });
  }

  const report = await prisma.report.create({
    data: {
      reason: input.reason,
      reporterId: session.user.id,
      postId: input.postId,
      commentId: input.commentId
    }
  });

  if (input.postId) {
    const count = await prisma.report.count({ where: { postId: input.postId, status: "OPEN" } });
    const post = await prisma.post.findUniqueOrThrow({ where: { id: input.postId } });
    await prisma.post.update({
      where: { id: input.postId },
      data: { status: getReportDrivenStatus(count, post.status) }
    });
  }

  return NextResponse.json({ report }, { status: 201 });
}
