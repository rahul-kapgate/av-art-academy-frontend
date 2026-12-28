"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  subscribeTracking, trackingPage, trackBlogArticleEvent, trackBlogCourseClick,
} from "@/src/features/analytics/analytics";

const serverSnapshot = () => null;

export function BlogArticleAnalytics({ slug }: { slug: string }) {
  const active = useSyncExternalStore(subscribeTracking, trackingPage, serverSnapshot);
  useEffect(() => {
    if (active !== `/blog/${slug}`) return;
    trackBlogArticleEvent(slug, "blog_article_view");
    const body = document.getElementById("blog-article-body");
    if (!body) return;
    let elapsed = 0;
    let visibleSince = document.visibilityState === "visible" ? performance.now() : null;
    let depthReached = false;
    let engaged = false;
    const check = () => {
      if (engaged || document.visibilityState !== "visible") return;
      const rect = body.getBoundingClientRect();
      if (rect.height > 0 && (window.innerHeight - rect.top) / rect.height >= 0.75) depthReached = true;
      const visibleMs = elapsed + (visibleSince === null ? 0 : performance.now() - visibleSince);
      if (depthReached && visibleMs >= 30000) {
        engaged = true;
        trackBlogArticleEvent(slug, "blog_article_engaged");
      }
    };
    const visibility = () => {
      if (document.visibilityState === "visible") visibleSince = performance.now();
      else if (visibleSince !== null) {
        elapsed += performance.now() - visibleSince;
        visibleSince = null;
      }
      check();
    };
    const timer = window.setInterval(check, 1000);
    window.addEventListener("scroll", check, {passive:true});
    document.addEventListener("visibilitychange", visibility);
    check();
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("scroll", check);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [active, slug]);
  return null;
}

export function BlogCourseLink({ blogSlug, courseSlug, className, children }: {
  blogSlug: string; courseSlug: string; className?: string; children: ReactNode;
}) {
  return <Link href={`/courses/${encodeURIComponent(courseSlug)}`} className={className}
    onClick={event => {
      const sameTab = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;
      trackBlogCourseClick(blogSlug, courseSlug, sameTab);
    }}>
    {children}
  </Link>;
}
