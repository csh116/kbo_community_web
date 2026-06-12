import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { containsBannedWord } from "@/lib/community";
import { prisma } from "@/lib/db";

const createCommentSchema = z.object({
  body: z.string().min(1).max(1000),
  parentId: z.string().optional(),
  isAnonymous: z.boolean().default(false)
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const { id } = params;
  const input = createCommentSchema.parse(await request.json());
  if (containsBannedWord(input.body, ["욕설샘플", "비방샘플"])) {
    return NextResponse.json({ error: "운영 정책상 작성할 수 없는 표현이 포함되어 있습니다." }, { status: 400 });
  }

  const comment = await prisma.comment.create({
    data: {
      body: input.body,
      parentId: input.parentId,
      isAnonymous: input.isAnonymous,
      postId: id,
      authorId: session.user.id
    }
  });

  return NextResponse.json({ comment }, { status: 201 });
}
