"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Film, Hash, ImagePlus, Paperclip, Pencil, X } from "lucide-react";
import { maxImageUploadBytes, maxPostAttachments, maxVideoUploadBytes, type PostAttachmentInput } from "@/lib/post-attachments";

type Board = {
  slug: string;
  name: string;
  allowAnonymous: boolean;
  team?: {
    slug: string;
    name: string;
    shortName: string;
  } | null;
};

type ExistingAttachment = PostAttachmentInput & {
  id?: string;
};

type ExistingPost = {
  id: string;
  title: string;
  body: string;
  isQuestion?: boolean;
  imageUrl?: string | null;
  attachments?: ExistingAttachment[];
};

type AttachmentDraft = {
  key: string;
  previewUrl: string;
  file?: File;
  attachment?: ExistingAttachment;
  mediaType: "IMAGE" | "VIDEO";
  fileName: string;
};

type WriteFormProps =
  | { mode?: "create"; board: Board; post?: never }
  | { mode: "edit"; board: Board; post: ExistingPost };

const allowedFileTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"]);

function getMediaType(file: File): "IMAGE" | "VIDEO" | null {
  if (file.type.startsWith("image/")) return "IMAGE";
  if (file.type === "video/mp4" || file.type === "video/webm") return "VIDEO";
  return null;
}

function getInitialAttachments(post?: ExistingPost): AttachmentDraft[] {
  if (post?.attachments?.length) {
    return post.attachments
      .slice()
      .sort((a, b) => a.position - b.position)
      .map((attachment) => ({
        key: attachment.id ?? attachment.url,
        previewUrl: attachment.url,
        attachment,
        mediaType: attachment.mediaType,
        fileName: attachment.fileName
      }));
  }

  if (post?.imageUrl) {
    return [{
      key: post.imageUrl,
      previewUrl: post.imageUrl,
      attachment: {
        url: post.imageUrl,
        mediaType: "IMAGE",
        mimeType: "image/*",
        fileName: "기존 이미지",
        size: 0,
        position: 0
      },
      mediaType: "IMAGE",
      fileName: "기존 이미지"
    }];
  }

  return [];
}

