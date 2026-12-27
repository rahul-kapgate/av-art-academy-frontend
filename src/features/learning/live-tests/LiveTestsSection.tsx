"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarClock, CheckCircle2, Clock, FileQuestion, RefreshCw, Video } from "lucide-react";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { ApiError, getApiErrorMessage } from "@/src/lib/api/apiError";
import type { Attempt, TestData } from "../mock-tests/api";
import TestScreen from "../mock-tests/TestScreen";
import ResultScreen from "../mock-tests/ResultScreen";
import { attemptDate } from "../mock-tests/resultStats";
import { liveTestApi, type LiveTestItem, type LiveTestList } from "./api";
import { countdown, liveAction, safeMeetingUrl, scheduleNow, until, type ScheduleClock } from "./schedule";

type View = { kind: "schedule" } | { kind: "exam"; data: TestData } | { kind: "result"; testId: string };
type Loaded = { page: number; data: LiveTestList; clock: ScheduleClock };

const statusStyle = {
  upcoming: "bg-cyan-400/10 text-cyan-300",
  live: "bg-emerald-400/10 text-emerald-300",
  ended: "bg-slate-400/10 text-slate-300",
  cancelled: "bg-red-400/10 text-red-300",
};

export default function LiveTestsSection({ courseId }: { courseId: string }) {
  const [view, setView] = useState<View>({ kind: "schedule" });
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<Loaded>();
  const [tick, setTick] = useState({ monotonic: 0, wall: 0 });
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [meeting, setMeeting] = useState<{ testId: string; url: string } | null>(null);
  const [confirmTest, setConfirmTest] = useState<LiveTestItem | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const actionRequest = useRef<AbortController | null>(null);
  const locked = useRef(false);
  const showingSchedule = view.kind === "schedule";

  useEffect(() => () => actionRequest.current?.abort(), []);

  useEffect(() => {
    if (!showingSchedule) return;
    const controller = new AbortController();
    let timer: number | undefined;
    let fetching = false;
    const refresh = async () => {
      if (fetching || controller.signal.aborted) return;
      fetching = true;
      window.clearTimeout(timer);
      try {
        const data = await liveTestApi.list(courseId, page, controller.signal);
        if (controller.signal.aborted) return;
        const moment = { monotonic: performance.now(), wall: Date.now() };
        setLoaded({ page, data, clock: { serverMs: Date.parse(data.serverNow), ...moment } });
        setTick(moment);
        setLoadError("");
      } catch (err) {
        if (!controller.signal.aborted) setLoadError(getApiErrorMessage(err));
      } finally {
        fetching = false;
        if (!controller.signal.aborted) timer = window.setTimeout(refresh, 10000);
      }
    };
    const update = () => setTick({ monotonic: performance.now(), wall: Date.now() });
    const interval = window.setInterval(update, 1000);
    const onFocus = () => { update(); void refresh(); };
    window.addEventListener("focus", onFocus);
    void refresh();
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [courseId, page, revision, showingSchedule]);

  const back = useCallback(() => {
    setView({ kind: "schedule" });
    setLoaded(undefined);
    setLoadError("");
    setActionError("");
    setRevision(n => n + 1);
  }, []);

  const finished = useCallback((attempt: Attempt) => {
    setNotice(attempt.status === "expired"
      ? "Time is up. Your saved answers were submitted."
      : "Your live test was submitted successfully. Results unlock after the scheduled end.");
    back();
  }, [back]);

  async function runAction(test: LiveTestItem, action: "start" | "resume" | "analysis") {
    if (locked.current || loadError) return;
    locked.current = true;
    const controller = new AbortController();
    actionRequest.current = controller;
    setBusy(test.id);
    setActionError("");
    try {
      if (action === "analysis") {
        const data = await liveTestApi.analysis(courseId, test.id, controller.signal);
        const url = safeMeetingUrl(data.url);
        if (!url) throw new ApiError("Invalid class link. Contact the academy.", 502);
        if (!controller.signal.aborted) setMeeting({ testId: test.id, url });
      } else {
        const data = await (action === "start" ? liveTestApi.start : liveTestApi.resume)(courseId, test.id, controller.signal);
        if (controller.signal.aborted) return;
        setMeeting(null);
        setNotice("");
        if (data.attempt.status === "in_progress") setView({ kind: "exam", data });
        else finished(data.attempt);
      }
    } catch (err) {
      if (!controller.signal.aborted) {
        setActionError(getApiErrorMessage(err));
        setRevision(n => n + 1);
      }
    } finally {
      locked.current = false;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  if (view.kind === "exam") return <TestScreen kind="live" courseId={courseId} key={view.data.attempt.id} initial={view.data} onFinished={finished} />;
  if (view.kind === "result") return <ResultScreen kind="live" courseId={courseId} key={view.testId} attemptId={view.testId} onBack={back} />;

  const current = loaded?.page === page ? loaded : undefined;
  const now = current ? scheduleNow(current.clock, tick.monotonic, tick.wall) : 0;
  const disabled = Boolean(busy || loadError);
  const selected = current?.data.tests.find(test => test.id === confirmTest?.id);
  return <section className="space-y-4">
    <header className={`${panelClass} flex flex-wrap items-center justify-between gap-3`}>
      <div><h2 className="flex items-center gap-2 text-xl font-bold"><CalendarClock className="size-6 text-cyan-300" aria-hidden="true" /> Live Tests</h2><p className="mt-1 text-sm text-slate-400">Scheduled exams and analysis classes</p></div>
      <button type="button" className={`${secondaryButton} gap-2`} disabled={Boolean(busy)} onClick={() => setRevision(n => n + 1)}><RefreshCw className="size-4" aria-hidden="true" /> Refresh</button>
    </header>
    {notice && <Message type="success">{notice}</Message>}
    {loadError && <Message type="error">{loadError} Refresh the schedule to continue.</Message>}
    {actionError && <Message type="error">{actionError}</Message>}
    {!current ? (!loadError && <div className={panelClass}><LoadingState>Loading live tests…</LoadingState></div>) : <>
      {!current.data.tests.length && <div className={panelClass}><Message>No live tests are scheduled on this page.</Message></div>}
      {current.data.tests.map(test => {
        const action = liveAction(test);
        const startsIn = until(test.startsAt, now);
        const endsIn = until(test.endsAt, now);
        const analysisIn = test.analysisAt ? until(test.analysisAt, now) : null;
        return <article key={test.id} className={`${panelClass} space-y-4`}>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h3 className="min-w-0 flex-1 break-words text-lg font-bold">{test.title}</h3>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusStyle[test.state]}`}>{test.state === "ended" ? "Completed" : test.state}</span>
          </div>
          {test.description && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{test.description}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[#080d1d] p-3"><p className="text-xs text-slate-400">Starts (IST)</p><p className="mt-1 text-sm font-semibold">{attemptDate(test.startsAt)}</p></div>
            <div className="rounded-xl bg-[#080d1d] p-3"><p className="text-xs text-slate-400">Ends (IST)</p><p className="mt-1 text-sm font-semibold">{attemptDate(test.endsAt)}</p></div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-300">
            <span className="flex items-center gap-2"><FileQuestion className="size-4 text-cyan-300" aria-hidden="true" />{test.totalQuestions} questions</span>
            <span className="flex items-center gap-2"><Clock className="size-4 text-cyan-300" aria-hidden="true" />{test.durationMinutes} min</span>
            <span>{test.totalQuestions * test.marksPerCorrect} marks</span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
            <div className="min-w-0 text-sm text-slate-300">
              {action === "upcoming" ? <><p className="text-slate-400">Starts in</p><p className="mt-1 font-semibold tabular-nums text-cyan-300">{startsIn ? countdown(startsIn) : "Checking schedule…"}</p></>
                : action === "start" || action === "resume" ? <><p className="text-slate-400">Time until test closes</p><p className="mt-1 font-semibold tabular-nums text-emerald-300">{endsIn ? countdown(endsIn) : "Checking deadline…"}</p></>
                : action === "waiting" ? <><p className="flex items-center gap-2 font-medium"><CheckCircle2 className="size-4 text-emerald-300" aria-hidden="true" />{test.attempt?.status === "expired" ? "Time expired" : test.attempt?.status === "submitted" ? "Submitted" : "Finalizing saved answers"}</p><p className="mt-1 text-xs text-slate-400">{endsIn ? `Results unlock in ${countdown(endsIn)}` : "Waiting for the server to release results."}</p></>
                : action === "result" ? <p className="text-emerald-300">Result available · {test.attempt?.score ?? "—"} / {test.totalQuestions * test.marksPerCorrect}</p>
                : action === "missed" ? "The test ended before you joined." : "This test was cancelled."}
            </div>
            {action === "start" && <button className={primaryButton} disabled={disabled || endsIn === 0} onClick={() => { setConfirmTest(test); dialog.current?.showModal(); }}>Start test</button>}
            {action === "resume" && <button className={primaryButton} disabled={disabled || endsIn === 0} onClick={() => void runAction(test, "resume")}>{busy === test.id ? "Opening…" : "Resume test"}</button>}
            {action === "result" && <button className={primaryButton} disabled={disabled} onClick={() => { setNotice(""); setView({ kind: "result", testId: test.id }); }}>View result</button>}
          </div>
          {test.analysisAt && test.state !== "cancelled" && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/5 p-4">
            <div><h4 className="flex items-center gap-2 font-semibold"><Video className="size-4 text-cyan-300" aria-hidden="true" /> Analysis class</h4><p className="mt-1 text-sm text-slate-300">{attemptDate(test.analysisAt)} IST</p>
              {!test.analysisAvailable && <p className="mt-1 text-xs text-slate-400">{analysisIn ? `Starts in ${countdown(analysisIn)}` : "Class link is not available yet."}</p>}</div>
            {test.analysisAvailable && (meeting?.testId === test.id && !loadError
              ? <a className={primaryButton} href={meeting.url} target="_blank" rel="noopener noreferrer">Join class</a>
              : <button className={secondaryButton} disabled={disabled} onClick={() => void runAction(test, "analysis")}>{busy === test.id ? "Opening…" : "Get class link"}</button>)}
          </div>}
        </article>;
      })}
      {(current.data.pagination.totalPages > 1 || page > 1) && <nav aria-label="Live test pages" className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400">
        <button className={secondaryButton} disabled={page <= 1 || Boolean(busy)} onClick={() => { setMeeting(null); setPage(p => p - 1); }}>Previous</button>
        <span>Page {page} of {Math.max(1, current.data.pagination.totalPages)}</span>
        <button className={secondaryButton} disabled={page >= current.data.pagination.totalPages || Boolean(busy)} onClick={() => { setMeeting(null); setPage(p => p + 1); }}>Next</button>
      </nav>}
    </>}
    <dialog ref={dialog} onClose={() => setConfirmTest(null)} aria-labelledby="live-start-title" className={`${panelClass} fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 text-white backdrop:bg-black/70`}>
      <h3 id="live-start-title" className="text-lg font-bold">Start live test?</h3>
      {confirmTest && <><p className="break-words font-semibold">{confirmTest.title}</p><ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300"><li>All students have the same paper and deadline: {attemptDate(confirmTest.endsAt)} IST.</li><li>Joining late gives you only the remaining time. You have one attempt.</li><li>Answers save automatically; leaving or refreshing does not pause the timer.</li><li>Results become available after the scheduled deadline.</li></ul></>}
      <div className="flex flex-wrap gap-2">
        <button autoFocus className={secondaryButton} onClick={() => dialog.current?.close()}>Cancel</button>
        <button className={primaryButton} disabled={disabled || !selected || liveAction(selected) !== "start" || until(selected.endsAt, now) === 0} onClick={() => { if (selected) { dialog.current?.close(); void runAction(selected, "start"); } }}>Start now</button>
      </div>
    </dialog>
  </section>;
}
