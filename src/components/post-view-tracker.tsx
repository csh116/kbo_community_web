"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function PostViewTracker({ postId }: { postId: string }) {
  const router = useRouter();

  useEffect(() => {
    const key = `post-viewed:${postId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");

    fetch(`/api/posts/${postId}/views`, { method: "POST" })
      .then((response) => {
        if (response.ok) router.refresh();
      })
      .catch(() => {
        sessionStorage.removeItem(key);
      });
  }, [postId, router]);

  return null;
}
