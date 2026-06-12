import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sortCommunityBoards } from "@/lib/boards";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  const boards = await prisma.board.findMany({
    where: {
      OR: [{ slug: "free" }, { teamId: { not: null } }]
    },
    include: {
      team: {
        include: {
          _count: { select: { users: true } }
        }
      },
      _count: { select: { posts: true } }
    }
  });

  return NextResponse.json({ boards: sortCommunityBoards(boards, session?.user?.teamSlug) });
}
