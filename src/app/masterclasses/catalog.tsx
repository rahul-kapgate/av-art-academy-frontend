import { CatalogSkeleton } from "@/src/components/ui/loading-skeletons";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, CalendarDays, Globe2, UserRound, Video } from "lucide-react";
import { MasterclassImage, MasterclassPrice, RegistrationStatus, SessionFacts } from "./session-ui";
import { primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

export type Session = {
  id: string; slug: string; title: string; instructorName: string; language: string;
  description: string | null; shortDescription: string | null; highlights: string[];
  thumbnailUrl: string | null; bannerUrl: string | null; startsAt: string; endsAt: string;
  registrationOpen: boolean; registrationClosesAt: string;
  pricing: { isFree: boolean; priceAmount: number; salePriceAmount: number | null };
};

async function read(path: string) {
  await connection();
  const base = (process.env.API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");
  const r = await fetch(base + "/api/v1/masterclasses" + path, { cache: "no-store", signal: AbortSignal.timeout(6500) });
  if (r.status === 404 && path) notFound();
  if (!r.ok) throw new Error("Masterclasses unavailable");
  return (await r.json()).data;
}

export async function bySlug(slug: string): Promise<Session> {
  return (await read("/by-slug/" + encodeURIComponent(slug))).masterclass;
}

function Card({ item, featured }: { item: Session; featured: boolean }) {
  const href = "/masterclasses/" + encodeURIComponent(item.slug);
  return (
    <article className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] shadow-lg shadow-black/10 transition-colors hover:border-cyan-400/35 ${featured ? "w-full max-w-4xl md:grid md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]" : "w-full max-w-[27rem] sm:max-w-none"}`}>
      <Link href={href} aria-label={`View ${item.title}`} className="relative block min-w-0 overflow-hidden focus-visible:outline-2 focus-visible:outline-cyan-400">
        <MasterclassImage image={item.thumbnailUrl || item.bannerUrl} title={item.title} featured={featured} />
      </Link>
      <div className={`flex min-w-0 flex-1 flex-col gap-4 p-5 ${featured ? "sm:p-7" : ""}`}>
        <RegistrationStatus open={item.registrationOpen} />
        <SessionFacts item={item} compact />
        <h3 className="wrap-break-word text-xl font-bold leading-snug tracking-tight text-white">
          <Link href={href} className="transition-colors hover:text-cyan-300">{item.title}</Link>
        </h3>
        {item.shortDescription && <p className="line-clamp-3 text-sm leading-relaxed text-slate-300">{item.shortDescription}</p>}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300">
          {item.instructorName && <span className="flex items-center gap-2"><UserRound aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />{item.instructorName}</span>}
          {item.language && <span className="flex items-center gap-2"><Globe2 aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />{item.language}</span>}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <MasterclassPrice pricing={item.pricing} />
          <Link href={href} className={`${primaryButton} gap-2`}>View masterclass <ArrowRight aria-hidden="true" className="size-4" /></Link>
        </div>
      </div>
    </article>
  );
}

async function List({ compact }: { compact: boolean }) {
  let rows: Session[] = [];
  let unavailable = false;
  try { rows = (await read("")).masterclasses; }
  catch { if (compact) return null; unavailable = true; }
  if (compact && !rows.length) return null;
  const visible = compact ? rows.slice(0, 3) : rows;
  return (
    <section id="masterclasses" aria-labelledby="masterclasses-heading" className="relative isolate overflow-hidden border-y border-white/5 bg-[#080D1D] text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-linear-to-b from-cyan-950/20 to-transparent" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-20">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300"><Video aria-hidden="true" className="size-5" /> Live online sessions</p>
            {compact
              ? <h2 id="masterclasses-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Upcoming <span className="text-cyan-400">Masterclasses</span></h2>
              : <h1 id="masterclasses-heading" className="text-3xl font-extrabold tracking-tight sm:text-4xl">Live <span className="text-cyan-400">Masterclasses</span></h1>}
            <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">Explore upcoming sessions, learn with your instructor and strengthen your creative skills.</p>
          </div>
          {compact && <Link href="/masterclasses" className={`${secondaryButton} gap-2`}>View all masterclasses <ArrowRight aria-hidden="true" className="size-4" /></Link>}
        </div>
        {unavailable || !visible.length ? (
          <div className="rounded-2xl border border-white/10 bg-[#10192f] p-8 text-center sm:p-12">
            <CalendarDays aria-hidden="true" className="mx-auto mb-4 size-9 text-cyan-300" />
            <h2 className="text-xl font-semibold">{unavailable ? "Masterclasses are unavailable" : "No upcoming masterclasses"}</h2>
            <p className="mt-2 text-sm text-slate-400">{unavailable ? "Please refresh the page or try again later." : "Check back for new sessions."}</p>
            {!unavailable && <Link href="/courses" className={`${secondaryButton} mt-5`}>Explore courses</Link>}
          </div>
        ) : (
          <div className={visible.length === 1 ? "flex justify-center" : visible.length === 2 ? "mx-auto grid max-w-4xl gap-5 sm:grid-cols-2" : "grid gap-5 sm:grid-cols-2 lg:grid-cols-3"}>
            {visible.map(item => <div key={item.id} className={visible.length === 1 ? "flex w-full justify-center" : "flex justify-center"}><Card item={item} featured={visible.length === 1} /></div>)}
          </div>
        )}
      </div>
    </section>
  );
}

export function Sessions({ compact = false }) {
  return <Suspense fallback={<CatalogSkeleton kind={compact ? "compact-masterclasses" : "masterclasses"} />}><List compact={compact} /></Suspense>;
}
