export type Category = { id: string; name: string; slug: string; sortOrder: number };
export type Product = { id: string; name: string; description: string; platform: string; categoryId: string; categoryName: string; categorySlug: string; imageUrl: string; isFeatured: boolean };
export type ProductList = { products: Product[]; pagination: { page: number; limit: number; total: number; totalPages: number } };
export type SearchParams = Record<string, string | string[] | undefined>;
export type StoreQuery = { search: string; category: string; page: number };
export function storeQuery(params: SearchParams): StoreQuery {
  const search = typeof params.search === "string" ? params.search.trim().slice(0, 150) : "";
  const category = typeof params.category === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(params.category) && params.category.length <= 100 ? params.category : "";
  const raw = typeof params.page === "string" && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  return { search, category, page: Number.isSafeInteger(raw) && raw > 0 && raw <= 100000 ? raw : 1 };
}
export function queryParams(query: StoreQuery): URLSearchParams {
  const params = new URLSearchParams();
  if (query.search) params.set("search", query.search);
  if (query.category) params.set("category", query.category);
  if (query.page > 1) params.set("page", String(query.page));
  return params;
}
export function storeHref(query: StoreQuery) {
  const params = queryParams(query);
  return "/art-supplies" + (params.size ? "?" + params.toString() : "");
}
export function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return /^https:\/\//i.test(value) && !/[\s\\\u0000-\u001f\u007f]/.test(value) &&
      url.protocol === "https:" && !url.username && !url.password && !url.port &&
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z][a-z0-9-]*$/i.test(url.hostname) &&
      !/(?:^|\.)(localhost|local|internal|test|invalid|example)$/i.test(url.hostname);
  } catch { return false; }
}
