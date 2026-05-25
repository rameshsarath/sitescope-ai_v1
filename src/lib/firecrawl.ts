import FirecrawlApp from "@mendable/firecrawl-js";

const app = new FirecrawlApp({ apiKey: process.env.FIRECRAWL_API_KEY! });

const PRIORITY_PATTERNS = [
  "about", "services", "solutions", "products", "company",
  "industries", "customers", "what-we-do", "our-work",
  "platform", "features", "capabilities", "offerings",
];

const IGNORE_PATTERNS = [
  "blog", "careers", "privacy", "terms", "legal",
  "cookie", "news", "press", "events", "webinar",
];

function isInternalLink(href: string, baseUrl: string): boolean {
  try {
    const base = new URL(baseUrl);
    const link = new URL(href, baseUrl);
    return link.hostname === base.hostname;
  } catch {
    return false;
  }
}

function normalizeUrl(href: string, baseUrl: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return "";
  }
}

function pickPriorityPages(links: string[]): string[] {
  const scored = links.map((link) => {
    try {
      const path = new URL(link).pathname.toLowerCase();
      const priorityScore = PRIORITY_PATTERNS.some((p) => path.includes(p)) ? 2 : 0;
      const hasIgnore = IGNORE_PATTERNS.some((p) => path.includes(p));
      return { url: link, score: hasIgnore ? -1 : priorityScore };
    } catch {
      return { url: link, score: 0 };
    }
  });

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((s) => s.url);
}

function cleanContent(content: string): string {
  return content
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function crawlWebsite(url: string): Promise<string> {
  const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;

  const homepageResult = await app.scrapeUrl(normalizedUrl, {
    formats: ["markdown", "links"],
  });

  let combinedContent = "";
  if (homepageResult?.markdown) {
    combinedContent = homepageResult.markdown;
  }

  const links = homepageResult?.links;
  if (links && Array.isArray(links)) {
    const internalLinks = links
      .filter((link: string) => isInternalLink(link, normalizedUrl))
      .map((link: string) => normalizeUrl(link, normalizedUrl))
      .filter(Boolean);

    const priorityLinks = pickPriorityPages(internalLinks);

    if (priorityLinks.length > 0) {
      const results = await Promise.allSettled(
        priorityLinks.map((pageUrl) =>
          app.scrapeUrl(pageUrl, { formats: ["markdown"] })
        )
      );

      for (const result of results) {
        if (
          result.status === "fulfilled" &&
          result.value?.markdown
        ) {
          combinedContent += "\n\n---\n\n" + result.value.markdown;
        }
      }
    }
  }

  const cleaned = cleanContent(combinedContent);

  if (cleaned.length > 30000) {
    return cleaned.slice(0, 30000);
  }

  return cleaned;
}
