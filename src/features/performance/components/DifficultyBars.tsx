import { panelClass } from "@/src/features/enrollment/components/EnrollmentUI";
import { percent } from "../labels";
import type { DifficultyResult } from "../types";

export default function DifficultyBars({ rows }: { rows: DifficultyResult[] }) {
  return <section className={`${panelClass} space-y-4`}>
    <div><h2 className="text-lg font-semibold">By difficulty</h2><p className="mt-1 text-sm text-slate-400">Correct answers out of all questions</p></div>
    <dl className="space-y-4">
      {rows.map(row => <div key={row.difficulty}>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <dt className="font-medium capitalize">{row.difficulty}</dt>
          <dd><span className="font-semibold">{percent(row.correctRate)}</span> <span className="text-xs text-slate-400">{row.correct} of {row.total}</span></dd>
        </div>
        <div aria-hidden="true" className="mt-2 h-2.5 bg-white/5"><div className="h-full rounded-r bg-cyan-400" style={{ width: `${row.correctRate}%` }} /></div>
      </div>)}
    </dl>
  </section>;
}
