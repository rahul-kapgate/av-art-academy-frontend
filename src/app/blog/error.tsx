"use client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function BlogError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return <section className="mx-auto max-w-xl px-4 py-24 text-center">
    <h1 className="text-2xl font-bold">Unable to load the blog</h1>
    <p className="mt-3 text-slate-300">Please try again in a moment.</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <button onClick={() => { router.refresh(); reset(); }} className="rounded-xl bg-cyan-400 px-5 py-3 font-bold text-[#061426]">Retry</button>
      <Link href="/" className="rounded-xl border border-white/15 px-5 py-3">Back to home</Link>
    </div>
  </section>;
}
