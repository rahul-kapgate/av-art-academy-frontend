"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Clock3, MessageSquarePlus, Star, X } from "lucide-react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { ApiError, getApiErrorMessage } from "@/src/lib/api/apiError";
import { reviewApi, type Mine, type ReviewRating, type OwnReview } from "../review-api";
import ReviewStars from "./ReviewStars";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/5 focus-visible:outline-2 focus-visible:outline-cyan-300 disabled:opacity-50";
const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-50";
const ratingLabels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

export default function ReviewEditor({ courseId }: { courseId: string }) {
  const { user, isInitializing } = useAuth();
  if (isInitializing) return <div role="status" aria-label="Checking review eligibility" className="h-20 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" />;
  if (!user?.id) return null;

  return <SignedIn key={`${user.id}:${courseId}`} courseId={courseId} />;
}

function SignedIn({ courseId }: { courseId: string }) {
  const [attempt, setAttempt] = useState(0);
  const [response, setResponse] = useState<{ attempt: number; data?: Mine; error?: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    reviewApi.mine(courseId, controller.signal).then(
      (data) => { if (!controller.signal.aborted) setResponse({ attempt, data }); },
      (error) => { if (!controller.signal.aborted) setResponse({ attempt, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, attempt]);

  if (response?.attempt !== attempt) return <div role="status" aria-label="Checking review eligibility" className="h-20 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" />;
  if (response.error) return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 p-4">
      <p role="alert" className="text-sm text-slate-300">{response.error}</p>
      <button type="button" className={secondaryButton} onClick={() => setAttempt((v) => v + 1)}>Retry</button>
    </div>
  );
  const mine = response.data;
  if (!mine) return null;
  // A submitted review is read-only, even when pending or rejected or when access has expired.
  if (mine.review) return <SubmittedReview review={mine.review} />;
  // Keep the server's per-course enrollment check as the source of truth.
  if (!mine.canReview) return null;

  return (
    <SubmissionForm
      courseId={courseId}
      onSubmitted={(review) => setResponse({ attempt, data: { canReview: false, review } })}
      onEligibilityChanged={() => setAttempt((v) => v + 1)}
    />
  );
}

function SubmittedReview({ review }: { review: OwnReview }) {
  const status = {
    approved: { title: "Published", message: "Your review is visible on this course.", classes: "bg-emerald-400/10 text-emerald-300", Icon: CheckCircle2 },
    pending: { title: "Pending approval", message: "Your review has been submitted and is awaiting approval.", classes: "bg-amber-400/10 text-amber-300", Icon: Clock3 },
    rejected: { title: "Not published", message: "Your review was not approved for publication.", classes: "bg-red-400/10 text-red-300", Icon: X },
  }[review.status];
  const StatusIcon = status.Icon;

  return (
    <aside className="min-w-0 space-y-3 rounded-xl border border-white/10 bg-[#0b1225] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-sm font-semibold text-white sm:text-base">Your review</h3>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${status.classes}`}>
          <StatusIcon size={13} aria-hidden="true" /> {status.title}
        </span>
      </div>
      <ReviewStars rating={review.rating} />
      <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">{review.reviewText}</p>
      <p role="status" className="text-xs leading-5 text-slate-400">{status.message}</p>
      {review.status === "rejected" && review.rejectionReason && (
        <p className="whitespace-pre-wrap break-words rounded-lg bg-red-400/5 p-3 text-sm text-red-200">
          <span className="font-medium">Feedback: </span>{review.rejectionReason}
        </p>
      )}
    </aside>
  );
}

function SubmissionForm({
  courseId, onSubmitted, onEligibilityChanged,
}: {
  courseId: string;
  onSubmitted: (review: OwnReview) => void;
  onEligibilityChanged: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState<ReviewRating | 0>(0);
  const [reviewText, setReviewText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function submit() {
    if (!rating || !reviewText.trim() || submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError("");
    try {
      const { review } = await reviewApi.submit(courseId, { rating, reviewText: reviewText.trim() });
      onSubmitted(review);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 409 || err.status === 403)) {
        // Enrollment changes and concurrent submissions are resolved by re-reading the server.
        onEligibilityChanged();
        return;
      }
      setError(getApiErrorMessage(err));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-cyan-400/20 bg-[#0b172b]">
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-cyan-400/10 text-cyan-300"><MessageSquarePlus size={20} aria-hidden="true" /></span>
          <div className="min-w-0">
            <h3 className="font-semibold text-white">Share your experience</h3>
            <p className="mt-1 text-sm leading-5 text-slate-400">Help other students choose their course.</p>
          </div>
        </div>
        <button type="button" aria-expanded={open} aria-controls={`review-form-${courseId}`} className={open ? secondaryButton : primaryButton} disabled={busy} onClick={() => setOpen((value) => !value)}>
          {open ? "Close" : "Write a review"}
        </button>
      </div>
      {open && (
        <form id={`review-form-${courseId}`} onSubmit={(event) => { event.preventDefault(); void submit(); }} className="space-y-4 border-t border-cyan-400/10 p-4 sm:p-5">
          <fieldset disabled={busy}>
            <legend className="text-sm font-medium text-slate-200">Your rating</legend>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div role="group" aria-label="Choose a rating" className="flex items-center gap-1">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    key={n} type="button" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} aria-pressed={rating === n}
                    className={`grid size-11 place-items-center rounded-lg transition hover:bg-amber-400/10 focus-visible:outline-2 focus-visible:outline-amber-300 ${n <= rating ? "text-amber-400" : "text-slate-500"}`}
                    onClick={() => setRating(n)}
                  >
                    <Star size={28} strokeWidth={1.5} className={n <= rating ? "fill-current" : ""} aria-hidden="true" />
                  </button>
                ))}
              </div>
              {rating > 0 && <span className="text-sm font-medium text-amber-300">{ratingLabels[rating]}</span>}
            </div>
            <div className="mt-4">
              <label htmlFor={`review-text-${courseId}`} className="block text-sm font-medium text-slate-200">Your feedback</label>
              <textarea
                id={`review-text-${courseId}`} required maxLength={2000} rows={4} value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                placeholder="What did you learn? How was your experience with this course?"
                className="mt-2 block w-full resize-y rounded-lg border border-white/15 bg-[#101a2f] p-3 text-sm leading-6 text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
              />
              <p className="mt-1 text-right text-xs tabular-nums text-slate-400">{reviewText.length} / 2000</p>
            </div>
          </fieldset>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="max-w-sm text-xs leading-5 text-slate-400">You can submit one review per course. It cannot be edited after submission and will be published after approval.</p>
            <button type="submit" disabled={busy || !rating || !reviewText.trim()} className={primaryButton}>
              {busy ? "Submitting…" : "Submit review"}
            </button>
          </div>
          {error && <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-sm text-red-300">{error}</p>}
        </form>
      )}
    </div>
  );
}
