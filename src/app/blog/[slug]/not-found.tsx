import Link from "next/link";

export default function ArticleNotFound() {
  return <section className="mx-auto max-w-xl px-4 py-24 text-center">
    <h1 className="text-3xl font-bold">Article not found</h1>
    <p className="mt-3 text-slate-300">This article is unavailable or has been removed.</p>
    <Link href="/blog" className="mt-6 inline-block rounded-xl bg-cyan-400 px-5 py-3 font-bold text-[#061426]">Browse articles</Link>
  </section>;
}
