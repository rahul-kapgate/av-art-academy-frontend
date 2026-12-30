import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getBlog } from "@/src/features/blog/api";
import { ArticleBody, BlogCardView, BlogCover } from "@/src/features/blog/BlogComponents";
import { articleHref, blogHref, formatBlogDate, safeImage } from "@/src/features/blog/model";
import { parseMarkdown, readingMinutes, type Block } from "@/src/features/blog/markdown";
import { BlogArticleSkeleton } from "@/src/components/ui/loading-skeletons";
import { absoluteUrl, DEFAULT_IMAGE, SITE_NAME, SITE_URL } from "@/src/lib/seo/config";
import { JsonLd, breadcrumbs } from "@/src/lib/seo/structured-data";
import { BlogArticleAnalytics, BlogCourseLink } from "@/src/features/blog/BlogAnalytics";
import { BlogShare } from "@/src/features/blog/BlogShare";
import { blogPosting, isoDate } from "@/src/features/blog/seo";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await getBlog((await params).slug);
  if (!result) return { title: "Article not found", robots: {index: false, follow: false} };
  const { blog } = result;
  const title = blog.seoTitle || blog.title;
  const description = blog.seoDescription || blog.excerpt;
  const cover = safeImage(blog.coverUrl);
  const image = cover || absoluteUrl(DEFAULT_IMAGE);
  const canonical = absoluteUrl(articleHref(blog.slug));
  return {
    title, description,
    alternates: { canonical },
    authors: [{ name: blog.authorName }],
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: {
      type: "article", title, description, url: canonical, siteName: SITE_NAME, locale: "en_IN",
      images: [{ url: image, alt: cover ? blog.coverAlt || blog.title : SITE_NAME, ...(cover ? {width: 1280, height: 720} : {}) }],
      publishedTime: isoDate(blog.publishedAt), modifiedTime: isoDate(blog.updatedAt),
      authors: [blog.authorName], section: blog.category.name,
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

async function Article({ params }: Props) {
  const {slug} = await params;
  const result = await getBlog(slug);
  if (!result) notFound();
  const { blog, courses, relatedBlogs } = result;
  const blocks = parseMarkdown(blog.contentMarkdown);
  const headings = blocks.filter((block): block is Extract<Block, {kind: "heading"}> => block.kind === "heading" && block.level <= 3);
  return <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
    <JsonLd data={blogPosting(blog, SITE_URL, SITE_NAME, DEFAULT_IMAGE)} />
    <JsonLd data={breadcrumbs([
      { name: "Home", path: "/" },
      { name: "Blog", path: "/blog" },
      { name: blog.title, path: articleHref(blog.slug) },
    ])} />
    <nav aria-label="Breadcrumb" className="mb-7 flex flex-wrap gap-2 text-sm text-slate-400">
      <Link href="/" className="hover:text-cyan-300">Home</Link><span>/</span><Link href="/blog" className="text-cyan-300">Blog</Link><span>/</span><span aria-current="page" className="break-words text-slate-300">{blog.title}</span>
    </nav>
    <div className={`grid items-start gap-8 ${headings.length || courses.length ? "lg:grid-cols-[minmax(0,1fr)_280px]" : "mx-auto max-w-4xl"}`}>
      <article className="min-w-0">
        <BlogArticleAnalytics slug={blog.slug} />
        <Link href={blogHref({page:1,search:"",category:blog.category.slug})} className="inline-flex rounded-full bg-cyan-400/10 px-3 py-1 text-sm font-semibold text-cyan-300">{blog.category.name}</Link>
        <h1 className="mt-4 break-words text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">{blog.title}</h1>
        <p className="mt-4 text-lg leading-8 text-slate-300">{blog.excerpt}</p>
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
          <span className="font-medium text-slate-200">{blog.authorName}</span>
          <time dateTime={blog.publishedAt}>{formatBlogDate(blog.publishedAt)}</time>
          <span>{readingMinutes(blog.contentMarkdown)} min read</span>
          <div className="flex w-full sm:ml-auto sm:w-auto">
            <BlogShare title={blog.title} canonicalUrl={absoluteUrl(articleHref(blog.slug))} />
          </div>
        </div>
        <div className="my-7 overflow-hidden rounded-2xl border border-white/10"><BlogCover url={blog.coverUrl} alt={blog.coverAlt || blog.title} priority /></div>
        {headings.length > 0 && <details className="mb-7 rounded-xl border border-white/10 bg-[#101A34] p-4 lg:hidden">
          <summary className="cursor-pointer font-semibold">In this article</summary><Contents headings={headings} />
        </details>}
        <div id="blog-article-body" className="rounded-2xl border border-white/10 bg-[#101A34] p-5 sm:p-8"><ArticleBody blocks={blocks} /></div>
      </article>
      {(headings.length > 0 || courses.length > 0) && <aside className="min-w-0 space-y-6 lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
        {headings.length > 0 && <section className="hidden rounded-2xl border border-white/10 bg-[#101A34] p-5 lg:block"><h2 className="font-semibold">In this article</h2><Contents headings={headings} /></section>}
        {courses.length > 0 && <section className="rounded-2xl border border-white/10 bg-[#101A34] p-5">
          <h2 className="text-lg font-bold">Recommended courses</h2>
          <div className="mt-4 space-y-4">{courses.map(course => <BlogCourseLink key={course.id} blogSlug={blog.slug} courseSlug={course.slug} className="group block overflow-hidden rounded-xl border border-white/10 hover:border-cyan-400/60">
            {safeImage(course.thumbnailUrl) && <BlogCover url={course.thumbnailUrl} alt="" />}
            <div className="p-3"><p className="text-sm font-semibold leading-snug">{course.title}</p><span className="mt-2 block text-xs font-semibold text-cyan-300">View course →</span></div>
          </BlogCourseLink>)}</div>
        </section>}
      </aside>}
    </div>
    {relatedBlogs.length > 0 && <section className="mt-12 border-t border-white/10 pt-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold">Related articles</h2><Link href="/blog" className="font-semibold text-cyan-300">All articles →</Link></div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{relatedBlogs.map(item => <BlogCardView key={item.id} blog={item} />)}</div>
    </section>}
  </div>;
}

function Contents({ headings }: { headings: {id: string; level: number; text: string}[] }) {
  return <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-300">
    {headings.map(heading => <li key={heading.id} className={heading.level === 3 ? "pl-3" : ""}><a href={`#${heading.id}`} className="hover:text-cyan-300">{heading.text}</a></li>)}
  </ul>;
}

export default function ArticlePage({params}: Props) {
  return <Suspense fallback={<BlogArticleSkeleton />}><Article params={params} /></Suspense>;
}
