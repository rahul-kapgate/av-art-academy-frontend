import "server-only";
import { queryParams, type StoreQuery, type ProductList, type Category } from "./model";

async function read<T>(path: string): Promise<T> {
  const base = (process.env.API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");
  const response = await fetch(base + "/api/v1/affiliate-products" + path, {
    cache: "no-store", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Art supplies are unavailable.");
  const result = await response.json();
  if (result.success !== true || !result.data) throw new Error("Invalid store response.");
  return result.data as T;
}

export async function getProducts(query: StoreQuery, featured = false, limit = 12): Promise<ProductList> {
  const params = queryParams(query);
  params.set("limit", String(limit));
  if (featured) params.set("featured", "true");
  const result = await read<ProductList>("?" + params);
  if (!Array.isArray(result.products) || !result.pagination) throw new Error("Invalid product list.");
  return result;
}
export async function getCategories(): Promise<Category[]> {
  const result = await read<{categories: Category[]}>("/categories");
  if (!Array.isArray(result.categories)) throw new Error("Invalid category list.");
  return result.categories;
}
