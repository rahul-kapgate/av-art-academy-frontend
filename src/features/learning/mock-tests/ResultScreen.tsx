"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Clock, Flag, XCircle } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { getTestApi, type TestKind, type TestResult } from "./api";
import { accuracy, attemptDate, difficultyBreakdown, elapsedLabel, filterQuestions, maxScore, questionOutcome, type ReviewFilter } from "./resultStats";
import QuestionImage from "./QuestionImage";
import LiveLeaderboard from "../live-tests/LiveLeaderboard";

const outcomeStyles = {
  correct: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  incorrect: "border-red-400/30 bg-red-400/10 text-red-300",
  unanswered: "border-white/10 bg-slate-400/10 text-slate-300",
};
const filters: { value: ReviewFilter; label: string }[] = [
  { value: "all", label: "All questions" },
  { value: "correct", label: "Correct" },
  { value: "incorrect", label: "Incorrect" },
  { value: "unanswered", label: "Unanswered" },
  { value: "marked", label: "Marked" },
];

export default function ResultScreen({ courseId, attemptId, onBack, kind = "mock", afterScorecard }: {
  courseId: string; attemptId: string; onBack: () => void; kind?: TestKind; afterScorecard?: ReactNode;
}) {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; data?: TestResult; error?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    getTestApi(kind).result(courseId, attemptId, controller.signal).then(
      data => {
        if (!controller.signal.aborted) {
          // The backend enforces ownership, enrollment and completion.
          // Do not render a question review if a test is still active.
          setLoaded(data.attempt.status === "in_progress" || (kind === "live" && !data.attempt.resultAvailable)
            ? { revision, error: kind === "live" ? "The result is not available yet." : "Submit the test before viewing the result." }
            : { revision, data });
        }
      },
      error => { if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, attemptId, revision, kind]);

  const current = loaded?.revision === revision ? loaded : undefined;
  return <div className="space-y-5">
    <button type="button" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:underline" onClick={onBack}><ArrowLeft className="size-4" aria-hidden="true" /> Back to {kind === "live" ? "Live Tests" : kind === "pyq" ? "PYQ Tests" : kind === "free" ? "Free Mock Tests" : "Mock Tests"}</button>
    {!current ? <LoadingState kind="result">Loading your result…</LoadingState>
      : current.error || !current.data ? <div className={`${panelClass} space-y-3`}><Message type="error">{current.error || "Result unavailable."}</Message><button type="button" className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button></div>
      : <><Scorecard data={current.data} kind={kind} />{afterScorecard}{kind === "live" && <LiveLeaderboard courseId={courseId} testId={attemptId} />}<AnswerReview kind={kind} key={attemptId} courseId={courseId} data={current.data} /></>}
  </div>;
}

