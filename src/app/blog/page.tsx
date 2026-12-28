import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getBlogs, getBlogCategories } from "@/src/features/blog/api";
import { blogHref, parseBlogQuery, type SearchParams } from "@/src/features/blog/model";
import { BlogCardView } from "@/src/features/blog/BlogComponents";
import Loading from "./loading";
import { absoluteUrl, DEFAULT_IMAGE, SITE_NAME } from "@/src/lib/seo/config";
import { JsonLd, breadcrumbs } from "@/src/lib/seo/structured-data";

type Props = { searchParams: Promise<SearchParams> };
const description = "Art and drawing tutorials, MAH AAC CET preparation tips and guidance from AV Art Academy.";
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const query = parseBlogQuery(await searchParams);
  const filtered = Boolean(query.search || query.category);
  // A clean paginated listing is a separate page, not a duplicate of page 1.
  const index = !filtered && (query.page === 1 || (await getBlogs(query)).pagination.totalPages >= query.page);
  const canonical = absoluteUrl(blogHref(query));
  const title = query.page > 1 ? `Art & Exam Preparation Blog – Page ${query.page}` : "Art & Exam Preparation Blog";
  return {
    title,
    description,
    alternates: { canonical },
    robots: { index, follow: true },
    openGraph: { title, description, url: canonical, type: "website", siteName: SITE_NAME, locale: "en_IN", images: [absoluteUrl(DEFAULT_IMAGE)] },
    twitter: { card: "summary", title, description, images: [absoluteUrl(DEFAULT_IMAGE)] },
  };
}

async function BlogResults({ searchParams }: Props) {
  const query = parseBlogQuery(await searchParams);
  const [{blogs, pagination}, categories] = await Promise.all([getBlogs(query), getBlogCategories()]);
  const activeCategory = categories.find(category => category.slug === query.category);
  const pageHref = (page: number) => blogHref({...query, page});
  return <section className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
    <form action="/blog" method="get" className="flex flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 basis-48 sm:max-w-md">
        <label htmlFor="blog-search" className="sr-only">Search articles</label>
        <input id="blog-search" name="search" type="search" defaultValue={query.search} maxLength={180} placeholder="Search articles..." className="w-full rounded-xl border border-white/15 bg-[#101A34] px-4 py-3 text-sm placeholder:text-slate-400 focus:outline-2 focus:outline-cyan-400" />
      </div>
      {query.category && <input type="hidden" name="category" value={query.category} />}
      <button className="rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-[#061426] hover:bg-cyan-300">Search</button>
      {(query.search || query.category) && <Link href="/blog" className="px-1 py-3 text-sm text-cyan-300 hover:underline">Clear filters</Link>}
    </form>
    <nav aria-label="Blog categories" className="mt-6 flex flex-wrap gap-2">
      {[{slug: "", name: "All articles"}, ...categories, ...(query.category && !activeCategory ? [{slug: query.category, name: query.category}] : [])].map(category => {
        const active = category.slug === query.category;
        return <Link key={category.slug} href={blogHref({...query, category: category.slug, page: 1})} aria-current={active ? "page" : undefined} className={`rounded-full border px-4 py-2 text-sm transition-colors ${active ? "border-cyan-400 bg-cyan-400/15 font-semibold text-cyan-200" : "border-white/10 bg-[#101A34] text-slate-300 hover:border-cyan-400/60"}`}>{category.name}</Link>;
      })}
    </nav>
    <div className="mb-5 mt-8 flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-xl font-bold">{activeCategory?.name || "Latest articles"}</h2>
      <p className="text-sm text-slate-400">{pagination.total} {pagination.total === 1 ? "article" : "articles"}</p>
    </div>
    {blogs.length ? <div className="grid items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3">{blogs.map(blog => <BlogCardView key={blog.id} blog={blog} />)}</div> :
      <div className="rounded-2xl border border-white/10 bg-[#101A34] px-5 py-14 text-center">
        <h3 className="text-xl font-semibold">{query.search || query.category ? "No matching articles" : "No articles on this page"}</h3>
        <p className="mt-2 text-slate-400">{query.search || query.category ? "Try a different search or category." : "Check back soon for new articles and guides."}</p>
        {(query.search || query.category || query.page > 1) && <Link href={blogHref({...query, page: 1, search: "", category: ""})} className="mt-5 inline-block font-semibold text-cyan-300">View all articles →</Link>}
      </div>}
    {pagination.totalPages > 1 && <nav aria-label="Blog pages" className="mt-10 flex flex-wrap items-center justify-center gap-4">
      {query.page > 1 && <Link href={pageHref(query.page-1)} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-cyan-400">← Previous</Link>}
      <span className="text-sm text-slate-400">Page {query.page} of {pagination.totalPages}</span>
      {query.page < pagination.totalPages && <Link href={pageHref(query.page+1)} className="rounded-lg border border-white/15 px-4 py-2 text-sm hover:border-cyan-400">Next →</Link>}
    </nav>}
  </section>;
}

export default function BlogPage({ searchParams }: Props) {
  return <>
    <JsonLd data={breadcrumbs([{ name: "Home", path: "/" }, { name: "Blog", path: "/blog" }])} />
    <section className="border-b border-white/10 bg-linear-to-br from-[#080D27] via-[#10194F] to-[#1A237E]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8 sm:py-16">
        <nav aria-label="Breadcrumb" className="mb-4 text-sm text-slate-300"><Link href="/" className="hover:text-cyan-300">Home</Link> / <span aria-current="page">Blog</span></nav>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Art &amp; Exam Preparation Blog</h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-slate-300 sm:text-lg">Drawing tutorials, exam preparation tips and practical guidance to help you grow as an artist.</p>
      </div>
    </section>
    <Suspense fallback={<Loading />}><BlogResults searchParams={searchParams} /></Suspense>
  </>;
}
