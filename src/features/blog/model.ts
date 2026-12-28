export type BlogCategory = { id: string; name: string; slug: string; description: string | null };
export type BlogCard = {
  id: string; title: string; slug: string; excerpt: string;
  authorName: string; coverUrl: string | null; coverAlt: string;
  publishedAt: string; updatedAt: string; category: BlogCategory;
};
export type BlogDetail = BlogCard & { contentMarkdown: string; seoTitle: string | null; seoDescription: string | null };
export type BlogList = { blogs: BlogCard[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type BlogArticle = {
  blog: BlogDetail;
  courses: { id: string; title: string; slug: string; thumbnailUrl: string | null; displayOrder: number }[];
  relatedBlogs: BlogCard[];
};
export type BlogQuery = { page: number; search: string; category: string };
export type SearchParams = Record<string, string | string[] | undefined>;

export function validSlug(slug: string, max = 200) {
  return slug.length <= max && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}
export function parseBlogQuery(params: SearchParams): BlogQuery {
  const page = typeof params.page === "string" && /^\d{1,6}$/.test(params.page) ? Number(params.page) : 1;
  const search = typeof params.search === "string" ? params.search.trim().slice(0, 180) : "";
  const category = typeof params.category === "string" && validSlug(params.category, 120) ? params.category : "";
  return { page: page >= 1 && page <= 100000 ? page : 1, search, category };
}
export function blogQueryString(query: BlogQuery) {
  const params = new URLSearchParams();
  if (query.page > 1) params.set("page", String(query.page));
  if (query.category) params.set("category", query.category);
  if (query.search) params.set("search", query.search);
  return params.toString();
}
export function blogHref(query: BlogQuery) {
  const qs = blogQueryString(query);
  return qs ? `/blog?${qs}` : "/blog";
}
export function articleHref(slug: string) {
  return `/blog/${encodeURIComponent(slug)}`;
}
export function formatBlogDate(date: string) {
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "" : new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium", timeZone: "Asia/Kolkata",
  }).format(parsed);
}
export function safeLink(value: string): string | null {
  if (/[\\\u0000-\u0020\u007f]/.test(value)) return null;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function safeImage(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname === "ik.imagekit.io" &&
      !url.port && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
