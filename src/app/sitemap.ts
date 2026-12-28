import type { MetadataRoute } from "next";
import { getCourses } from "@/src/features/courses/api/getCourses";
import { getBlogSitemapRows } from "@/src/features/blog/api";
import { blogSitemapEntries } from "@/src/features/blog/seo";
import { absoluteUrl, coursePath, PUBLIC_PATHS } from "@/src/lib/seo/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [courses, blogs] = await Promise.all([getCourses(), getBlogSitemapRows()]);
  const paths = new Set<string>(PUBLIC_PATHS);
  for (const course of courses) {
    if (course.slug && course.slug !== "." && course.slug !== "..") {
      paths.add(coursePath(course.slug));
    }
  }
  const entries = [
    ...Array.from(paths, (path) => ({ url: absoluteUrl(path) })),
    ...blogSitemapEntries(blogs, absoluteUrl),
  ];
  if (entries.length > 50000) throw new Error("Sitemap exceeds 50,000 URLs. Split it into multiple sitemaps.");
  return entries;
}
