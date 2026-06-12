import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { containsBannedWord } from "@/lib/community";
import { prisma } from "@/lib/db";
import { getTeamBoardPostGameSnapshot } from "@/lib/post-game-snapshot";
import { maxPostAttachments } from "@/lib/post-attachments";

const attachmentSchema = z.object({
  url: z.string().startsWith("/uploads/posts/"),
  mediaType: z.enum(["IMAGE", "VIDEO"]),
  mimeType: z.string().min(1),
  fileName: z.string().min(1),
  size: z.number().int().nonnegative(),
  position: z.number().int().nonnegative()
});

const createPostSchema = z.object({
  title: z.string().min(2).max(100),
  body: z.string().min(5).max(5000),
  boardSlug: z.string().min(1),
  gameId: z.string().optional(),
  imageUrl: z.string().startsWith("/uploads/posts/").nullable().optional(),
  attachments: z.array(attachmentSchema).max(maxPostAttachments).optional(),
  isAnonymous: z.boolean().default(false),
  isQuestion: z.boolean().default(false)
});

const bannedWords = ["욕설샘플", "비방샘플"];

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const input = createPostSchema.parse(await request.json());
  if (containsBannedWord(`${input.title} ${input.body}`, bannedWords)) {
    return NextResponse.json({ error: "운영 정책상 작성할 수 없는 표현이 포함되어 있습니다." }, { status: 400 });
  }

  const board = await prisma.board.findUniqueOrThrow({
    where: { slug: input.boardSlug }
  });
  const author = await prisma.user.findUniqueOrThrow({
    where: { id: session.user.id },
    select: { teamId: true }
  });

  const attachments = (input.attachments ?? []).map((attachment, index) => ({
    ...attachment,
    position: index
  }));
  const gameSnapshot = board.isTeamBoard
    ? await getTeamBoardPostGameSnapshot(board.teamId)
    : null;

  const post = await prisma.post.create({
    data: {
      title: input.title,
      body: input.body,
      imageUrl: input.attachments?.length ? null : input.imageUrl,
      isAnonymous: board.allowAnonymous ? input.isAnonymous : false,
      isQuestion: input.isQuestion,
      authorId: session.user.id,
      boardId: board.id,
      teamId: author.teamId,
      gameId: gameSnapshot?.gameId ?? input.gameId,
      gameSnapshotTakenAt: gameSnapshot?.gameSnapshotTakenAt,
      gameSnapshotStatus: gameSnapshot?.gameSnapshotStatus,
      gameSnapshotInningLabel: gameSnapshot?.gameSnapshotInningLabel,
      gameSnapshotAwayScore: gameSnapshot?.gameSnapshotAwayScore,
      gameSnapshotHomeScore: gameSnapshot?.gameSnapshotHomeScore,
      attachments: attachments.length ? { create: attachments } : undefined
    },
    include: {
      attachments: { orderBy: { position: "asc" } }
    }
  });

  return NextResponse.json({ post }, { status: 201 });
}
