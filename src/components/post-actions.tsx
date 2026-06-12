"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Flag, MessageCircle, ThumbsDown, ThumbsUp } from "lucide-react";

export function PostActions({ postId, authorId }: { postId: string; authorId: string }) {
  const router = useRouter();
  const [error, setError] = useState("");

  async function react(type: "UP" | "DOWN") {
    const response = await fetch(`/api/posts/${postId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type })
    });
    if (!response.ok) setError("로그인이 필요한 기능입니다.");
    router.refresh();
  }

  async function comment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body: form.get("body"), isAnonymous: form.get("isAnonymous") === "on" })
    });
    if (!response.ok) {
      setError("댓글 작성에 실패했습니다.");
      return;
    }
    event.currentTarget.reset();
    router.refresh();
  }

  async function report() {
    const reason = window.prompt("신고 사유를 입력해 주세요.");
    if (!reason) return;
    const response = await fetch("/api/reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId, reason })
    });
    if (!response.ok) setError("신고 접수에 실패했습니다.");
    else setError("신고가 접수되었습니다.");
  }

  async function blockAuthor() {
    const confirmed = window.confirm("이 작성자를 차단할까요?");
    if (!confirmed) return;
    const response = await fetch("/api/blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blockedId: authorId })
    });
    if (!response.ok) setError("차단 처리에 실패했습니다.");
    else setError("작성자를 차단했습니다.");
  }

  return (
    <div className="grid">
      <div className="meta">
        <button className="button" type="button" onClick={() => react("UP")}><ThumbsUp size={17} /> 추천</button>
        <button className="button" type="button" onClick={() => react("DOWN")}><ThumbsDown size={17} /> 비추천</button>
        <button className="button" type="button" onClick={report}><Flag size={17} /> 신고</button>
        <button className="button" type="button" onClick={blockAuthor}><Ban size={17} /> 차단</button>
      </div>
      <form className="form section" onSubmit={comment}>
        <div className="field">
          <label htmlFor="comment-body"><MessageCircle size={14} /> 댓글</label>
          <textarea id="comment-body" name="body" required minLength={1} maxLength={1000} />
        </div>
        <label className="meta" style={{ alignItems: "center" }}>
          <input type="checkbox" name="isAnonymous" />
          익명 댓글
        </label>
        {error ? <p style={{ color: error.includes("접수") || error.includes("차단했습니다") ? "var(--success)" : "var(--brand)", margin: 0 }}>{error}</p> : null}
        <button className="button primary" type="submit">댓글 작성</button>
      </form>
    </div>
  );
}
