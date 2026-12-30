"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, CalendarDays, Clock, FileQuestion } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { pyqTestApi, type Attempt, type PyqAvailability, type TestData } from "../mock-tests/api";
import TestScreen from "../mock-tests/TestScreen";
import ResultScreen from "../mock-tests/ResultScreen";
import AttemptHistoryPanel from "../mock-tests/AttemptHistoryPanel";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: PyqAvailability }
  | { kind: "test"; data: TestData }
  | { kind: "finished"; attempt: Attempt };

export default function PyqTestsSection({ courseId }: { courseId: string }) {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [revision, setRevision] = useState(0);
  const [year, setYear] = useState("all");
  const [starting, setStarting] = useState<string | null>(null);
  const [startError, setStartError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const lock = useRef(false);

  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    async function load() {
      try {
        const data = await pyqTestApi.availability(courseId, request.signal);
        if (data.activeAttempt) {
          const test = await pyqTestApi.resume(courseId, data.activeAttempt.id, request.signal);
          if (!request.signal.aborted) setView(test.attempt.status === "in_progress" ? { kind: "test", data: test } : { kind: "finished", attempt: test.attempt });
        } else if (!request.signal.aborted) setView({ kind: "ready", data });
      } catch (error) {
        if (!request.signal.aborted) setView({ kind: "error", message: getApiErrorMessage(error) });
      }
    }
    void load();
    return () => request.abort();
  }, [courseId, revision]);

  function reload() {
    setView({ kind: "loading" });
    setStartError("");
    setRevision(v => v + 1);
  }

  async function start(paperId: string) {
    if (lock.current || view.kind !== "ready" || !view.data.papers.some(p => p.id === paperId)) return;
    const signal = controller.current?.signal;
    if (!signal || signal.aborted) return;
    lock.current = true;
    setStarting(paperId);
    setStartError("");
    try {
      const data = await pyqTestApi.start(courseId, paperId, signal);
      if (!signal.aborted) setView(data.attempt.status === "in_progress" ? { kind: "test", data } : { kind: "finished", attempt: data.attempt });
    } catch (error) {
      if (!signal.aborted) setStartError(getApiErrorMessage(error));
    } finally {
      lock.current = false;
      if (!signal.aborted) setStarting(null);
    }
  }

  if (view.kind === "test") return <TestScreen kind="pyq" key={view.data.attempt.id} courseId={courseId} initial={view.data} onFinished={attempt => setView({ kind: "finished", attempt })} />;
  if (view.kind === "finished") return <ResultScreen kind="pyq" key={view.attempt.id} courseId={courseId} attemptId={view.attempt.id} onBack={reload} />;

  const papers = view.kind === "ready" ? view.data.papers : [];
  const years = Array.from(new Set(papers.map(p => p.year))).sort((a, b) => b - a);
  const activeYear = years.some(y => String(y) === year) ? year : "all";
  const visible = papers.filter(p => activeYear === "all" || String(p.year) === activeYear);

  return <div className="space-y-5">
    <section className={panelClass}>
      <h2 className="flex items-center gap-3 text-xl font-bold"><FileQuestion className="size-6 text-cyan-300" aria-hidden="true" /> PYQ Tests</h2>
      <p className="mt-2 text-sm text-slate-300">Practice previous-year question papers in their original order.</p>
      {view.kind === "loading" ? <div className="mt-5"><LoadingState kind="rows">Loading question papers…</LoadingState></div>
        : view.kind === "error" ? <div className="mt-5 space-y-3"><Message type="error">{view.message}</Message><button className={secondaryButton} onClick={reload}>Retry</button></div>
        : <>
          <div className="my-5 rounded-xl border border-cyan-400/15 bg-cyan-400/5 p-4 text-sm leading-6 text-slate-300">
            <h3 className="mb-1 font-semibold text-white">Before you start</h3>
            <ul className="list-disc space-y-1 pl-5">
              <li>Each paper has its own question count, marks and time limit.</li>
              <li>Answers save automatically. The timer continues if you refresh or leave.</li>
              <li>Correct answers earn the configured marks; no negative marking.</li>
            </ul>
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-400">{visible.length} {visible.length === 1 ? "paper" : "papers"} available</p>
            <label className="flex items-center gap-2 text-sm text-slate-300">Year
              <select value={activeYear} disabled={Boolean(starting)} onChange={e => setYear(e.target.value)} className="min-h-10 rounded-lg border border-white/15 bg-[#080d1d] px-3 text-white focus-visible:outline-2 focus-visible:outline-cyan-400">
                <option value="all">All years</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </label>
          </div>
          {startError && <div className="mb-4 space-y-2"><Message type="error">{startError}</Message><button className={secondaryButton} onClick={reload}>Refresh papers / resume test</button></div>}
          {!visible.length ? <Message>No published PYQ papers are assigned to this course yet.</Message> : <div className="grid gap-3 sm:grid-cols-2">
            {visible.map(paper => <article key={paper.id} className="flex min-w-0 flex-col rounded-xl border border-white/10 bg-[#080d1d] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-cyan-300"><CalendarDays className="size-4" aria-hidden="true" /> {paper.year}{paper.examDay != null ? ` · Day ${paper.examDay}` : ""}</p>
              <h3 className="mt-2 break-words text-lg font-semibold leading-snug">{paper.title}</h3>
              <div className="my-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
                <span className="flex items-center gap-1.5"><BookOpen className="size-4 text-cyan-300" aria-hidden="true" />{paper.totalQuestions} questions</span>
                <span className="flex items-center gap-1.5"><Clock className="size-4 text-cyan-300" aria-hidden="true" />{paper.durationMinutes} min</span>
                <span>{paper.totalMarks} marks</span>
              </div>
              <button type="button" disabled={Boolean(starting)} className={`${primaryButton} mt-auto w-full`} aria-label={`Start ${paper.title}, ${paper.year}${paper.examDay != null ? `, day ${paper.examDay}` : ""}`} onClick={() => start(paper.id)}>{starting === paper.id ? "Starting…" : "Start test"}</button>
            </article>)}
          </div>}
        </>}
    </section>
    {view.kind === "ready" && <AttemptHistoryPanel kind="pyq" courseId={courseId} disabled={Boolean(starting)} onReview={attempt => setView({ kind: "finished", attempt })} onResume={reload} />}
  </div>;
}
