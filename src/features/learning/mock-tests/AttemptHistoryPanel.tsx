"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { getTestApi, type PracticeTestKind, type Attempt, type AttemptHistory } from "./api";
import { accuracy, attemptDate, elapsedLabel, maxScore } from "./resultStats";

export default function AttemptHistoryPanel({ courseId, disabled, onReview, onResume, kind = "mock" }: {
  courseId: string; kind?: PracticeTestKind; disabled: boolean; onReview: (attempt: Attempt) => void; onResume: () => void;
}) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ page: number; revision: number; data?: AttemptHistory; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    getTestApi(kind).history(courseId, page, controller.signal).then(
      data => { if (!controller.signal.aborted) setLoaded({ page, revision, data }); },
      error => { if (!controller.signal.aborted) setLoaded({ page, revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, page, revision, kind]);

  const current = loaded?.page === page && loaded.revision === revision ? loaded : undefined;
  const data = current?.data;

  return <section className={panelClass}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-xl font-bold"><History className="size-5 text-cyan-300" aria-hidden="true" /> Attempt history</h2>
      <button type="button" className={secondaryButton} disabled={disabled || !current} onClick={() => setRevision(v => v + 1)}>Refresh</button>
    </div>
    {!current ? <LoadingState kind="list">Loading past attempts…</LoadingState> : current.error || !data ? <div className="space-y-3"><Message type="error">{current.error || "History unavailable."}</Message><button className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button></div> :
      <>
        {!data.attempts.length ? <p className="rounded-xl bg-[#080d1d] p-4 text-sm text-slate-400">No attempts on this page.</p> :
          <div className="space-y-3">
            {data.attempts.map(attempt => {
              const active = attempt.status === "in_progress";
              const value = accuracy(attempt.correctCount ?? 0, attempt.incorrectCount ?? 0);
              return <article key={attempt.id} className="rounded-xl border border-white/10 bg-[#080d1d] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>{kind === "pyq" && <p className="font-semibold">{attempt.paperTitle || "PYQ paper"} · {attempt.paperYear}{attempt.examDay != null ? ` · Day ${attempt.examDay}` : ""}</p>}<p className={kind === "pyq" ? "mt-1 text-sm text-slate-400" : "font-semibold"}>{attemptDate(attempt.startedAt)} IST</p><p className="mt-1 text-xs text-slate-400">{active ? "Timer is still running" : `Time taken: ${elapsedLabel(attempt)}`}</p></div>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-amber-400/10 text-amber-300" : attempt.status === "expired" ? "bg-slate-400/10 text-slate-300" : "bg-emerald-400/10 text-emerald-300"}`}>{active ? "In progress" : attempt.status === "expired" ? "Time expired" : "Submitted"}</span>
                </div>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
                  {!active && <div className="flex flex-wrap gap-5 text-sm text-slate-400">
                    <div>Score<strong className="block text-xl text-cyan-300">{attempt.score ?? "—"}<span className="text-sm text-slate-400"> / {maxScore(attempt)}</span></strong></div>
                    <div>Accuracy<strong className="block text-xl text-white">{value === null ? "—" : `${value}%`}</strong></div>
                  </div>}
                  <button type="button" className={secondaryButton} disabled={disabled} onClick={() => active ? onResume() : onReview(attempt)}>{active ? "Resume test" : "View result"}<ChevronRight className="ml-1 size-4" aria-hidden="true" /></button>
                </div>
              </article>;
            })}
          </div>}
        {data.pagination.totalPages > 1 || page > 1 ? <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
          <button className={secondaryButton} disabled={disabled || page <= 1} onClick={() => setPage(v => v - 1)}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
          <p>Page {page} of {Math.max(1, data.pagination.totalPages)} · {data.pagination.total} attempts</p>
          <button className={secondaryButton} disabled={disabled || page >= data.pagination.totalPages} onClick={() => setPage(v => v + 1)}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
        </div> : null}
      </>}
  </section>;
}
