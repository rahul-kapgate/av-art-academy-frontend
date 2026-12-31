export const SITE_URL = new URL(
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.avartacademy.in",
).origin;

export const SITE_NAME = "AV Art Academy";
export const DEFAULT_IMAGE = "/logo.jpeg";
export const PUBLIC_PATHS = ["/", "/about", "/contact", "/courses", "/free-mock-test", "/art-supplies", "/blog", "/privacy-policy", "/terms", "/refund-policy"] as const;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

export function coursePath(slug: string): string {
  return `/courses/${encodeURIComponent(slug)}`;
}
