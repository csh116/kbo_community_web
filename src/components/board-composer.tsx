"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { WriteForm } from "@/components/write-form";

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

export function BoardComposer({ board }: { board: Board }) {
  const [expanded, setExpanded] = useState(false);

  if (expanded) {
    return (
      <section className="board-composer expanded" aria-label="게시글 작성">
        <WriteForm board={board} />
      </section>
    );
  }

  return (
    <button className="board-composer-trigger" type="button" onClick={() => setExpanded(true)}>
      <span>새 글을 작성해주세요!</span>
      <Pencil size={22} aria-hidden="true" />
    </button>
  );
}
