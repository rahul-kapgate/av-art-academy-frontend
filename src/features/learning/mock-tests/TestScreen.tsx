"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Clock, Flag } from "lucide-react";
import { ApiError, getApiErrorMessage } from "@/src/lib/api/apiError";
import { Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { getTestApi, type TestKind, type AnswerPatch, type Attempt, type TestData } from "./api";
import { anchorClock, formatTimer, remainingSeconds } from "./clock";
import QuestionImage from "./QuestionImage";

type Pending = { questionId: string; patch: AnswerPatch };

export default function TestScreen({ courseId, initial, onFinished, kind = "mock" }: { courseId: string; initial: TestData; kind?: TestKind; onFinished: (attempt: Attempt) => void }) {
  const api = getTestApi(kind);
  const [data, setData] = useState(initial);
  const [index, setIndex] = useState(() => Math.max(0, initial.questions.findIndex(q => q.selectedOptionId === null)));
  const [anchor, setAnchor] = useState(() => anchorClock(initial.attempt));
  const [seconds, setSeconds] = useState(() => remainingSeconds(anchor));
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState<"save" | "check" | "submit" | null>(null);
  const [error, setError] = useState("");
  const [checkRequired, setCheckRequired] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const submissionDialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const request = useRef<AbortController | null>(null);
  // Live tests use the scheduled test ID in their endpoint paths.
  const attemptId = initial.attempt.liveTestId ?? initial.attempt.id;

  useEffect(() => {
    const controller = new AbortController();
    request.current = controller;
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const tick = () => setSeconds(remainingSeconds(anchor));
    const timer = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
    };
  }, [anchor]);

  const syncClock = useCallback((attempt: Attempt) => {
    const next = anchorClock(attempt);
    setAnchor(next);
    setSeconds(remainingSeconds(next));
  }, []);

  const checkServer = useCallback(async () => {
    const signal = request.current?.signal;
    if (lock.current || !signal || signal.aborted) return;
    lock.current = true;
    submissionDialog.current?.close();
    setBusy("check");
    setError("");
    try {
      const fresh = await api.resume(courseId, attemptId, signal);
      if (signal.aborted) return;
      if (fresh.attempt.status !== "in_progress") { onFinished(fresh.attempt); return; }
      setData(fresh);
      syncClock(fresh.attempt);
      setPending(null);
      setCheckRequired(false);
    } catch (err) {
      if (!signal.aborted) { setCheckRequired(true); setError(getApiErrorMessage(err)); }
    } finally {
      lock.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }, [api, courseId, attemptId, onFinished, syncClock]);

  // The server decides whether the deadline has actually passed. A clock
  // skew or rounded countdown can never cause an early manual submission.
  useEffect(() => {
    if (seconds !== 0 || busy || checkRequired) return;
    const task = window.setTimeout(() => { void checkServer(); }, 0);
    return () => window.clearTimeout(task);
  }, [seconds, busy, checkRequired, checkServer]);

  useEffect(() => {
    if (!pending && !busy) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending, busy]);

  async function save(change: Pending) {
    const signal = request.current?.signal;
    if (lock.current || !signal || signal.aborted || checkRequired || remainingSeconds(anchor) === 0) return;
    lock.current = true;
    setPending(change);
    setBusy("save");
    setError("");
    try {
      const saved = await api.save(courseId, attemptId, change.questionId, change.patch, signal);
      if (signal.aborted) return;
      if (saved.attempt.status !== "in_progress") { onFinished(saved.attempt); return; }
      setData(old => ({ attempt: { ...old.attempt, ...saved.attempt, durationMinutes: old.attempt.durationMinutes }, questions: old.questions.map(q => q.id === saved.question.id ? saved.question : q) }));
      syncClock(saved.attempt);
      setPending(null);
    } catch (err) {
      if (!signal.aborted) {
        setError(getApiErrorMessage(err));
        if (err instanceof ApiError && [401, 403, 404, 409].includes(err.status)) setCheckRequired(true);
      }
    } finally {
      lock.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }

  async function submit() {
    const signal = request.current?.signal;
    if (lock.current || pending || checkRequired || !signal || signal.aborted || remainingSeconds(anchor) === 0) return;
    lock.current = true;
    setBusy("submit");
    submissionDialog.current?.close();
    setConfirm(false);
    setError("");
    try {
      const result = await api.submit(courseId, attemptId, signal);
      if (!signal.aborted) onFinished(result.attempt);
    } catch (err) {
      if (!signal.aborted) { setError(getApiErrorMessage(err)); setCheckRequired(true); }
    } finally {
      lock.current = false;
      if (!signal.aborted) setBusy(null);
    }
  }

  function openConfirmation() {
    submissionDialog.current?.showModal();
    setConfirm(true);
  }

  const question = data.questions[index];
  if (!question) return <Message type="error">No questions available for this attempt.</Message>;
  const display = pending?.questionId === question.id ? { ...question, ...pending.patch } : question;
  const answered = data.questions.filter(q => q.selectedOptionId !== null).length;
  const marked = data.questions.filter(q => q.markedForReview).length;
  const disabled = Boolean(busy || pending || checkRequired || seconds === 0 || confirm);
  const blockedNavigation = Boolean(pending || busy || confirm || checkRequired || seconds === 0);

  return <section className="space-y-4">
    <header className={`${panelClass} flex flex-wrap items-center justify-between gap-3`}>
      <div><h2 className="text-xl font-bold">{kind === "live" ? data.attempt.liveTestTitle || "Live Test" : kind === "pyq" ? data.attempt.paperTitle || "PYQ Test" : kind === "free" ? "Free Mock Test" : "Mock Test"}</h2>{kind === "pyq" && <p className="mt-1 text-sm text-slate-400">{data.attempt.paperYear}{data.attempt.examDay != null ? ` · Day ${data.attempt.examDay}` : ""} · {data.attempt.totalMarks} marks</p>}<p className="mt-1 text-sm text-slate-400">{answered} of {data.questions.length} answered</p></div>
      <div className={`flex items-center gap-2 rounded-xl border px-4 py-2 ${seconds <= 300 ? "border-red-400/30 bg-red-400/10 text-red-300" : "border-cyan-400/20 bg-cyan-400/10 text-cyan-300"}`}>
        <Clock className="size-5" aria-hidden="true" /><div><p className="text-xs">Time remaining</p><p role="timer" className="text-2xl font-bold tabular-nums">{formatTimer(seconds)}</p></div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400 transition-all" style={{ width: `${answered / data.questions.length * 100}%` }} /></div>
    </header>
    {kind === "free" && (
      <details className="rounded-xl border border-white/10 bg-[#10192f] px-4 py-2 text-sm text-slate-300">
        <summary className="cursor-pointer rounded py-2 font-semibold text-cyan-300 focus-visible:outline-2 focus-visible:outline-cyan-400">How to use the mock test</summary>
        <ul className="list-disc space-y-1 pb-3 pl-5 text-xs leading-relaxed sm:text-sm">
          <li>Choose an answer to save it. Use Next, Previous or the question navigator to move around.</li>
          <li>Mark a question for review if you want to return to it. You can change your answers until you finish.</li>
          <li>Submit when you are done. Saved answers are finalized automatically when the timer runs out.</li>
        </ul>
      </details>
    )}
    {(error || checkRequired || seconds === 0) && <div className="space-y-2">
      <Message type={error ? "error" : "info"}>{error || "Time is up. Checking your saved answers with the server…"}</Message>
      {(checkRequired || seconds === 0) && !busy && <button className={secondaryButton} onClick={checkServer}>Check test status</button>}
      {pending && !checkRequired && seconds > 0 && !busy && <div className="flex flex-wrap gap-2"><button className={primaryButton} onClick={() => save(pending)}>Retry save</button><button className={secondaryButton} onClick={checkServer}>Reload saved answers</button></div>}
    </div>}
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
      <div className={`${panelClass} min-w-0 space-y-5`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">Question {question.position} of {data.questions.length}{question.marks != null && <span className="ml-2 text-xs font-normal text-slate-400">({question.marks} mark{question.marks === 1 ? "" : "s"})</span>}</h3>
          <span role="status" className="text-xs text-slate-400">{busy === "save" ? "Saving…" : pending ? "Not saved" : "Answers saved"}</span>
        </div>
        <p className="whitespace-pre-wrap break-words text-lg font-medium leading-relaxed">{question.questionText}</p>
        {question.hasImage && <QuestionImage kind={kind} key={question.id} courseId={courseId} attemptId={attemptId} questionId={question.id} />}
        <fieldset disabled={disabled} className="space-y-3 disabled:opacity-70">
          <legend className="sr-only">Select an answer</legend>
          {question.options.map((option, i) => {
            const selected = display.selectedOptionId === option.id;
            return <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition focus-within:outline-2 focus-within:outline-cyan-300 ${selected ? "border-cyan-400 bg-cyan-400/10 text-white" : "border-white/10 bg-[#080d1d] text-slate-200 hover:border-white/30"}`}>
              <input type="radio" name={`answer-${question.id}`} checked={selected} onChange={() => save({ questionId: question.id, patch: { selectedOptionId: option.id } })} className="mt-1 size-4 shrink-0 accent-cyan-400" />
              <span className="min-w-0 whitespace-pre-wrap break-words"><span className="mr-2 font-semibold text-slate-400">{String.fromCharCode(65 + i)}.</span>{option.text}</span>
            </label>;
          })}
        </fieldset>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondaryButton} disabled={disabled || display.selectedOptionId === null} onClick={() => save({ questionId: question.id, patch: { selectedOptionId: null } })}>Clear answer</button>
          <button type="button" className={`${secondaryButton} gap-2 ${display.markedForReview ? "border-amber-400/50 text-amber-300" : ""}`} aria-pressed={display.markedForReview} disabled={disabled} onClick={() => save({ questionId: question.id, patch: { markedForReview: !display.markedForReview } })}><Flag className="size-4" aria-hidden="true" />{display.markedForReview ? "Remove flag" : "Mark for review"}</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <button type="button" className={`${secondaryButton} gap-1`} disabled={blockedNavigation || index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft className="size-4" aria-hidden="true" />Previous</button>
          {index < data.questions.length - 1 ? <button type="button" className={`${primaryButton} gap-1`} disabled={blockedNavigation} onClick={() => setIndex(i => i + 1)}>Next<ChevronRight className="size-4" aria-hidden="true" /></button> : <button type="button" className={primaryButton} disabled={disabled} onClick={openConfirmation}>Finish test</button>}
        </div>
      </div>
      <aside className={`${panelClass} space-y-4`}>
        <h3 className="font-semibold">Question navigator</h3>
        <div className={`grid grid-cols-5 gap-2 ${data.questions.length > 50 ? "max-h-80 overflow-y-auto p-1" : ""}`}>
          {data.questions.map((q, i) => <button key={q.id} type="button" aria-label={`Question ${q.position}, ${q.selectedOptionId !== null ? "answered" : "unanswered"}${q.markedForReview ? ", marked for review" : ""}`} aria-current={i === index ? "step" : undefined} disabled={blockedNavigation} onClick={() => setIndex(i)}
            className={`relative flex min-h-10 items-center justify-center rounded-lg border text-sm font-semibold disabled:opacity-70 ${i === index ? "ring-2 ring-cyan-400 ring-offset-2 ring-offset-[#10192f]" : ""} ${q.markedForReview ? "border-amber-400/40 bg-amber-400/10 text-amber-300" : q.selectedOptionId !== null ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-[#080d1d] text-slate-300"}`}>
            {q.position}{q.markedForReview ? <Flag className="absolute right-0.5 top-0.5 size-2.5" aria-hidden="true" /> : q.selectedOptionId !== null ? <Check className="absolute right-0.5 top-0.5 size-2.5" aria-hidden="true" /> : null}
          </button>)}
        </div>
        <div className="space-y-2 text-xs text-slate-300">
          <p className="flex items-center gap-2"><Check className="size-4 text-emerald-300" />{answered} answered</p>
          <p className="flex items-center gap-2"><span className="size-4 rounded border border-white/20 bg-[#080d1d]" />{data.questions.length - answered} unanswered</p>
          <p className="flex items-center gap-2"><Flag className="size-4 text-amber-300" />{marked} marked for review</p>
        </div>
        <button type="button" disabled={disabled} className={`${primaryButton} w-full`} onClick={openConfirmation}>Submit test</button>
      </aside>
    </div>
    <dialog ref={submissionDialog} aria-labelledby="submit-title" onClose={() => setConfirm(false)} className={`${panelClass} fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md space-y-4 text-white backdrop:bg-black/70`}>
      <h3 id="submit-title" className="text-lg font-bold">Submit your test?</h3>
      <p className="text-sm text-slate-300">You answered {answered} of {data.questions.length} questions. {data.questions.length - answered} remain unanswered. You cannot change answers after submitting.</p>
      <div className="flex flex-wrap gap-2"><button autoFocus className={secondaryButton} onClick={() => submissionDialog.current?.close()}>Keep reviewing</button><button className={primaryButton} disabled={seconds === 0 || Boolean(busy) || Boolean(pending) || checkRequired} onClick={submit}>Confirm submission</button></div>
    </dialog>
  </section>;
}
