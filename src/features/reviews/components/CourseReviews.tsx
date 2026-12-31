"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MessageSquare, Star } from "lucide-react";
import { reviewApi, type Summary, type ReviewPage, type ReviewRating, type PublicReview } from "../review-api";
import ReviewEditor from "./ReviewEditor";
import ReviewStars from "./ReviewStars";

const action =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-40";

function RatingSummary({ summary }: { summary: Summary }) {
  return (
    <div className="grid min-w-0 items-center gap-5 rounded-xl border border-white/10 bg-[#0b1225] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.55fr)] sm:gap-6 sm:p-5">
      <div className="flex flex-col items-center gap-2 py-1 text-center">
        <div className="flex items-baseline gap-1.5">
          <p className="text-4xl font-bold tabular-nums tracking-tight text-white sm:text-5xl">
            {summary.count ? summary.average.toFixed(1) : "—"}
          </p>
          {summary.count > 0 && <span className="text-sm font-medium text-slate-400">/ 5</span>}
        </div>
        <ReviewStars rating={summary.average} size={20} />
        <p className="text-sm text-slate-400">{summary.count ? `Based on ${summary.count} ${summary.count === 1 ? "review" : "reviews"}` : "No ratings yet"}</p>
      </div>
      <div className="space-y-2.5 border-t border-white/10 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5" aria-label="Rating distribution">
        {([5, 4, 3, 2, 1] as ReviewRating[]).map((n) => {
          const total = summary.distribution[n] || 0;
          const percentage = summary.count ? total / summary.count * 100 : 0;
          return (
            <div key={n} className="flex items-center gap-2.5 text-xs tabular-nums text-slate-300">
              <span className="flex w-7 shrink-0 items-center gap-1">{n}<Star size={12} className="fill-amber-400 text-amber-400" aria-hidden="true" /></span>
              <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-white/10" role="meter" aria-label={`${n} star ratings`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percentage)}>
                <div className="h-full rounded-full bg-amber-400" style={{ width: `${percentage}%` }} />
              </div>
              <span className="w-8 shrink-0 text-right text-slate-400">{total}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const avatarColors = [
  "bg-cyan-400/10 text-cyan-300",
  "bg-violet-400/10 text-violet-300",
  "bg-emerald-400/10 text-emerald-300",
  "bg-amber-400/10 text-amber-300",
];

function ReviewCard({ review }: { review: PublicReview }) {
  const initials = review.name.trim().split(/\s+/).slice(0, 2).map((name) => Array.from(name)[0] || "").join("").toUpperCase() || "S";
  const colorIndex = Array.from(review.id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarColors.length;

  return (
    <article className="min-w-0 space-y-3 rounded-xl border border-white/10 bg-[#0b1225]/75 p-4 sm:p-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${avatarColors[colorIndex]}`}>{initials}</span>
          <div className="min-w-0">
            <p className="break-words font-semibold text-white">{review.name}</p>
            <time dateTime={review.createdAt} className="mt-0.5 block text-xs text-slate-400">
              {new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" })}
            </time>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ReviewStars rating={review.rating} />
          <span className="text-xs font-medium tabular-nums text-slate-300">{review.rating}.0</span>
        </div>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">{review.reviewText}</p>
    </article>
  );
}

function LoadingReviews({ summary = false }: { summary?: boolean }) {
  return <div role="status" aria-label={summary ? "Loading ratings" : "Loading reviews"} className="space-y-3">
    {Array.from({ length: summary ? 1 : 2 }, (_, i) => (
      <div key={i} className={`animate-pulse rounded-xl border border-white/5 bg-white/5 p-4 motion-reduce:animate-none ${summary ? "h-44" : "h-28"}`}>
        <div className="h-4 w-28 rounded bg-white/10" /><div className="mt-4 h-3 w-3/4 rounded bg-white/10" /><div className="mt-3 h-3 w-1/2 rounded bg-white/10" />
      </div>
    ))}
  </div>;
}

type Loaded<T> = { key: string; data?: T; error?: boolean };

export default function CourseReviews({ courseId }: { courseId: string }) {
  const [summaryAttempt, setSummaryAttempt] = useState(0);
  const [listAttempt, setListAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [summaryResult, setSummaryResult] = useState<Loaded<Summary> | null>(null);
  const [listResult, setListResult] = useState<Loaded<ReviewPage> | null>(null);
  const reviewList = useRef<HTMLHeadingElement>(null);
  const summaryKey = `${courseId}:${summaryAttempt}`;
  const listKey = `${courseId}:${page}:${listAttempt}`;

  useEffect(() => {
    const controller = new AbortController();
    reviewApi.summary(courseId, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setSummaryResult({ key: summaryKey, data }); },
      () => { if (!controller.signal.aborted) setSummaryResult({ key: summaryKey, error: true }); },
    );
    return () => controller.abort();
  }, [courseId, summaryKey]);

  useEffect(() => {
    const controller = new AbortController();
    reviewApi.list(courseId, page, controller.signal).then(
      (data) => {
        if (controller.signal.aborted) return;
        // Recover if reviews were removed between page requests.
        if (page > Math.max(1, data.pagination.totalPages)) {
          setPage(Math.max(1, data.pagination.totalPages));
          return;
        }
        setListResult({ key: listKey, data });
      },
      () => { if (!controller.signal.aborted) setListResult({ key: listKey, error: true }); },
    );
    return () => controller.abort();
  }, [courseId, page, listKey]);

  const summary = summaryResult?.key === summaryKey ? summaryResult : null;
  const list = listResult?.key === listKey ? listResult : null;
  const data = list?.data;

  function goToPage(next: number) {
    setPage(next);
    reviewList.current?.focus({ preventScroll: true });
    reviewList.current?.scrollIntoView({ block: "start", behavior: "auto" });
  }

  return (
    <section id="course-reviews" aria-labelledby="course-reviews-title" className="scroll-mt-28 space-y-5 rounded-2xl border border-white/10 bg-[#101A34] p-4 sm:space-y-6 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><MessageSquare size={21} aria-hidden="true" /></span>
        <h2 id="course-reviews-title" className="text-xl font-bold tracking-tight text-white sm:text-2xl">Student reviews</h2>
      </div>

      {!summary ? <LoadingReviews summary /> : summary.error ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
          <p role="alert" className="text-sm text-slate-400">Ratings are temporarily unavailable.</p>
          <button type="button" className={action} onClick={() => setSummaryAttempt((v) => v + 1)}>Retry</button>
        </div>
      ) : summary.data && <RatingSummary summary={summary.data} />}

      <ReviewEditor courseId={courseId} />

      <div className="space-y-3">
        <h3 ref={reviewList} tabIndex={-1} className="scroll-mt-28 text-base font-semibold text-white focus:outline-none">What students say {data?.pagination.total ? <span className="font-normal text-slate-400">({data.pagination.total})</span> : null}</h3>
        {!list ? <LoadingReviews /> : list.error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
            <p role="alert" className="text-sm text-slate-400">Unable to load reviews.</p>
            <button type="button" className={action} onClick={() => setListAttempt((v) => v + 1)}>Retry</button>
          </div>
        ) : data?.reviews.length ? (
          <div className="space-y-3">{data.reviews.map((review) => <ReviewCard key={review.id} review={review} />)}</div>
        ) : <div className="rounded-xl border border-dashed border-white/15 px-4 py-7 text-center"><MessageSquare size={24} className="mx-auto text-slate-500" aria-hidden="true" /><p className="mt-2 text-sm font-medium text-slate-300">No published reviews yet</p></div>}

        {data && data.pagination.totalPages > 1 && (
          <nav aria-label="Review pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
            <button type="button" disabled={page <= 1} onClick={() => goToPage(page - 1)} className={action}><ChevronLeft size={16} aria-hidden="true" /> Previous</button>
            <span className="text-xs tabular-nums text-slate-400">Page {page} of {data.pagination.totalPages}</span>
            <button type="button" disabled={page >= data.pagination.totalPages} onClick={() => goToPage(page + 1)} className={action}>Next <ChevronRight size={16} aria-hidden="true" /></button>
          </nav>
        )}
      </div>
    </section>
  );
}
