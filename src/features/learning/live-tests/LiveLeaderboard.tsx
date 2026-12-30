"use client";

import { useEffect, useState } from "react";
import { Trophy, RefreshCw } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { liveTestApi, type LiveLeaderboardData } from "./api";

export default function LiveLeaderboard({ courseId, testId }: { courseId: string; testId: string }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ page: number; revision: number; data?: LiveLeaderboardData; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    liveTestApi.leaderboard(courseId, testId, page, controller.signal).then(
      data => { if (!controller.signal.aborted) setLoaded({ page, revision, data }); },
      err => { if (!controller.signal.aborted) setLoaded({ page, revision, error: getApiErrorMessage(err) }); },
    );
    return () => controller.abort();
  }, [courseId, testId, page, revision]);

  const current = loaded?.page === page && loaded.revision === revision ? loaded : undefined;
  const data = current?.data;
  return <section className={`${panelClass} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-lg font-bold"><Trophy className="size-5 text-amber-300" aria-hidden="true" /> Leaderboard</h3>
      <button type="button" className={`${secondaryButton} gap-2`} disabled={!current} onClick={() => setRevision(n => n + 1)}><RefreshCw className="size-4" aria-hidden="true" /> Refresh</button>
    </div>
    {!current ? <LoadingState kind="list">Loading rankings…</LoadingState>
      : current.error || !data ? <Message type="error">{current.error || "Leaderboard unavailable."}</Message>
      : <>
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
          <div><p className="text-sm text-slate-400">Your rank</p><p className="mt-1 text-3xl font-bold text-cyan-300">#{data.own.rank}</p><p className="text-xs text-slate-400">of {data.pagination.total} ranked students</p></div>
          <div><p className="text-sm text-slate-400">Your score</p><p className="mt-1 text-3xl font-bold">{data.own.score}<span className="text-sm font-medium text-slate-400"> / {data.test.totalQuestions}</span></p></div>
        </div>
        <p className="text-xs leading-5 text-slate-400">Equal scores share the same rank. Participants are listed anonymously.</p>
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#080d1d] text-xs text-slate-400"><tr><th className="p-3">Rank</th><th className="p-3">Participant</th><th className="p-3 text-right">Score</th></tr></thead>
            <tbody>{data.entries.map(entry => <tr key={entry.position} className={`border-t border-white/10 ${entry.isYou ? "bg-cyan-400/10 text-cyan-300" : ""}`}>
              <td className="p-3 font-bold tabular-nums">{entry.rank}</td>
              <td className="p-3 font-medium">{entry.isYou ? "You" : `Participant ${entry.position}`}</td>
              <td className="p-3 text-right font-semibold tabular-nums">{entry.score} / {data.test.totalQuestions}</td>
            </tr>)}</tbody>
          </table>
          {!data.entries.length && <p className="p-4 text-sm text-slate-400">No ranked attempts on this page.</p>}
        </div>
        {(data.pagination.totalPages > 1 || page > 1) && <nav className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-400" aria-label="Leaderboard pages">
          <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          <span>Page {page} of {Math.max(1, data.pagination.totalPages)}</span>
          <button type="button" className={secondaryButton} disabled={page >= data.pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next</button>
        </nav>}
      </>}
  </section>;
}
