"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";

export function PostOwnerMenu({ postId, boardSlug }: { postId: string; boardSlug: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function deletePost() {
    const confirmed = window.confirm("게시글을 삭제할까요?");
    if (!confirmed) return;

    setDeleting(true);
    const response = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
    setDeleting(false);

    if (!response.ok) {
      window.alert("게시글 삭제에 실패했습니다.");
      return;
    }

    router.push(`/boards/${boardSlug}`);
    router.refresh();
  }

  return (
    <div className="owner-menu">
      <button
        className="icon-button"
        type="button"
        aria-label="게시글 관리"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <MoreHorizontal size={18} />
      </button>
      {open ? (
        <div className="owner-menu-panel">
          <Link className="owner-menu-item" href={`/posts/${postId}/edit`}>
            <Pencil size={15} /> 수정하기
          </Link>
          <button className="owner-menu-item danger" type="button" onClick={deletePost} disabled={deleting}>
            <Trash2 size={15} /> {deleting ? "삭제 중" : "삭제하기"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
