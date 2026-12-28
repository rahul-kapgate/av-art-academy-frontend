import "server-only";
import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { blogQueryString, validSlug } from "./model";
import type { BlogArticle, BlogCategory, BlogList, BlogQuery } from "./model";

async function request<T>(path: string, allowMissing = false): Promise<T | null> {
  const base = process.env.API_BASE_URL;
  if (!base) throw new Error("API_BASE_URL is not configured.");
  const response = await fetch(`${base.replace(/\/+$/, "")}/api/v1/blogs${path}`, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15000),
  });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`Blog API request failed: ${response.status}`);
  const result = await response.json();
  if (result.success !== true || !result.data) throw new Error("Invalid blog API response.");
  return result.data as T;
}

const getBlogsPage = cache(async (queryString: string, limit: number): Promise<BlogList> => {
  const params = new URLSearchParams(queryString);
  params.set("limit", String(limit));
  const result = await request<BlogList>(`?${params}`);
  if (!result || !Array.isArray(result.blogs) || !result.pagination) throw new Error("Invalid blog list.");
  return result;
});
export function getBlogs(query: BlogQuery): Promise<BlogList> {
  return getBlogsPage(blogQueryString(query), 12);
}

// Reuse the public listing (never the admin API). Sitemap refresh is
// independent of article requests, which remain uncached across requests.
export async function getBlogSitemapRows() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 300, expire: 3600 });
  cacheTag("blog-sitemap");
  const rows: { slug: string; updatedAt: string }[] = [];
  for (let page = 1; page <= 500; page++) {
    const result = await getBlogsPage(blogQueryString({ page, category: "", search: "" }), 100);
    if (!Number.isInteger(result.pagination.totalPages) || result.pagination.totalPages < 0 ||
        result.pagination.totalPages > 500 || result.pagination.page !== page) {
      throw new Error("Invalid blog sitemap pagination or sitemap limit exceeded.");
    }
    rows.push(...result.blogs.map(({slug, updatedAt}) => ({slug, updatedAt})));
    if (page >= result.pagination.totalPages) return rows;
  }
  throw new Error("Blog sitemap limit exceeded.");
}
export async function getBlogCategories(): Promise<BlogCategory[]> {
  const result = await request<{ categories: BlogCategory[] }>("/categories");
  if (!result || !Array.isArray(result.categories)) throw new Error("Invalid blog categories.");
  return result.categories;
}
export const getBlog = cache(async (slug: string): Promise<BlogArticle | null> => {
  if (!validSlug(slug) || slug === "categories") return null;
  const result = await request<BlogArticle>(`/${encodeURIComponent(slug)}`, true);
  if (result && (!result.blog || !Array.isArray(result.courses) || !Array.isArray(result.relatedBlogs))) {
    throw new Error("Invalid blog article.");
  }
  return result;
});