function Scorecard({ data, kind }: { data: TestResult; kind: TestKind }) {
  const { attempt, questions } = data;
  const value = accuracy(attempt.correctCount ?? 0, attempt.incorrectCount ?? 0);
  const difficulty = difficultyBreakdown(questions);
  return <>
    <section className={panelClass}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold">{attempt.status === "expired" ? <Clock className="size-6 text-cyan-300" aria-hidden="true" /> : <CheckCircle2 className="size-6 text-emerald-400" aria-hidden="true" />} {kind === "live" ? attempt.liveTestTitle || "Live Test Result" : kind === "pyq" ? "PYQ Test Result" : kind === "free" ? "Free Mock Test Result" : "Mock Test Result"}</h2>
          {kind === "pyq" && <p className="mt-2 font-semibold">{attempt.paperTitle} · {attempt.paperYear}{attempt.examDay != null ? ` · Day ${attempt.examDay}` : ""}</p>}
          <p className="mt-2 text-sm text-slate-400">{attempt.completedAt ? `${attemptDate(attempt.completedAt)} IST` : "Completed attempt"}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${attempt.status === "expired" ? "bg-slate-400/10 text-slate-300" : "bg-emerald-400/10 text-emerald-300"}`}>{attempt.status === "expired" ? "Time expired" : "Submitted"}</span>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4"><p className="text-sm text-slate-400">Score</p><p className="mt-1 text-3xl font-bold text-cyan-300">{attempt.score ?? "—"} <span className="text-base font-medium text-slate-400">/ {maxScore(attempt)}</span></p></div>
        <div className="rounded-xl bg-[#080d1d] p-4"><p className="text-sm text-slate-400">Accuracy</p><p className="mt-1 text-3xl font-bold">{value === null ? "—" : `${value}%`}</p><p className="mt-1 text-xs text-slate-400">Correct out of answered</p></div>
        <div className="rounded-xl bg-[#080d1d] p-4"><p className="text-sm text-slate-400">Time taken</p><p className="mt-1 text-2xl font-bold tabular-nums">{elapsedLabel(attempt)}</p><p className="mt-1 text-xs text-slate-400">of {attempt.durationMinutes} minutes</p></div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-2 text-center sm:gap-3">
        {[
          { label: "Correct", count: attempt.correctCount, color: "text-emerald-300" },
          { label: "Incorrect", count: attempt.incorrectCount, color: "text-red-300" },
          { label: "Unanswered", count: attempt.unansweredCount, color: "text-slate-300" },
        ].map(item => <div key={item.label} className="rounded-xl border border-white/10 p-3"><p className={`text-xl font-bold ${item.color}`}>{item.count ?? "—"}</p><p className="mt-1 break-words text-xs text-slate-400">{item.label}</p></div>)}
      </div>
    </section>
    <section className={panelClass}>
      <h3 className="text-lg font-bold">Difficulty-wise performance</h3>
      <div className="mt-4 space-y-4">
        {difficulty.map(item => <div key={item.difficulty}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1 text-sm"><span className="font-semibold capitalize">{item.difficulty}</span><span className="text-slate-400">{item.correct} / {item.total} correct</span></div>
          <div role="img" aria-label={`${item.correct} correct, ${item.incorrect} incorrect, ${item.unanswered} unanswered`} className="flex h-2 overflow-hidden rounded-full bg-white/10">
            {item.total > 0 && <>
              <div className="bg-emerald-400" style={{ width: `${item.correct / item.total * 100}%` }} />
              <div className="bg-red-400" style={{ width: `${item.incorrect / item.total * 100}%` }} />
              <div className="bg-slate-500" style={{ width: `${item.unanswered / item.total * 100}%` }} />
            </>}
          </div>
          <p className="mt-2 text-xs text-slate-400">{item.incorrect} incorrect · {item.unanswered} unanswered</p>
        </div>)}
      </div>
    </section>
  </>;
}

function AnswerReview({ courseId, data, kind }: { courseId: string; data: TestResult; kind: TestKind }) {
  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [index, setIndex] = useState(0);
  const filtered = filterQuestions(data.questions, filter);
  const question = filtered[index];
  const answer = question?.options.find(o => o.id === question.correctOptionId);
  const selected = question?.options.find(o => o.id === question.selectedOptionId);

  return <section className={panelClass}>
    <h3 className="text-lg font-bold">Review answers</h3>
    <div className="mt-4 flex flex-wrap gap-2" aria-label="Filter questions">
      {filters.map(item => <button key={item.value} type="button" aria-pressed={filter === item.value} className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${filter === item.value ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-300" : "border-white/10 text-slate-300 hover:bg-white/5"}`} onClick={() => { setFilter(item.value); setIndex(0); }}>{item.label} ({filterQuestions(data.questions, item.value).length})</button>)}
    </div>
    {!question ? <p className="mt-5 rounded-lg bg-[#080d1d] p-4 text-sm text-slate-400">No questions match this filter.</p> : <>
      <div className={`mt-5 flex flex-wrap gap-2 ${filtered.length > 50 ? "max-h-72 overflow-y-auto p-1" : ""}`} aria-label="Review question navigator">
        {filtered.map((q, i) => <button type="button" key={q.id} aria-current={i === index ? "step" : undefined} aria-label={`Question ${q.position}, ${questionOutcome(q)}`} onClick={() => setIndex(i)} className={`min-h-10 min-w-10 rounded-lg border px-2 text-sm font-semibold ${outcomeStyles[questionOutcome(q)]} ${i === index ? "ring-2 ring-cyan-400 ring-offset-2 ring-offset-[#10192f]" : ""}`}>{q.position}</button>)}
      </div>
      <article className="mt-5 space-y-4 rounded-xl border border-white/10 bg-[#080d1d] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-semibold">Question {question.position} <span className="ml-1 text-xs font-normal capitalize text-slate-400">· {question.difficulty}</span></p>
          <div className="flex items-center gap-2">
            {question.markedForReview && <span title="Marked for review"><Flag className="size-4 text-amber-300" aria-label="Marked for review" /></span>}
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${outcomeStyles[questionOutcome(question)]}`}>{questionOutcome(question)}</span>
          </div>
        </div>
        {question.marks != null && <p className="text-xs text-slate-400">Marks earned: {question.isCorrect ? question.marks : 0} / {question.marks}</p>}
        <p className="whitespace-pre-wrap break-words text-base font-medium leading-relaxed">{question.questionText}</p>
        {question.hasImage && <QuestionImage kind={kind} key={question.id} courseId={courseId} attemptId={data.attempt.liveTestId ?? data.attempt.id} questionId={question.id} />}
        <div className="space-y-2">
          {question.options.map((option, i) => {
            const correct = option.id === question.correctOptionId;
            const chosen = option.id === question.selectedOptionId;
            return <div key={option.id} className={`flex flex-wrap items-start gap-2 rounded-lg border p-3 text-sm ${correct ? outcomeStyles.correct : chosen ? outcomeStyles.incorrect : "border-white/10 text-slate-300"}`}>
              <span className="font-bold">{String.fromCharCode(65 + i)}.</span><p className="min-w-0 flex-1 whitespace-pre-wrap break-words">{option.text}</p>
              {correct && <span className="flex items-center gap-1 text-xs font-semibold"><CheckCircle2 className="size-4" aria-hidden="true" /> Correct answer{chosen ? " · Your answer" : ""}</span>}
              {chosen && !correct && <span className="flex items-center gap-1 text-xs font-semibold"><XCircle className="size-4" aria-hidden="true" /> Your answer</span>}
            </div>;
          })}
        </div>
        <div className="grid gap-3 rounded-lg border border-white/10 p-3 text-sm sm:grid-cols-2">
          <div><p className="text-xs text-slate-400">Your answer</p><p className={`mt-1 whitespace-pre-wrap break-words ${question.isCorrect ? "text-emerald-300" : selected ? "text-red-300" : "text-slate-300"}`}>{selected?.text ?? "Not answered"}</p></div>
          <div><p className="text-xs text-slate-400">Correct answer</p><p className="mt-1 whitespace-pre-wrap break-words text-emerald-300">{answer?.text ?? "Unavailable"}</p></div>
        </div>
        <div className="rounded-lg border border-white/10 p-3">
          <p className="font-semibold">Explanation</p><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">{question.explanation?.trim() || "No explanation provided."}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4">
          <button type="button" className={secondaryButton} disabled={index === 0} onClick={() => setIndex(i => i - 1)}><ChevronLeft className="size-4" aria-hidden="true" /> Previous</button>
          <span className="text-xs text-slate-400">{index + 1} of {filtered.length}</span>
          <button type="button" className={secondaryButton} disabled={index >= filtered.length - 1} onClick={() => setIndex(i => i + 1)}>Next <ChevronRight className="size-4" aria-hidden="true" /></button>
        </div>
      </article>
    </>}
  </section>;
}
