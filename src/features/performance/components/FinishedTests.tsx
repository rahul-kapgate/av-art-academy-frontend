"use client";

import Link from "next/link";
import { useState } from "react";
import { useLoad } from "@/src/features/account/useLoad";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate, learningHref } from "@/src/features/enrollment/utils/checkout";
import { performanceApi } from "../api/performanceApi";
import { percent, testTitle, typeName } from "../labels";

export default function FinishedTests({ filter }: { filter: string }) {
  const [page, setPage] = useState(1);
  const { loading, data, error, retry } = useLoad(performanceApi.tests, `${filter}&page=${page}`);
  return <section className={`${panelClass} space-y-4`}>
    <h2 className="text-lg font-semibold">Completed tests</h2>
    {loading ? <LoadingState kind="list">Loading tests…</LoadingState> : !data ? <div className="space-y-4">
      <Message type="error">{error}</Message>
      <button type="button" className={secondaryButton} onClick={retry}>Try again</button>
    </div> : <>
      <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#080D1D]">
        {data.tests.map(test => <li key={test.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
          <div className="min-w-0 flex-1 basis-52 space-y-1">
            <p className="font-medium [overflow-wrap:anywhere]">{testTitle(test)}</p>
            <p className="text-xs leading-5 text-slate-400 [overflow-wrap:anywhere]">{typeName[test.type]} · {formatDate(test.completedAt)} · {test.course.title}</p>
            <p className="text-xs text-slate-400">{test.correctCount} correct, {test.incorrectCount} incorrect, {test.unansweredCount} unanswered</p>
          </div>
          <div className="w-24 text-sm tabular-nums sm:text-right"><p className="text-lg font-bold">{percent(test.scorePercentage)}</p><p className="text-xs text-slate-400">{test.score}/{test.maxScore} marks</p></div>
          <div className={test.canOpen ? "sm:w-28" : "hidden sm:block sm:w-28"}>{test.canOpen && <Link href={`${learningHref(test.course.slug)}/${test.type}-tests`} aria-label={`Open ${typeName[test.type]} tests in ${test.course.title}`} className={secondaryButton}>Open tests</Link>}</div>
        </li>)}
      </ul>
      {data.pagination.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page} of {data.pagination.totalPages}</span>
        <button type="button" className={secondaryButton} disabled={page >= data.pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next</button>
      </div>}
    </>}
  </section>;
}
