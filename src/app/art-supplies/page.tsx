import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Search, ShoppingBag } from "lucide-react";
import { absoluteUrl, DEFAULT_IMAGE, SITE_NAME } from "@/src/lib/seo/config";
import { getCategories, getProducts } from "@/src/features/store/api";
import { storeHref, storeQuery, type SearchParams } from "@/src/features/store/model";
import { ProductGrid, StoreDisclosure, StoreSkeleton } from "@/src/features/store/StoreComponents";
import { secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

const title = "Art Supplies & Drawing Materials";
const description = "Explore art supplies recommended by AV Art Academy for drawing, sketching, painting and MAH AAC CET preparation.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: absoluteUrl("/art-supplies") },
  openGraph: { title, description, url: absoluteUrl("/art-supplies"), siteName: SITE_NAME, type: "website", images: [absoluteUrl(DEFAULT_IMAGE)] },
  twitter: { card: "summary", title, description, images: [absoluteUrl(DEFAULT_IMAGE)] },
};

async function StoreResults({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const query = storeQuery(await searchParams);
  let data, categories;
  try { [data, categories] = await Promise.all([getProducts(query), getCategories()]); }
  catch {
    return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8"><div className="rounded-2xl border border-white/10 bg-[#10192f] p-8 text-center"><h2 className="font-semibold">The store is temporarily unavailable</h2><p className="mt-2 text-sm text-slate-400">Please refresh or try again later.</p></div></div>;
  }
  const { products, pagination } = data;
  return <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
    <form action="/art-supplies" method="get" className="flex flex-wrap items-center gap-3">
      <label className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#10192f] px-3 sm:max-w-lg"><Search className="size-4 shrink-0 text-slate-400" aria-hidden="true"/><span className="sr-only">Search art supplies</span><input name="search" type="search" defaultValue={query.search} maxLength={150} placeholder="Search drawing materials…" className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none placeholder:text-slate-400"/></label>
      {query.category && <input type="hidden" name="category" value={query.category}/>}
      <button className="min-h-12 rounded-xl bg-cyan-400 px-5 font-bold text-[#061426] hover:bg-cyan-300">Search</button>
      {(query.search || query.category) && <Link href="/art-supplies" className="text-sm text-cyan-300 hover:underline">Clear filters</Link>}
    </form>
    <nav aria-label="Product categories" className="flex flex-wrap gap-2">
      {[{ id:"all", name:"All supplies", slug:"" }, ...categories].map(category => <Link key={category.id} href={storeHref({...query, category:category.slug, page:1})} aria-current={query.category === category.slug ? "page" : undefined}
        className={`rounded-full border px-4 py-2.5 text-sm transition-colors ${query.category === category.slug ? "border-cyan-400/50 bg-cyan-400/10 font-semibold text-cyan-200" : "border-white/10 bg-[#10192f] text-slate-300 hover:border-cyan-400/40"}`}>{category.name}</Link>)}
    </nav>
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5"><h2 className="text-lg font-bold">{categories.find(c => c.slug === query.category)?.name || "Art supplies"}</h2><span className="text-sm text-slate-400">{pagination.total} {pagination.total === 1 ? "product" : "products"}</span></div>
    {products.length ? <ProductGrid products={products}/> : <div className="rounded-2xl border border-white/10 bg-[#10192f] p-10 text-center"><ShoppingBag aria-hidden="true" className="mx-auto mb-4 size-9 text-cyan-300"/><h3 className="font-semibold">No products found</h3><p className="mt-2 text-sm text-slate-400">{query.search || query.category ? "Try a different search or category." : "Check back soon for new art supplies."}</p>{(query.search || query.category || query.page > 1) && <Link href="/art-supplies" className={`${secondaryButton} mt-4`}>View all supplies</Link>}</div>}
    {pagination.totalPages > 1 && <nav className="flex flex-wrap items-center justify-center gap-3" aria-label="Product pages">
      {query.page > 1 && <Link className={`${secondaryButton} gap-2`} href={storeHref({...query,page:query.page-1})}><ArrowLeft className="size-4" aria-hidden="true"/>Previous</Link>}
      <span className="text-sm text-slate-400">Page {query.page} of {pagination.totalPages}</span>
      {query.page < pagination.totalPages && <Link className={`${secondaryButton} gap-2`} href={storeHref({...query,page:query.page+1})}>Next<ArrowRight className="size-4" aria-hidden="true"/></Link>}
    </nav>}
    <StoreDisclosure/>
  </section>;
}
export default function StorePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <>
    <header className="border-b border-white/10 bg-linear-to-br from-[#101a37] via-[#111b3e] to-[#103044]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-8 sm:py-16">
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">Art <span className="text-cyan-300">Supplies</span></h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">Recommended drawing, sketching and painting materials for your art practice.</p>
      </div>
    </header>
    <Suspense fallback={<StoreSkeleton/>}><StoreResults searchParams={searchParams}/></Suspense>
  </>;
}
