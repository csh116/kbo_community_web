import { describe, expect, it } from "vitest";
import {
  dedupeAndSortArticles,
  getBaseballNewsWithCacheFallback,
  parseGoogleNewsRss,
  type BaseballNewsInput
} from "@/lib/baseball-news";

describe("baseball news", () => {
  it("parses Google News RSS article fields", () => {
    const xml = `
      <rss>
        <channel>
          <item>
            <title><![CDATA[KBO 개막전 소식 - 스포츠신문]]></title>
            <link>https://news.google.com/rss/articles/abc?hl=ko&amp;gl=KR</link>
            <source url="https://example.com">스포츠신문</source>
            <pubDate>Mon, 08 Jun 2026 09:15:00 GMT</pubDate>
          </item>
        </channel>
      </rss>
    `;

    expect(parseGoogleNewsRss(xml)).toEqual([
      expect.objectContaining({
        externalId: "google-news:https://news.google.com/rss/articles/abc?hl=ko&gl=KR",
        title: "KBO 개막전 소식 - 스포츠신문",
        url: "https://news.google.com/rss/articles/abc?hl=ko&gl=KR",
        source: "스포츠신문",
        publishedAt: new Date("2026-06-08T09:15:00.000Z")
      })
    ]);
  });

  it("deduplicates by URL and title, then sorts newest first", () => {
    const articles: BaseballNewsInput[] = [
      {
        externalId: "1",
        title: "오래된 기사",
        url: "https://example.com/old",
        source: "A",
        publishedAt: new Date("2026-06-07T00:00:00.000Z")
      },
      {
        externalId: "2",
        title: "새 기사",
        url: "https://example.com/new",
        source: "B",
        publishedAt: new Date("2026-06-08T00:00:00.000Z")
      },
      {
        externalId: "3",
        title: "새 기사",
        url: "https://example.com/new-title-copy",
        source: "C",
        publishedAt: new Date("2026-06-09T00:00:00.000Z")
      },
      {
        externalId: "4",
        title: "URL 중복",
        url: "https://example.com/old",
        source: "D",
        publishedAt: new Date("2026-06-10T00:00:00.000Z")
      }
    ];

    expect(dedupeAndSortArticles(articles).map((article) => article.title)).toEqual(["새 기사", "오래된 기사"]);
  });

  it("falls back to cached articles when RSS refresh fails", async () => {
    const cachedArticles = [
      {
        id: "cached-1",
        title: "캐시된 야구 기사",
        url: "https://example.com/cached",
        source: "캐시신문",
        publishedAt: "2026-06-08T00:00:00.000Z"
      }
    ];

    const articles = await getBaseballNewsWithCacheFallback(
      {
        source: "failing-provider",
        async getArticles() {
          throw new Error("upstream failed");
        }
      },
      {
        async upsertArticle() {
          throw new Error("should not upsert");
        },
        async findLatestArticles() {
          return cachedArticles;
        }
      }
    );

    expect(articles).toEqual(cachedArticles);
  });
});
