import { NextResponse, type NextRequest } from "next/server";
import { validSlug } from "./features/blog/model";

// Pages use Cache Components. Once streaming begins a missing article cannot
// change HTTP 200 to 404. Handle only direct HTML/HEAD requests ahead of it.
// RSC navigation keeps the normal React not-found/error UI.
function unavailable(request: NextRequest, status: 404 | 503) {
  const missing = status === 404;
  const title = missing ? "Article not found" : "Blog temporarily unavailable";
  const message = missing ? "This article is unavailable or has been removed." : "Please try again in a moment.";
  const html = `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${title} | AV Art Academy</title>${missing ? '<meta name="robots" content="noindex">' : ""}<style>body{margin:0;background:#080d1d;color:#fff;font:16px system-ui,sans-serif}main{max-width:36rem;margin:15vh auto;padding:24px;text-align:center}p{color:#cbd5e1;line-height:1.6}a{display:inline-block;margin-top:16px;padding:13px 20px;border-radius:12px;background:#22d3ee;color:#061426;font-weight:700;text-decoration:none}</style></head><body><main><p>AV Art Academy</p><h1>${title}</h1><p>${message}</p><a href="/blog">Browse articles</a></main></body></html>`;
  return new NextResponse(request.method === "HEAD" ? null : html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      ...(missing ? {"X-Robots-Tag": "noindex"} : {"Retry-After": "60"}),
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function proxy(request: NextRequest) {
  if (!["GET", "HEAD"].includes(request.method) || request.headers.has("rsc") || request.headers.has("next-router-prefetch")) return NextResponse.next();
  let slug: string;
  try { slug = decodeURIComponent(request.nextUrl.pathname.split("/").filter(Boolean).at(-1) || ""); }
  catch { return unavailable(request, 404); }
  if (!validSlug(slug) || slug === "categories") return unavailable(request, 404);
  const base = process.env.API_BASE_URL;
  if (!base) return unavailable(request, 503);
  try {
    const response = await fetch(`${base.replace(/\/+$/, "")}/api/v1/blogs/${encodeURIComponent(slug)}`, {
      method: "HEAD", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000),
    });
    if (response.status === 404) return unavailable(request, 404);
    if (!response.ok) return unavailable(request, 503);
    return NextResponse.next();
  } catch {
    return unavailable(request, 503);
  }
}
export const config = { matcher: ["/blog/:slug"] };
