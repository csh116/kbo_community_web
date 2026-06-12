import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";

const signupSchema = z.object({
  email: z.string().email("올바른 이메일을 입력해 주세요."),
  password: z.string().min(8, "비밀번호는 8자 이상이어야 합니다."),
  nickname: z.string().min(2, "닉네임은 2자 이상이어야 합니다.").max(20, "닉네임은 20자 이하로 입력해 주세요."),
  phone: z
    .string()
    .transform((value) => value.replace(/\D/g, ""))
    .refine((value) => /^01\d{8,9}$/.test(value), "휴대폰 번호를 정확히 입력해 주세요."),
  teamSlug: z.string().min(1, "응원팀을 선택해 주세요.")
});

export async function POST(request: NextRequest) {
  const parsed = signupSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "가입 정보를 확인해 주세요." }, { status: 400 });
  }

  const input = parsed.data;
  const team = await prisma.team.findUnique({ where: { slug: input.teamSlug } });
  if (!team) return NextResponse.json({ error: "응원팀을 선택해 주세요." }, { status: 400 });

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: input.email }, { nickname: input.nickname }, { phone: input.phone }] }
  });

  if (existing) {
    return NextResponse.json({ error: "이미 사용 중인 이메일, 닉네임 또는 휴대폰 번호입니다." }, { status: 409 });
  }

  const user = await prisma.user.create({
    data: {
      email: input.email,
      phone: input.phone,
      nickname: input.nickname,
      passwordHash: await bcrypt.hash(input.password, 10),
      teamId: team.id
    }
  });

  return NextResponse.json({ user: { id: user.id, email: user.email, nickname: user.nickname } }, { status: 201 });
}
