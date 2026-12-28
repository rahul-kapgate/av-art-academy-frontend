import { articleHref, safeImage, validSlug, type BlogDetail } from "./model";

export function isoDate(value: string | null | undefined) {
  if (!value) return undefined;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

export function blogSitemapEntries(rows: { slug: string; updatedAt: string }[], absoluteUrl: (path: string) => string) {
  const entries = new Map<string, { url: string; lastModified?: string }>();
  for (const row of rows) {
    if (typeof row.slug !== "string" || !validSlug(row.slug) || row.slug === "categories") continue;
    const url = absoluteUrl(articleHref(row.slug));
    const modified = isoDate(row.updatedAt);
    const previous = entries.get(url)?.lastModified;
    const lastModified = modified && (!previous || modified > previous) ? modified : previous;
    entries.set(url, { url, ...(lastModified ? { lastModified } : {}) });
  }
  return [...entries.values()];
}

export function blogPosting(blog: BlogDetail, siteUrl: string, siteName: string, logo: string) {
  const url = new URL(articleHref(blog.slug), siteUrl).href;
  const cover = safeImage(blog.coverUrl);
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
    headline: blog.title,
    description: blog.excerpt,
    ...(cover ? {image: [cover]} : {}),
    datePublished: isoDate(blog.publishedAt),
    dateModified: isoDate(blog.updatedAt),
    author: blog.authorName.trim().toLowerCase() === siteName.toLowerCase()
      ? { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: blog.authorName, url: siteUrl }
      : { "@type": "Person", name: blog.authorName },
    publisher: {
      "@type": "EducationalOrganization", "@id": `${siteUrl}/#organization`,
      name: siteName, url: siteUrl,
      logo: { "@type": "ImageObject", url: new URL(logo, siteUrl).href },
    },
    articleSection: blog.category.name,
    inLanguage: "en-IN",
  };
}
