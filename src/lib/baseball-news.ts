import { prisma } from "@/lib/db";

export type BaseballNewsArticle = {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: string | null;
};

export type BaseballNewsInput = {
  externalId: string;
  title: string;
  url: string;
  source: string;
  publishedAt: Date | null;
};

export interface BaseballNewsProvider {
  source: string;
  getArticles(): Promise<BaseballNewsInput[]>;
}

type NewsCache = {
  upsertArticle(article: BaseballNewsInput, fetchedAt: Date): Promise<void>;
  findLatestArticles(take: number): Promise<BaseballNewsArticle[]>;
};

const RSS_KEYWORDS = ["KBO", "프로야구", "한국프로야구", "야구"];
const MAX_ARTICLES = 24;
const RSS_REVALIDATE_SECONDS = 300;

function decodeHtml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([a-fA-F0-9]+);/g, (_, code) => String.fromCharCode(parseInt(code, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function stripTags(value: string) {
  return decodeHtml(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function getFirstTagValue(xml: string, tagName: string) {
  const match = xml.match(new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  return match ? stripTags(match[1]) : "";
}

function getSourceValue(itemXml: string) {
  const source = getFirstTagValue(itemXml, "source");
  if (source) return source;

  const title = getFirstTagValue(itemXml, "title");
  const titleSourceMatch = title.match(/\s+-\s+([^-]+)$/);
  return titleSourceMatch?.[1]?.trim() || "Google News";
}

function normalizeArticleUrl(url: string) {
  return decodeHtml(url).trim();
}

function buildExternalId(url: string) {
  return `google-news:${url}`;
}

function parsePublishedAt(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseGoogleNewsRss(xml: string): BaseballNewsInput[] {
  const articles: BaseballNewsInput[] = [];
  const itemPattern = /<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi;

  for (const match of xml.matchAll(itemPattern)) {
    const itemXml = match[1];
    const title = getFirstTagValue(itemXml, "title");
    const url = normalizeArticleUrl(getFirstTagValue(itemXml, "link"));
    if (!title || !url) continue;

    articles.push({
      externalId: buildExternalId(url),
      title,
      url,
      source: getSourceValue(itemXml),
      publishedAt: parsePublishedAt(getFirstTagValue(itemXml, "pubDate"))
    });
  }

  return articles;
}

export function dedupeAndSortArticles(articles: BaseballNewsInput[]) {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const deduped: BaseballNewsInput[] = [];

  for (const article of articles) {
    const urlKey = article.url.toLowerCase();
    const titleKey = article.title.replace(/\s+/g, " ").trim().toLowerCase();
    if (seenUrls.has(urlKey) || seenTitles.has(titleKey)) continue;

    seenUrls.add(urlKey);
    seenTitles.add(titleKey);
    deduped.push(article);
  }

  return deduped.sort((a, b) => {
    const bTime = b.publishedAt?.getTime() ?? 0;
    const aTime = a.publishedAt?.getTime() ?? 0;
    return bTime - aTime || a.title.localeCompare(b.title, "ko");
  });
}

export class GoogleNewsBaseballProvider implements BaseballNewsProvider {
  source = "google-news-rss";

  async getArticles() {
    const feeds = await Promise.all(
      RSS_KEYWORDS.map(async (keyword) => {
        const query = encodeURIComponent(`${keyword} when:7d`);
        const response = await fetch(
          `https://news.google.com/rss/search?q=${query}&hl=ko&gl=KR&ceid=KR:ko`,
          {
            headers: {
              "User-Agent": "Mozilla/5.0 KBO Community news ticker"
            },
            next: { revalidate: RSS_REVALIDATE_SECONDS }
          } as RequestInit & { next: { revalidate: number } }
        );

        if (!response.ok) {
          throw new Error(`Google News RSS request failed: ${response.status}`);
        }

        return parseGoogleNewsRss(await response.text());
      })
    );

    return dedupeAndSortArticles(feeds.flat()).slice(0, MAX_ARTICLES);
  }
}

export function createBaseballNewsProvider(): BaseballNewsProvider {
  return new GoogleNewsBaseballProvider();
}

function toPublicArticle(article: {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedAt: Date | string | null;
}): BaseballNewsArticle {
  return {
    id: article.id,
    title: article.title,
    url: article.url,
    source: article.source,
    publishedAt:
      article.publishedAt instanceof Date
        ? article.publishedAt.toISOString()
        : article.publishedAt
  };
}

function createPrismaNewsCache(): NewsCache {
  return {
    async upsertArticle(article, fetchedAt) {
      await prisma.newsArticle.upsert({
        where: { externalId: article.externalId },
        update: {
          title: article.title,
          url: article.url,
          source: article.source,
          publishedAt: article.publishedAt,
          fetchedAt
        },
        create: {
          externalId: article.externalId,
          title: article.title,
          url: article.url,
          source: article.source,
          publishedAt: article.publishedAt,
          fetchedAt
        }
      });
    },
    async findLatestArticles(take) {
      const articles = await prisma.newsArticle.findMany({
        orderBy: [{ publishedAt: "desc" }, { fetchedAt: "desc" }],
        take
      });

      return articles.map(toPublicArticle);
    }
  };
}

export async function refreshBaseballNews(
  provider = createBaseballNewsProvider(),
  cache = createPrismaNewsCache()
) {
  const articles = await provider.getArticles();
  const fetchedAt = new Date();

  for (const article of articles) {
    await cache.upsertArticle(article, fetchedAt);
  }

  return cache.findLatestArticles(MAX_ARTICLES);
}

export async function getBaseballNewsWithCacheFallback(
  provider = createBaseballNewsProvider(),
  cache = createPrismaNewsCache()
) {
  try {
    const refreshed = await refreshBaseballNews(provider, cache);
    if (refreshed.length) return refreshed;
  } catch {
    // The UI falls back to the last cached article list when upstream RSS fails.
  }

  return cache.findLatestArticles(MAX_ARTICLES);
}
