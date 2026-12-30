"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardList, Clock, Shuffle } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { mockTestApi, type Availability, type Attempt, type TestData } from "./api";
import TestScreen from "./TestScreen";
import AttemptHistoryPanel from "./AttemptHistoryPanel";
import ResultScreen from "./ResultScreen";

type View =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: Availability }
  | { kind: "test"; data: TestData }
  | { kind: "finished"; attempt: Attempt };

export default function MockTestsSection({ courseId }: { courseId: string }) {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [revision, setRevision] = useState(0);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const startLock = useRef(false);
  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    async function load() {
      try {
        const data = await mockTestApi.availability(courseId, request.signal);
        if (data.activeAttempt) {
          const test = await mockTestApi.resume(courseId, data.activeAttempt.id, request.signal);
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

  async function start() {
    if (startLock.current || view.kind !== "ready" || !view.data.ready) return;
    const signal = controller.current?.signal;
    if (!signal || signal.aborted) return;
    startLock.current = true;
    setStarting(true);
    setStartError("");
    try {
      const data = await mockTestApi.start(courseId, signal);
      if (!signal.aborted) setView(data.attempt.status === "in_progress" ? { kind: "test", data } : { kind: "finished", attempt: data.attempt });
    } catch (error) {
      if (!signal.aborted) setStartError(getApiErrorMessage(error));
    } finally {
      startLock.current = false;
      if (!signal.aborted) setStarting(false);
    }
  }

  if (view.kind === "test") return <TestScreen key={view.data.attempt.id} courseId={courseId} initial={view.data} onFinished={attempt => setView({ kind: "finished", attempt })} />;
  if (view.kind === "finished") return <ResultScreen key={view.attempt.id} courseId={courseId} attemptId={view.attempt.id} onBack={reload} />;
  return <div className="space-y-5"><section className={panelClass}>
    <h2 className="flex items-center gap-3 text-xl font-bold"><ClipboardList className="size-6 text-cyan-300" aria-hidden="true" /> Mock Tests</h2>
    {view.kind === "loading" ? <div className="mt-5"><LoadingState kind="list">Checking test availability…</LoadingState></div>
      : view.kind === "error" ? <div className="mt-5 space-y-3"><Message type="error">{view.message}</Message><button className={secondaryButton} onClick={reload}>Retry</button></div>
      : <>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">Practice with a fresh set of randomly selected questions in every new attempt.</p>
        <div className="my-5 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-[#080d1d] p-4"><Shuffle className="size-5 text-cyan-300" aria-hidden="true" /><div className="text-sm text-slate-400"><strong className="block text-lg text-white">{view.data.config.questionsPerTest}</strong>Questions</div></div>
          <div className="flex items-center gap-3 rounded-xl bg-[#080d1d] p-4"><Clock className="size-5 text-cyan-300" aria-hidden="true" /><div className="text-sm text-slate-400"><strong className="block text-lg text-white">{view.data.config.durationMinutes} minutes</strong>Time limit</div></div>
        </div>
        <div className="space-y-2 text-sm leading-6 text-slate-300">
          <h3 className="font-semibold text-white">Before you start</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>{view.data.config.marksPerCorrect} mark per correct answer. {view.data.config.negativeMarking === 0 ? "No negative marking." : `Negative marking: ${view.data.config.negativeMarking}.`}</li>
            <li>Answers are saved automatically. You can revisit questions and flag them for review.</li>
            <li>The timer continues even when you close or refresh the page.</li>
            <li>When time runs out, the server evaluates your saved answers.</li>
          </ul>
        </div>
        {!view.data.ready && <div className="mt-5 space-y-3"><Message>{view.data.reason || "The question bank is not ready yet."}</Message><button className={secondaryButton} onClick={reload}>Check availability</button></div>}
        {startError && <div className="mt-4 space-y-2"><Message type="error">{startError}</Message><button className={secondaryButton} onClick={reload}>Refresh availability</button></div>}
        <button type="button" disabled={!view.data.ready || starting} className={`${primaryButton} mt-5 w-full sm:w-auto`} onClick={start}>{starting ? "Starting…" : "Start Mock Test"}</button>
      </>}
  </section>
    {view.kind === "ready" && <AttemptHistoryPanel courseId={courseId} disabled={starting} onReview={attempt => setView({ kind: "finished", attempt })} onResume={reload} />}
  </div>;
}
