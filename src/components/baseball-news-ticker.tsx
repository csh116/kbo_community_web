"use client";

import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Newspaper } from "lucide-react";
import type { BaseballNewsArticle } from "@/lib/baseball-news";

type BaseballNewsResponse = {
  articles: BaseballNewsArticle[];
};

const copy = {
  title: "인기 야구 기사",
  empty: "표시할 야구 기사가 아직 없습니다.",
  sourceFallback: "뉴스",
  updated: "업데이트"
};

function formatPublishedAt(value: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(date);
}

export function BaseballNewsTicker({ articles: initialArticles }: { articles: BaseballNewsArticle[] }) {
  const [articles, setArticles] = useState(initialArticles);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setArticles(initialArticles);
    setActiveIndex(0);
  }, [initialArticles]);

  useEffect(() => {
    if (articles.length <= 1) return;

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % articles.length);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [articles.length]);

  useEffect(() => {
    const refreshId = window.setInterval(async () => {
      try {
        const response = await fetch("/api/news/baseball", { cache: "no-store" });
        if (!response.ok) return;

        const data = (await response.json()) as BaseballNewsResponse;
        setArticles(data.articles);
        setActiveIndex((current) => (data.articles.length ? current % data.articles.length : 0));
      } catch {
        // Keep the currently rendered article list if background refresh fails.
      }
    }, 60000);

    return () => window.clearInterval(refreshId);
  }, []);

  const activeArticle = articles[activeIndex];
  const publishedAt = useMemo(
    () => formatPublishedAt(activeArticle?.publishedAt ?? null),
    [activeArticle?.publishedAt]
  );

  return (
    <section className="baseball-news-ticker" aria-label={copy.title}>
      <div className="news-ticker-label">
        <Newspaper size={16} aria-hidden="true" />
        <strong>{copy.title}</strong>
      </div>

      {activeArticle ? (
        <a
          className="news-ticker-item"
          href={activeArticle.url}
          key={activeArticle.id}
          rel="noopener noreferrer"
          target="_blank"
        >
          <span className="news-ticker-source">{activeArticle.source || copy.sourceFallback}</span>
          <span className="news-ticker-title">{activeArticle.title}</span>
          {publishedAt ? <time>{publishedAt}</time> : null}
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      ) : (
        <div className="news-ticker-empty">{copy.empty}</div>
      )}
    </section>
  );
}
