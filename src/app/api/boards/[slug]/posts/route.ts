import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getDisplayName } from "@/lib/community";

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  const { slug } = params;
  const searchParams = request.nextUrl.searchParams;
  const query = searchParams.get("q") ?? "";

  const posts = await prisma.post.findMany({
    where: {
      status: "ACTIVE",
      board: { slug },
      ...(query
        ? {
            OR: [
              { title: { contains: query } },
              { body: { contains: query } }
            ]
          }
        : {})
    },
    include: {
      author: { include: { team: true } },
      board: true,
      team: true,
      attachments: { orderBy: { position: "asc" } },
      _count: { select: { comments: true, reactions: true } }
    },
    orderBy: { createdAt: "desc" },
    take: 50
  });

  return NextResponse.json({
    posts: posts.map((post) => ({
      ...post,
      authorName: getDisplayName({
        isAnonymous: post.isAnonymous,
        nickname: post.author.nickname,
        role: post.author.role
      })
    }))
  });
}
