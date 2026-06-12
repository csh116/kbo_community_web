import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { allowedUploadTypes, maxPostAttachments } from "@/lib/post-attachments";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const formData = await request.formData();
  const files = formData.getAll("files").filter((file): file is File => file instanceof File);
  const legacyFile = formData.get("file");
  if (!files.length && legacyFile instanceof File) files.push(legacyFile);

  if (!files.length) {
    return NextResponse.json({ error: "첨부할 파일이 필요합니다." }, { status: 400 });
  }
  if (files.length > maxPostAttachments) {
    return NextResponse.json({ error: `첨부파일은 최대 ${maxPostAttachments}개까지 업로드할 수 있습니다.` }, { status: 400 });
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "posts");
  await mkdir(uploadDir, { recursive: true });

  const attachments = [];

  for (const [position, file] of files.entries()) {
    const uploadType = allowedUploadTypes.get(file.type);
    if (!uploadType) {
      return NextResponse.json({ error: "이미지 또는 MP4/WebM 동영상만 업로드할 수 있습니다." }, { status: 400 });
    }
    if (file.size > uploadType.maxBytes) {
      const limitMb = Math.floor(uploadType.maxBytes / 1024 / 1024);
      return NextResponse.json({ error: `${file.name} 파일은 ${limitMb}MB 이하만 업로드할 수 있습니다.` }, { status: 400 });
    }

    const storedFileName = `${randomUUID()}.${uploadType.extension}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(uploadDir, storedFileName), bytes);

    attachments.push({
      url: `/uploads/posts/${storedFileName}`,
      mediaType: uploadType.mediaType,
      mimeType: file.type,
      fileName: file.name || storedFileName,
      size: file.size,
      position
    });
  }

  return NextResponse.json({ attachments }, { status: 201 });
}
