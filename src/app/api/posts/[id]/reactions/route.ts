import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const reactionSchema = z.object({
  type: z.enum(["UP", "DOWN"])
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
  const input = reactionSchema.parse(await request.json());

  const reaction = await prisma.reaction.upsert({
    where: { userId_postId: { userId: session.user.id, postId: id } },
    update: { type: input.type },
    create: { type: input.type, userId: session.user.id, postId: id }
  });

  return NextResponse.json({ reaction });
}
