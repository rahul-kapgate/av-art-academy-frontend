"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, PlayCircle, Video } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { videoApi, type Lecture, type VideoLibrary, type VideoProgress } from "./api";
import LecturePanel, { type LecturePanelHandle } from "./LecturePanel";
import { formatVideoTime } from "./progressQueue";

export default function VideoLessonsSection({ courseId }: { courseId: string }) {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; data?: VideoLibrary; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    videoApi.list(courseId, controller.signal).then(
      data => { if (!controller.signal.aborted) setLoaded({ revision, data }); },
      error => { if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, revision]);

  const current = loaded?.revision === revision ? loaded : undefined;
  if (!current) return <LoadingState>Loading video lessons…</LoadingState>;
  if (!current.data) return <div className="space-y-3"><Message type="error">{current.error || "Video lessons unavailable."}</Message><button className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button></div>;
  return <VideoLibraryView key={`${courseId}:${revision}`} courseId={courseId} initial={current.data} onReload={() => setRevision(v => v + 1)} />;
}

function VideoLibraryView({ courseId, initial, onReload }: { courseId: string; initial: VideoLibrary; onReload: () => void }) {
  const [library, setLibrary] = useState(initial);
  const [selectedId, setSelectedId] = useState(() => {
    const ids = initial.sections.flatMap(section => section.lectures.map(lecture => lecture.id));
    return initial.summary.lastLectureId && ids.includes(initial.summary.lastLectureId) ? initial.summary.lastLectureId : ids[0] ?? "";
  });
  const [expanded, setExpanded] = useState(() => new Set([initial.sections.find(section => section.lectures.some(l => l.id === selectedId))?.id ?? ""]));
  const [detailRevision, setDetailRevision] = useState(0);
  const [detail, setDetail] = useState<{ id: string; revision: number; lecture?: Lecture; error?: string }>();
  const [switching, setSwitching] = useState(false);
  const [failedTarget, setFailedTarget] = useState<string | null>(null);
  const lock = useRef(false);
  const alive = useRef(false);
  const panel = useRef<LecturePanelHandle>(null);
  const flattened = library.sections.flatMap(section => section.lectures);
  const index = flattened.findIndex(lecture => lecture.id === selectedId);
  const total = library.summary.totalLectures;
  const completed = library.summary.completedLectures;
  const percent = total ? Math.round(completed / total * 100) : 0;

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => {
    if (!selectedId) return;
    const controller = new AbortController();
    videoApi.get(courseId, selectedId, controller.signal).then(
      data => { if (!controller.signal.aborted) setDetail({ id: selectedId, revision: detailRevision, lecture: data.lecture }); },
      error => { if (!controller.signal.aborted) setDetail({ id: selectedId, revision: detailRevision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, selectedId, detailRevision]);

  const onProgress = useCallback((id: string, progress: VideoProgress) => {
    setLibrary(old => {
      const sections = old.sections.map(section => ({ ...section, lectures: section.lectures.map(lecture => lecture.id === id ? { ...lecture, progress } : lecture) }));
      return { sections, summary: { ...old.summary, completedLectures: sections.flatMap(section => section.lectures).filter(lecture => lecture.progress.completedAt).length, lastLectureId: id } };
    });
  }, []);

  function open(id: string) {
    setSelectedId(id);
    setFailedTarget(null);
    const section = library.sections.find(s => s.lectures.some(l => l.id === id));
    if (section) setExpanded(old => new Set([...old, section.id]));
  }

  async function choose(id: string) {
    if (id === selectedId || lock.current) return;
    lock.current = true;
    setSwitching(true);
    setFailedTarget(null);
    try {
      const saved = await panel.current?.flush() ?? true;
      if (!alive.current) return;
      if (saved) open(id);
      else setFailedTarget(id);
    } finally {
      lock.current = false;
      if (alive.current) setSwitching(false);
    }
  }

  const current = detail?.id === selectedId && detail.revision === detailRevision ? detail : undefined;
  return <section className="min-w-0 space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div><h2 className="text-xl font-bold sm:text-2xl">Video Lessons</h2><p className="mt-1 text-sm text-slate-400">{library.sections.length} sections · {total} lectures</p></div>
      <div className="w-full max-w-xs space-y-2 sm:w-48">
        <div className="flex justify-between gap-2 text-xs text-slate-300"><span>{completed} of {total} completed</span><span className="font-semibold text-cyan-300">{percent}%</span></div>
        <div role="progressbar" aria-label="Course video completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400 transition-[width]" style={{width: `${percent}%`}} /></div>
      </div>
    </header>
    {!total ? <div className="space-y-3 rounded-2xl border border-white/10 bg-[#10192f] p-6"><Video className="size-8 text-cyan-300" aria-hidden="true"/><h3 className="font-semibold">No video lessons yet</h3><p className="text-sm text-slate-400">Published lectures assigned to this course will appear here.</p><button className={secondaryButton} onClick={onReload}>Refresh</button></div> : <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-3">
        {!current ? <div className="rounded-2xl border border-white/10 bg-[#10192f] p-6"><LoadingState>Loading lecture…</LoadingState></div>
          : current.lecture ? <LecturePanel key={`${selectedId}:${detailRevision}:${current.lecture.mediaVersion}`} ref={panel} courseId={courseId} lecture={current.lecture} onProgress={onProgress} onReload={onReload} />
          : <div className="space-y-3"><Message type="error">{current.error || "Lecture unavailable."}</Message><div className="flex flex-wrap gap-2"><button className={secondaryButton} onClick={() => setDetailRevision(v => v + 1)}>Retry lecture</button><button className={secondaryButton} onClick={onReload}>Reload lessons</button></div></div>}
        {failedTarget && <div className="space-y-3 rounded-xl border border-amber-400/20 bg-amber-400/5 p-3">
          <p role="alert" className="text-sm text-amber-200">Your latest progress could not be saved. Retry the save above, then select the lecture again, or continue without saving.</p>
          <button className={secondaryButton} onClick={() => open(failedTarget)}>Switch without saving</button>
        </div>}
        <div className="flex items-center justify-between gap-2">
          <button type="button" className={`${secondaryButton} gap-1`} disabled={switching || index <= 0} onClick={() => void choose(flattened[index - 1].id)}><ChevronLeft className="size-4" aria-hidden="true"/>Previous</button>
          <span role="status" className="text-center text-xs text-slate-400">{switching ? "Saving…" : `${index + 1} / ${total}`}</span>
          <button type="button" className={`${secondaryButton} gap-1`} disabled={switching || index < 0 || index >= total - 1} onClick={() => void choose(flattened[index + 1].id)}>Next <ChevronRight className="size-4" aria-hidden="true"/></button>
        </div>
      </div>
      <aside aria-label="Lecture playlist" className="min-w-0 rounded-2xl border border-white/10 bg-[#10192f]">
        <h3 className="border-b border-white/10 px-4 py-4 font-semibold">Course playlist</h3>
        <div className="max-h-[620px] overflow-y-auto p-2">
          {library.sections.map(section => {
            const isOpen = expanded.has(section.id);
            const count = section.lectures.filter(lecture => lecture.progress.completedAt).length;
            return <div key={section.id} className="border-b border-white/10 last:border-b-0">
              <button type="button" aria-expanded={isOpen} className="flex min-h-14 w-full items-center gap-3 rounded-lg px-3 py-3 text-left hover:bg-white/5" onClick={() => setExpanded(old => { const next = new Set(old); if (next.has(section.id)) next.delete(section.id); else next.add(section.id); return next; })}>
                <span className="min-w-0 flex-1"><span className="block break-words text-sm font-semibold text-slate-100">{section.title}</span><span className="mt-1 block text-xs text-slate-400">{count}/{section.lectures.length} completed</span></span>
                <ChevronDown className={`size-4 shrink-0 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true"/>
              </button>
              {isOpen && <div className="space-y-1 pb-2">
                {section.description && <p className="px-3 pb-2 text-xs text-slate-400">{section.description}</p>}
                {section.lectures.map(lecture => {
                  const active = lecture.id === selectedId;
                  const done = Boolean(lecture.progress.completedAt);
                  const length = lecture.durationSeconds ?? lecture.progress.observedDurationSeconds;
                  const Icon = done ? CheckCircle2 : PlayCircle;
                  return <button key={lecture.id} type="button" aria-current={active ? "true" : undefined} disabled={switching} onClick={() => void choose(lecture.id)} className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition disabled:opacity-60 ${active ? "bg-cyan-400/10 text-cyan-200" : "text-slate-300 hover:bg-white/5"}`}>
                    <Icon className={`size-5 shrink-0 ${done ? "text-emerald-300" : "text-cyan-300"}`} aria-hidden="true"/>
                    <span className="min-w-0 flex-1"><span className="block break-words text-sm">{lecture.title}</span><span className="mt-1 block text-xs text-slate-400">{done ? "Completed" : active ? "Selected" : lecture.progress.positionSeconds > 0 ? "In progress" : "Not started"}</span></span>
                    {length !== null && <span className="shrink-0 text-xs tabular-nums text-slate-400">{formatVideoTime(length)}</span>}
                  </button>;
                })}
              </div>}
            </div>;
          })}
        </div>
      </aside>
    </div>}
  </section>;
}
