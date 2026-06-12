import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const reviewSchema = z.object({
  status: z.enum(["REVIEWED", "DISMISSED", "ACTIONED"]),
  action: z.string().optional(),
  note: z.string().optional()
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const { id } = params;
  const input = reviewSchema.parse(await request.json());
  const report = await prisma.report.update({
    where: { id },
    data: { status: input.status, reviewedAt: new Date() }
  });

  if (input.action) {
    await prisma.adminAction.create({
      data: {
        adminId: session.user.id,
        target: report.postId ?? report.commentId ?? report.id,
        action: input.action,
        note: input.note
      }
    });
  }

  return NextResponse.json({ report });
}
