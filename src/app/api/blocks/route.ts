import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

const blockSchema = z.object({
  blockedId: z.string()
});

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const input = blockSchema.parse(await request.json());
  if (input.blockedId === session.user.id) {
    return NextResponse.json({ error: "자기 자신은 차단할 수 없습니다." }, { status: 400 });
  }

  const block = await prisma.block.upsert({
    where: { blockerId_blockedId: { blockerId: session.user.id, blockedId: input.blockedId } },
    update: {},
    create: { blockerId: session.user.id, blockedId: input.blockedId }
  });

  return NextResponse.json({ block }, { status: 201 });
}
