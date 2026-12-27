import type { MetadataRoute } from "next";
import { getCourses } from "@/src/features/courses/api/getCourses";
import { absoluteUrl, coursePath, PUBLIC_PATHS } from "@/src/lib/seo/config";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCourses();
  const paths = new Set<string>(PUBLIC_PATHS);
  for (const course of courses) {
    if (course.slug && course.slug !== "." && course.slug !== "..") {
      paths.add(coursePath(course.slug));
    }
  }
  return Array.from(paths, (path) => ({ url: absoluteUrl(path) }));
}
