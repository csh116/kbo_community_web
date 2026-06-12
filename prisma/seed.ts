import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const KBO_EMBLEM_BASE =
  "https://6ptotvmi5753.edge.naverncp.com/KBO_IMAGE/emblem/regular/fixed";

const teams = [
  ["lg", "LG 트윈스", "LG", "#C30452", "emblem_LG.png"],
  ["doosan", "두산 베어스", "두산", "#131230", "emblem_OB.png"],
  ["kiwoom", "키움 히어로즈", "키움", "#820024", "emblem_WO.png"],
  ["ssg", "SSG 랜더스", "SSG", "#CE0E2D", "emblem_SK.png"],
  ["hanwha", "한화 이글스", "한화", "#F37321", "emblem_HH.png"],
  ["samsung", "삼성 라이온즈", "삼성", "#074CA1", "emblem_SS.png"],
  ["kia", "KIA 타이거즈", "KIA", "#EA0029", "emblem_HT.png"],
  ["nc", "NC 다이노스", "NC", "#315288", "emblem_NC.png"],
  ["lotte", "롯데 자이언츠", "롯데", "#041E42", "emblem_LT.png"],
  ["kt", "KT 위즈", "KT", "#000000", "emblem_KT.png"]
] as const;

async function main() {
  const teamsBySlug: Record<string, { id: string }> = {};

  for (const [slug, name, shortName, color, emblemFile] of teams) {
    const team = await prisma.team.upsert({
      where: { slug },
      update: {
        name,
        shortName,
        color,
        emblemUrl: `${KBO_EMBLEM_BASE}/${emblemFile}`
      },
      create: {
        slug,
        name,
        shortName,
        color,
        emblemUrl: `${KBO_EMBLEM_BASE}/${emblemFile}`
      }
    });
    teamsBySlug[slug] = team;
  }

  const free = await prisma.board.upsert({
    where: { slug: "free" },
    update: {
      name: "자유게시판",
      description: "KBO 팬들과 자유롭게 이야기해요.",
      allowAnonymous: true,
      isTeamBoard: false,
      teamId: null
    },
    create: {
      slug: "free",
      name: "자유게시판",
      description: "KBO 팬들과 자유롭게 이야기해요.",
      allowAnonymous: true,
      isTeamBoard: false
    }
  });

  for (const [slug, name, shortName] of teams) {
    await prisma.board.upsert({
      where: { slug: `team-${slug}` },
      update: {
        name: `${shortName} 게시판`,
        description: `${name} 이야기를 나누는 게시판입니다.`,
        allowAnonymous: true,
        isTeamBoard: true,
        teamId: teamsBySlug[slug].id
      },
      create: {
        slug: `team-${slug}`,
        name: `${shortName} 게시판`,
        description: `${name} 이야기를 나누는 게시판입니다.`,
        allowAnonymous: true,
        isTeamBoard: true,
        teamId: teamsBySlug[slug].id
      }
    });
  }

  const lgBoard = await prisma.board.findUniqueOrThrow({ where: { slug: "team-lg" } });
  const lg = teamsBySlug.lg;

  const admin = await prisma.user.upsert({
    where: { email: "admin@kbo.local" },
    update: { phone: "01000000000", nickname: "운영자", teamId: lg.id },
    create: {
      email: "admin@kbo.local",
      phone: "01000000000",
      nickname: "운영자",
      passwordHash: await bcrypt.hash("admin1234!", 10),
      role: "ADMIN",
      teamId: lg.id
    }
  });

  const user = await prisma.user.upsert({
    where: { email: "fan@kbo.local" },
    update: { phone: "01011112222", nickname: "야구팬", teamId: lg.id },
    create: {
      email: "fan@kbo.local",
      phone: "01011112222",
      nickname: "야구팬",
      passwordHash: await bcrypt.hash("fan1234!", 10),
      teamId: lg.id
    }
  });

  const samplePosts = [
    {
      title: "LG 게시판 첫 글",
      body: "팀별 게시판 흐름을 확인하기 위한 샘플 글입니다.",
      boardId: lgBoard.id,
      teamId: lg.id,
      authorId: user.id,
      isAnonymous: false
    },
    {
      title: "야구팬보드 기본 기능 준비 완료",
      body: "신고, 차단, 인기글, 경기 일정까지 포함한 초기 커뮤니티 버전입니다.",
      boardId: free.id,
      authorId: admin.id,
      teamId: lg.id,
      isAnonymous: false
    }
  ];

  for (const post of samplePosts) {
    const exists = await prisma.post.findFirst({
      where: { title: post.title, authorId: post.authorId }
    });

    if (!exists) {
      await prisma.post.create({ data: post });
    }
  }

  const games = [
    {
      externalId: "sample-2026-06-06-lg-doosan",
      startsAt: new Date("2026-06-06T18:30:00+09:00"),
      stadium: "잠실야구장",
      homeTeamId: teamsBySlug.lg.id,
      awayTeamId: teamsBySlug.doosan.id,
      source: "manual"
    },
    {
      externalId: "sample-2026-06-06-kia-samsung",
      startsAt: new Date("2026-06-06T17:00:00+09:00"),
      stadium: "광주-KIA 챔피언스 필드",
      homeTeamId: teamsBySlug.kia.id,
      awayTeamId: teamsBySlug.samsung.id,
      source: "manual"
    }
  ];

  for (const game of games) {
    await prisma.game.upsert({
      where: { externalId: game.externalId },
      update: game,
      create: game
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
