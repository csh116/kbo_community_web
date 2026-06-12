import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "관리자 권한이 필요합니다." }, { status: 403 });
  }

  const reports = await prisma.report.findMany({
    include: {
      reporter: true,
      post: true,
      comment: true
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return NextResponse.json({ reports });
}
