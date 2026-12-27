"use client";

import Link from "next/link";
import { useState } from "react";
import AccountShell from "@/src/features/account/components/AccountShell";
import { useLoad } from "@/src/features/account/useLoad";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { performanceApi } from "../api/performanceApi";
import { percent, typeLabel } from "../labels";
import type { PerformanceOverview, TypeFilter } from "../types";
import DifficultyBars from "./DifficultyBars";
import FinishedTests from "./FinishedTests";
import ScoreTrend from "./ScoreTrend";

const types: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All tests" }, { value: "mock", label: "Mock" }, { value: "pyq", label: "PYQ" }, { value: "live", label: "Live" },
];

export default function AccountPerformance() {
  return <AccountShell active="/my-account/performance" description="Track your results across mock, PYQ and live tests.">
    {userId => <PerformanceContent key={userId} />}
  </AccountShell>;
}

function PerformanceContent() {
  const [type, setType] = useState<TypeFilter>("all");
  const [courseId, setCourseId] = useState("");
  const filter = new URLSearchParams({ type, ...(courseId ? { courseId } : {}) }).toString();
  const { loading, data, error, previous, retry } = useLoad(performanceApi.overview, filter);
  const shown = data ?? (loading ? previous : undefined);
  const courses = previous?.courses ?? [];

  if (!previous && loading) return <div className={panelClass}><LoadingState>Loading your performance…</LoadingState></div>;
  return <div className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center gap-3">
      <div role="group" aria-label="Filter by test type" className="flex flex-wrap gap-2">
        {types.map(item => <button key={item.value} type="button" aria-pressed={type === item.value} onClick={() => setType(item.value)}
          className={`min-h-11 rounded-lg border px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${type === item.value ? "border-cyan-400/35 bg-cyan-400/10 text-cyan-300" : "border-white/10 bg-[#10192f] text-slate-300 hover:text-white"}`}>{item.label}</button>)}
      </div>
      {(courses.length > 1 || courseId) && <select aria-label="Filter by course" value={courseId} onChange={event => setCourseId(event.target.value)}
        className="min-h-11 w-full min-w-0 rounded-lg border border-white/15 bg-[#10192f] px-3 text-sm text-white focus-visible:outline-2 focus-visible:outline-cyan-400 sm:ml-auto sm:w-64">
        <option value="">All courses</option>
        {courses.map(course => <option key={course.id} value={course.id}>{course.title}</option>)}
      </select>}
    </div>
    {!shown ? <section className={`${panelClass} space-y-4`}>
      <Message type="error">{error}</Message>
      <button type="button" className={secondaryButton} onClick={retry}>Try again</button>
    </section> : <div aria-busy={loading} className={`space-y-5 transition-opacity ${loading ? "opacity-50" : ""}`}>
      <Results overview={shown} filtered={type !== "all" || Boolean(courseId)} />
    </div>}
    {(shown?.summary.completed ?? 0) > 0 && <FinishedTests key={filter} filter={filter} />}
  </div>;
}

function Results({ overview, filtered }: { overview: PerformanceOverview; filtered: boolean }) {
  const { summary, byType, trend, difficulty, liveResultsPending: pending } = overview;
  const pendingNote = pending > 0 && <Message>{pending === 1 ? "1 live test result" : `${pending} live test results`} will appear here after the test ends.</Message>;
  if (!summary.completed) return <>
    {pendingNote}
    <section className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">{filtered ? "No results for this filter" : "No completed tests yet"}</h2>
      <p className="text-sm text-slate-300">{filtered ? "Choose another test type or course." : "Complete a mock, PYQ or live test to see your progress."}</p>
      {!filtered && <Link href="/my-courses" className={primaryButton}>Go to My Courses</Link>}
    </section>
  </>;
  return <>
    {pendingNote}
    <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <Tile label="Tests completed" value={String(summary.completed)} />
      <Tile label="Average score" value={percent(summary.averagePercentage)} />
      <Tile label="Best score" value={percent(summary.bestPercentage)} />
      <Tile label="Accuracy" value={percent(summary.accuracy)} note="Correct out of answered" />
    </dl>
    <ScoreTrend tests={trend} total={summary.completed} />
    <div className="grid gap-5 xl:grid-cols-2">
      <DifficultyBars rows={difficulty} />
      <section className={`${panelClass} space-y-4`}>
        <h2 className="text-lg font-semibold">By test type</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-xs text-slate-400"><th scope="col" className="pb-2 font-medium">Type</th>
            <th scope="col" className="pb-2 text-right font-medium">Completed</th><th scope="col" className="pb-2 text-right font-medium">Average</th><th scope="col" className="pb-2 text-right font-medium">Best</th></tr></thead>
          <tbody className="divide-y divide-white/10 border-t border-white/10 tabular-nums">
            {byType.map(row => <tr key={row.type}><th scope="row" className="py-3 text-left font-medium">{typeLabel[row.type]}</th>
              <td className="py-3 text-right">{row.completed}</td><td className="py-3 text-right">{percent(row.averagePercentage)}</td><td className="py-3 text-right">{percent(row.bestPercentage)}</td></tr>)}
          </tbody>
        </table>
      </section>
    </div>
  </>;
}
function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-4 sm:p-5">
    <dt className="text-sm text-slate-400">{label}</dt>
    <dd className="mt-1 text-2xl font-bold">{value}</dd>
    {note && <dd className="mt-1 text-xs text-slate-400">{note}</dd>}
  </div>;
}
