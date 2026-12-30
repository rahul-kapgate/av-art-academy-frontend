import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, CalendarDays, CheckCircle2, Clock, Globe2, UserRound, Video } from "lucide-react";
import { bySlug } from "../catalog";
import { durationLabel, formatSessionDateTime, MasterclassImage, SessionFacts } from "../session-ui";
import Registration from "../registration";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const m = await bySlug((await params).slug);
  return { title: m.title, description: m.shortDescription, alternates: { canonical: "/masterclasses/" + m.slug } };
}

const panel = "min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-5 sm:p-7";

async function MasterclassDetails({ params }: Props) {
  const item = await bySlug((await params).slug);
  const description = item.description || item.shortDescription;
  const duration = durationLabel(item.startsAt, item.endsAt);
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <Link href="/masterclasses" className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:underline"><ArrowLeft aria-hidden="true" className="size-4" /> All masterclasses</Link>
      <div className="mb-7 max-w-4xl space-y-3">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300"><Video aria-hidden="true" className="size-5" /> Live online masterclass</p>
        <h1 className="wrap-break-word text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">{item.title}</h1>
        {item.shortDescription && <p className="max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">{item.shortDescription}</p>}
        <SessionFacts item={item} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] xl:gap-8">
        <div className="min-w-0"><MasterclassImage image={item.bannerUrl || item.thumbnailUrl} title={item.title} banner /></div>
        <aside className={`${panel} space-y-5 lg:sticky lg:top-28 lg:row-span-2`} aria-label="Masterclass registration and schedule">
          <Registration item={{ id: item.id, slug: item.slug, registrationOpen: item.registrationOpen, pricing: item.pricing }} />
          <div className="border-t border-white/10 pt-5">
            <h2 className="mb-4 text-base font-bold text-white">Session details</h2>
            <dl className="space-y-4 text-sm">
              <div className="flex gap-3"><CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><div><dt className="text-slate-400">Starts</dt><dd className="mt-1 font-medium text-white">{formatSessionDateTime(item.startsAt)}</dd></div></div>
              <div className="flex gap-3"><Clock aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><div><dt className="text-slate-400">Ends{duration && ` · ${duration}`}</dt><dd className="mt-1 font-medium text-white">{formatSessionDateTime(item.endsAt)}</dd></div></div>
              {item.instructorName && <div className="flex gap-3"><UserRound aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><div><dt className="text-slate-400">Instructor</dt><dd className="mt-1 font-medium text-white">{item.instructorName}</dd></div></div>}
              {item.language && <div className="flex gap-3"><Globe2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><div><dt className="text-slate-400">Language</dt><dd className="mt-1 font-medium text-white">{item.language}</dd></div></div>}
              {item.registrationClosesAt && <div className="flex gap-3"><CalendarDays aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><div><dt className="text-slate-400">Registration closes</dt><dd className="mt-1 font-medium text-white">{formatSessionDateTime(item.registrationClosesAt)}</dd></div></div>}
            </dl>
          </div>
          <Link href="/contact" className="inline-flex text-sm font-medium text-cyan-300 hover:underline">Questions? Contact us</Link>
        </aside>
        {(description || !!item.highlights?.length) && <div className="min-w-0 space-y-6 lg:col-start-1">
          {description && <section className={panel}><h2 className="mb-4 text-xl font-bold tracking-tight sm:text-2xl">About this masterclass</h2><p className="whitespace-pre-line wrap-break-word text-sm leading-relaxed text-slate-300 sm:text-base">{description}</p></section>}
          {!!item.highlights?.length && <section className={panel}><h2 className="mb-5 text-xl font-bold tracking-tight sm:text-2xl">What you&apos;ll learn</h2><ul className="grid gap-3 sm:grid-cols-2">{item.highlights.map((highlight, index) => <li key={index} className="flex items-start gap-3 rounded-xl bg-[#080D1D]/70 p-4 text-sm leading-relaxed text-slate-300"><CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-cyan-300" /><span className="min-w-0 wrap-break-word">{highlight}</span></li>)}</ul></section>}
        </div>}
      </div>
    </div>
  );
}

// A layout boundary may not participate in client navigation between its
// child routes. Keep the request-time read inside a page-level boundary.
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<MasterclassDetailsLoading />}>
      <MasterclassDetails params={params} />
    </Suspense>
  );
}

function MasterclassDetailsLoading() {
  return (
    <div role="status" aria-busy="true" className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
      <p className="mb-6 text-sm text-slate-300">Loading masterclass…</p>
      <div aria-hidden="true" className="animate-pulse space-y-6 motion-reduce:animate-none">
        <div className="space-y-3">
          <div className="h-5 w-40 rounded bg-white/10" />
          <div className="h-10 w-3/4 max-w-2xl rounded bg-white/10" />
          <div className="h-5 w-full max-w-xl rounded bg-white/10" />
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(300px,360px)] xl:gap-8">
          <div className="aspect-video rounded-2xl border border-white/10 bg-[#10192f]" />
          <div className="h-72 rounded-2xl border border-white/10 bg-[#10192f]" />
        </div>
      </div>
    </div>
  );
}
