"use client";

import { useState } from "react";
import { panelClass } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate } from "@/src/features/enrollment/utils/checkout";
import { percent, testTitle, typeName } from "../labels";
import type { TestResult } from "../types";

// The line stretches with the panel; dots and text are HTML so they never distort.
export default function ScoreTrend({ tests, total }: { tests: TestResult[]; total: number }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const x = (index: number) => (index + 0.5) / tests.length * 100;
  const y = (test: TestResult) => 100 - test.scorePercentage;
  const activeIndex = tests.findIndex(test => test.id === activeId);
  const active = tests[activeIndex];
  const last = tests[tests.length - 1];
  const lastX = x(tests.length - 1);
  // Put the last score on the side the line does not come from.
  const labelBelow = tests.length > 1 && tests[tests.length - 2].scorePercentage > last.scorePercentage && last.scorePercentage > 12;
  return <section className={`${panelClass} space-y-5`}>
    <div>
      <h2 className="text-lg font-semibold">Score progress</h2>
      <p className="mt-1 text-sm text-slate-400">{total > tests.length ? `Your last ${tests.length} tests` : tests.length === 1 ? "Your first test. Complete more to see a trend." : `All ${tests.length} tests`}, oldest to newest</p>
    </div>
    <div className="pl-10">
      <div className="relative h-52" onPointerLeave={() => setActiveId(null)}>
        {[0, 25, 50, 75, 100].map(value => <div key={value} aria-hidden="true" className={`absolute inset-x-0 border-t ${value ? "border-white/5" : "border-white/20"}`} style={{ bottom: `${value}%` }}>
          <span className="absolute right-full -translate-y-1/2 pr-2 text-xs tabular-nums text-slate-400">{value}%</span>
        </div>)}
        {active && <div aria-hidden="true" className="absolute inset-y-0 w-px bg-white/25" style={{ left: `${x(activeIndex)}%` }} />}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <polyline points={tests.map((test, index) => `${x(index)},${y(test)}`).join(" ")} fill="none" stroke="#22d3ee" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {tests.map((test, index) => <span key={test.id} aria-hidden="true" style={{ left: `${x(index)}%`, top: `${y(test)}%` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400 ring-2 ring-[#10192f] ${test.id === activeId ? "size-3.5" : "size-2.5"}`} />)}
        {!active && <span aria-hidden="true" className="absolute -translate-x-1/2 text-xs font-semibold text-white" style={{ left: `${lastX}%`, top: `${y(last)}%`, marginTop: labelBelow ? 10 : -26 }}>{percent(last.scorePercentage)}</span>}
        <div className="absolute inset-0 flex">
          {tests.map(test => <button key={test.id} type="button" onPointerEnter={() => setActiveId(test.id)} onClick={() => setActiveId(test.id)} onFocus={() => setActiveId(test.id)} onBlur={() => setActiveId(null)}
            aria-label={`${testTitle(test)}, ${formatDate(test.completedAt)}: ${percent(test.scorePercentage)}`}
            className="h-full min-w-0 flex-1 cursor-default rounded focus-visible:outline-2 focus-visible:outline-cyan-400" />)}
        </div>
        {active && <div aria-hidden="true" className="pointer-events-none absolute z-10 w-52 max-w-full rounded-lg border border-white/15 bg-[#080D1D] p-3 text-xs shadow-xl"
          style={{ left: `${x(activeIndex)}%`, transform: `translateX(-${x(activeIndex)}%)`, ...(active.scorePercentage > 50 ? { bottom: 8 } : { top: 0 }) }}>
          <p className="text-base font-bold text-white">{percent(active.scorePercentage)}</p>
          <p className="mt-1 text-slate-200 [overflow-wrap:anywhere]">{testTitle(active)}</p>
          <p className="mt-1 text-slate-400">{typeName[active.type]} · {active.score}/{active.maxScore} · {formatDate(active.completedAt)}</p>
        </div>}
      </div>
      <div aria-hidden="true" className="mt-3 flex justify-between text-xs text-slate-400"><span>{formatDate(tests[0].completedAt)}</span>{tests.length > 1 && <span>{formatDate(last.completedAt)}</span>}</div>
    </div>
  </section>;
}