export function WriteForm({ mode = "create", board, post }: WriteFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentDraft[]>(() => getInitialAttachments(post));
  const editPost = mode === "edit" ? post : undefined;
  const isEdit = Boolean(editPost);

  function addFiles(fileList?: FileList | null) {
    if (!fileList?.length) return;

    const files = Array.from(fileList);
    if (attachments.length + files.length > maxPostAttachments) {
      setError(`첨부파일은 최대 ${maxPostAttachments}개까지 선택할 수 있습니다.`);
      return;
    }

    const nextAttachments: AttachmentDraft[] = [];
    for (const file of files) {
      const mediaType = getMediaType(file);
      if (!mediaType || !allowedFileTypes.has(file.type)) {
        setError("이미지 또는 MP4/WebM 동영상만 업로드할 수 있습니다.");
        return;
      }

      const maxBytes = mediaType === "IMAGE" ? maxImageUploadBytes : maxVideoUploadBytes;
      if (file.size > maxBytes) {
        const limitMb = Math.floor(maxBytes / 1024 / 1024);
        setError(`${file.name} 파일은 ${limitMb}MB 이하만 업로드할 수 있습니다.`);
        return;
      }

      nextAttachments.push({
        key: `${file.name}-${file.lastModified}-${crypto.randomUUID()}`,
        previewUrl: URL.createObjectURL(file),
        file,
        mediaType,
        fileName: file.name
      });
    }

    setError("");
    setAttachments((current) => [...current, ...nextAttachments]);
  }

  function removeAttachment(key: string) {
    setAttachments((current) => {
      const target = current.find((attachment) => attachment.key === key);
      if (target?.file) URL.revokeObjectURL(target.previewUrl);
      return current.filter((attachment) => attachment.key !== key);
    });
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function uploadNewAttachments() {
    const newAttachments = attachments.filter((attachment) => attachment.file);
    if (!newAttachments.length) return [];

    const formData = new FormData();
    for (const attachment of newAttachments) {
      if (attachment.file) formData.append("files", attachment.file);
    }

    const response = await fetch("/api/uploads/posts", {
      method: "POST",
      body: formData
    });
    const payload = await response.json();
    if (!response.ok) {
      throw new Error(payload.error ?? "첨부파일 업로드에 실패했습니다.");
    }
    return payload.attachments as PostAttachmentInput[];
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const form = new FormData(event.currentTarget);
      const uploadedAttachments = await uploadNewAttachments();
      let uploadIndex = 0;
      const nextAttachments = attachments.map((attachment, index) => {
        const nextAttachment = attachment.file ? uploadedAttachments[uploadIndex++] : attachment.attachment;
        if (!nextAttachment) throw new Error("첨부파일 처리에 실패했습니다.");
        return { ...nextAttachment, position: index };
      });

      const response = await fetch(editPost ? `/api/posts/${editPost.id}` : "/api/posts", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: form.get("title"),
          body: form.get("body"),
          isQuestion: form.get("isQuestion") === "on",
          ...(!isEdit ? { boardSlug: board.slug, isAnonymous: form.get("isAnonymous") === "on" } : {}),
          imageUrl: null,
          attachments: nextAttachments
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error ?? "게시글 저장에 실패했습니다.");
      }

      router.push(`/posts/${editPost ? editPost.id : payload.post.id}`);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "게시글 저장에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="everytime-write-form" onSubmit={onSubmit}>
      <input type="hidden" name="boardSlug" value={board.slug} />

      <div className="everytime-title-field">
        <input
          id="title"
          name="title"
          required
          minLength={2}
          maxLength={100}
          defaultValue={post?.title ?? ""}
          placeholder="글 제목"
        />
      </div>

      <div className="write-rule-box">
        <p>
          야구 팬들이 기분 좋게 참여할 수 있는 커뮤니티를 만들기 위해 이용규칙을 운영하고 있습니다.
          일반 게시물이 삭제되고 서비스 이용이 제한될 수 있습니다.
        </p>
        <p>
          정치/사회 갈등 조장, 홍보 및 판매, 불법촬영물 유통, 특정 팀/선수/이용자에 대한 과도한 비방은 금지됩니다.
          경기와 커뮤니티 주제에 맞는 글을 작성해 주세요.
        </p>
      </div>

      <div className="everytime-body-field">
        <textarea
          id="body"
          name="body"
          required
          minLength={5}
          maxLength={5000}
          defaultValue={post?.body ?? ""}
          placeholder="내용을 입력하세요."
        />
      </div>

      {attachments.length ? (
        <div className="write-attachment-list">
          {attachments.map((attachment) => (
            <div className="write-attachment-item" key={attachment.key}>
              <div className="write-attachment-preview">
                {attachment.mediaType === "IMAGE" ? (
                  <div className="write-image-thumb" style={{ backgroundImage: `url(${attachment.previewUrl})` }} />
                ) : (
                  <video src={attachment.previewUrl} muted preload="metadata" />
                )}
              </div>
              <span>
                {attachment.mediaType === "VIDEO" ? <Film size={15} aria-hidden="true" /> : <ImagePlus size={15} aria-hidden="true" />}
                {attachment.fileName}
              </span>
              <button type="button" aria-label="첨부파일 제거" onClick={() => removeAttachment(attachment.key)}>
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="everytime-write-footer">
        <div className="write-tool-group">
          <button type="button" className="write-icon-button" aria-label="태그">
            <Hash size={24} />
          </button>
          <button type="button" className="write-icon-button" aria-label="이미지 또는 동영상 첨부" onClick={() => fileInputRef.current?.click()}>
            <Paperclip size={23} />
          </button>
          <input
            ref={fileInputRef}
            className="sr-only"
            type="file"
            accept="image/*,video/mp4,video/webm"
            multiple
            onChange={(event) => addFiles(event.target.files)}
          />
        </div>

        <div className="write-option-group">
          <label>
            <input name="isQuestion" type="checkbox" defaultChecked={post?.isQuestion ?? false} />
            질문
          </label>
          {!isEdit && board.allowAnonymous ? (
            <label>
              <input name="isAnonymous" type="checkbox" />
              익명
            </label>
          ) : null}
          <button className="write-submit-button" type="submit" disabled={loading} aria-label={isEdit ? "수정하기" : "게시하기"}>
            {loading ? <ImagePlus size={24} /> : <Pencil size={25} />}
          </button>
        </div>
      </div>

      {error ? <p className="write-error">{error}</p> : null}
    </form>
  );
}
