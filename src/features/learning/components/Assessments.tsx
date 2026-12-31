"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronDown, ClipboardList, Clock3, FileText, Loader2, RefreshCw, Star, Target } from "lucide-react";
import { SkeletonBlock } from "@/src/components/ui/loading-skeletons";
import { apiRequest, apiBlobRequest } from "@/src/lib/api/client";
import { ApiError, getApiErrorMessage } from "@/src/lib/api/apiError";
import { Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { PrivateFileViewer } from "./ResourceViewer";
import { ArtworkGallery, DraftArtwork, type UploadBatch, type ViewerTarget } from "../assessments/Artwork";
import { assessmentState, dateLabel, remainingLabel, uploadName, MAX_ARTWORK, type Assignment, type AssignmentFilter, type Attempt } from "../assessments/model";

const filters: { value: AssignmentFilter; label: string }[] = [
  { value: "all", label: "All" }, { value: "available", label: "Available" },
  { value: "draft", label: "In progress" }, { value: "review", label: "In review" },
  { value: "evaluated", label: "Evaluated" }, { value: "closed", label: "Closed" },
];
const badgeColor: Record<AssignmentFilter, string> = {
  all: "", available: "bg-cyan-400/10 text-cyan-300", draft: "bg-blue-400/10 text-blue-200",
  review: "bg-amber-400/10 text-amber-200", evaluated: "bg-emerald-400/10 text-emerald-300",
  closed: "bg-slate-400/10 text-slate-300",
};

export default function Assessments({ courseId }: { courseId: string }) {
  const base = "/me/courses/" + courseId + "/assessments";
  const [tasks, setTasks] = useState<Assignment[]>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [messageAssignment, setMessageAssignment] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [filter, setFilter] = useState<AssignmentFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openedIds, setOpenedIds] = useState<string[]>([]);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousSelection = useRef<string | null>(null);
  const [now, setNow] = useState(0);
  const [target, setTarget] = useState<ViewerTarget | null>(null);
  const locked = useRef(false);
  const reload = useCallback(async () => {
    const list = await apiRequest<Assignment[]>({ url: base, method: "GET", requiresAuth: true });
    setTasks(list);
  }, [base]);

  useEffect(() => {
    const abort = new AbortController();
    const initial = setTimeout(() => setNow(Date.now()), 0);
    const interval = setInterval(() => setNow(Date.now()), 1000);
    apiRequest<Assignment[]>({ url: base, method: "GET", requiresAuth: true, signal: abort.signal })
      .then(data => { if (!abort.signal.aborted) setTasks(data); })
      .catch(e => { if (!abort.signal.aborted) setError(getApiErrorMessage(e)); });
    return () => { abort.abort(); clearTimeout(initial); clearInterval(interval); };
  }, [base]);

  async function run(key: string, work: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(key);
    setMessageAssignment(key.startsWith("/") ? key.split("/")[1] : null);
    setError("");
    setNotice("");
    try { await work(); }
    catch (e) { setError(e instanceof Error ? e.message : getApiErrorMessage(e)); }
    finally { locked.current = false; setBusy(null); }
  }
  function refresh() {
    void run("refresh", async () => { await reload(); setNeedsRefresh(false); });
  }
  function mutate(path: string, data: unknown, message: string) {
    if (needsRefresh) return;
    void run(path, async () => {
      try { await apiRequest({ url: base + path, method: "POST", data, requiresAuth: true }); }
      catch (e) {
        if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) setNeedsRefresh(true);
        throw e;
      }
      try { await reload(); }
      catch { setNeedsRefresh(true); throw new Error("Your change was saved, but the page could not refresh. Refresh before continuing."); }
      setNotice(message);
    });
  }

  function upload(task: Assignment, attempt: Attempt): UploadBatch {
    return async (files, onSaved, onProgress) => {
      if (needsRefresh || !files.length || attempt.files.length + files.length > MAX_ARTWORK) return;
      const path = "/" + task.assignment + "/" + attempt.id + "/files";
      await run(path, async () => {
        try {
          for (const [index, file] of files.entries()) {
            // Stop sending new files when the server's assignment or attempt deadline has passed.
            if (!assessmentState(task, Date.now()).draft) throw new Error("The submission deadline has passed. Refresh to see your saved artwork.");
            onProgress({ index: index + 1, total: files.length, name: file.name, percent: 0 });
            let result: { id: string };
            try {
              result = await apiRequest<{ id: string }>({
                url: base + path, method: "POST", requiresAuth: true, data: file,
                headers: { "Content-Type": file.type }, timeout: 120000,
                onUploadProgress: event => onProgress({
                  index: index + 1, total: files.length, name: file.name,
                  percent: event.total ? Math.min(100, Math.round(event.loaded / event.total * 100)) : null,
                }),
              });
              if (!result?.id) throw new Error("File upload could not be confirmed.");
            } catch (e) {
              if (!(e instanceof ApiError) || e.status === 0 || e.status >= 500) {
                // A lost response can mean the file WAS saved. Do not silently replay it.
                onSaved(file);
                setNeedsRefresh(true);
                throw new Error("An upload could not be confirmed. Refresh and check your saved artwork before selecting that file again. Other selected files are kept.");
              }
              if (e.status === 409 || e.status === 403 || e.status === 404) setNeedsRefresh(true);
              throw e;
            }
            // The response has the persisted ID. Update immediately, even if a later upload fails.
            setTasks(current => current?.map(item => item.assignment !== task.assignment ? item : {
              ...item, history: item.history.map(row => row.id !== attempt.id ? row : {
                ...row, files: [...row.files, { id: result.id, name: uploadName(file) }],
              }),
            }));
            onSaved(file);
          }
          setNotice(files.length === 1 ? "Artwork uploaded successfully." : files.length + " files uploaded successfully.");
        } finally { onProgress(null); }
      });
    };
  }
  const loadViewer = useCallback((signal: AbortSignal) => {
    if (target?.blob) return Promise.resolve(target.blob);
    if (target?.path) return apiBlobRequest({ url: target.path, method: "GET", signal, timeout: 120000 });
    return Promise.reject(new Error("File unavailable."));
  }, [target]);

  const selected = tasks?.find(task => task.assignment === selectedId);
  const visibleId = selected?.assignment ?? null;

  // Keep an opened draft mounted when returning to the list, so its note and
  // any failed uploads are not lost. Unopened assignments never mount details.
  function openAssignment(id: string) {
    setOpenedIds(ids => ids.includes(id) ? ids : [...ids, id]);
    setSelectedId(id);
  }

  useEffect(() => {
    if (previousSelection.current === visibleId) return;
    previousSelection.current = visibleId;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [visibleId]);

  const counts = Object.fromEntries(filters.map(item => [item.value,
    tasks?.filter(task => item.value === "all" || assessmentState(task, now).filter === item.value).length ?? 0]));
  return <section className="min-w-0 space-y-5 text-white">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><ClipboardList className="size-6" aria-hidden="true"/></span>
        <div><h2 ref={heading} tabIndex={-1} className="scroll-mt-32 text-2xl font-bold tracking-tight focus:outline-none sm:text-3xl">Assessments</h2><p className="mt-1 text-sm text-slate-400">Practice your art, submit artwork and review teacher feedback.</p></div>
      </div>
      <button type="button" disabled={busy !== null || !tasks && !error} onClick={refresh} className={`${secondaryButton} gap-2`}><RefreshCw className={`size-4 ${busy === "refresh" ? "motion-safe:animate-spin" : ""}`} aria-hidden="true"/> Refresh</button>
    </div>
    {error && (!selected || messageAssignment !== visibleId) && <Message type="error">{error}</Message>}
    {needsRefresh && <Message>Refresh to confirm your saved progress before making further changes. <button className="font-bold text-cyan-300 underline disabled:opacity-50" disabled={busy !== null} onClick={refresh}>Refresh now</button></Message>}
    {notice && (!selected || messageAssignment !== visibleId) && <Message type="success">{notice}</Message>}
    {!tasks && !error && <AssessmentSkeleton/>}
    {tasks && <>
      <div className={selected ? "hidden" : "space-y-4"}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter assessments">
        {filters.map(item => <button key={item.value} type="button" aria-pressed={filter === item.value} onClick={() => setFilter(item.value)}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-cyan-400 ${filter === item.value ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200" : "border-white/10 bg-[#10192f] text-slate-300 hover:border-white/25"}`}>
          {item.label}<span className="rounded-md bg-white/5 px-1.5 py-0.5 text-xs tabular-nums">{counts[item.value]}</span>
        </button>)}
      </div>
      {counts[filter] === 0 && <div className="rounded-2xl border border-white/10 bg-[#10192f] p-8 text-center"><ClipboardList className="mx-auto mb-3 size-9 text-slate-500" aria-hidden="true"/><h3 className="font-semibold">{tasks.length ? "No assessments match this filter" : "No assessments yet"}</h3><p className="mt-2 text-sm text-slate-400">{tasks.length ? "Choose another status to see your assignments." : "New assignments will appear here when your teacher publishes them."}</p></div>}
      <div className="grid gap-3">
        {tasks.filter(task => filter === "all" || assessmentState(task, now).filter === filter).map(task =>
          <AssignmentRow key={task.assignment} task={task} now={now} disabled={!!busy} onOpen={() => openAssignment(task.assignment)}/>
        )}
      </div>
      </div>
      {selected && <button type="button" disabled={!!busy} onClick={() => setSelectedId(null)} className={`${secondaryButton} gap-2`}><ArrowLeft className="size-4" aria-hidden="true"/> All assessments</button>}
      {tasks.filter(task => openedIds.includes(task.assignment)).map(task => {
        const state = assessmentState(task, now);
        const path = "/" + task.assignment;
        return <div key={task.assignment} className={visibleId !== task.assignment ? "hidden" : ""}>
          <AssessmentDetail task={task} now={now} busy={busy} blocked={needsRefresh} base={base}
            onStart={() => { if (!task.minutes || confirm("Start this timed assessment now? The timer will keep running even if you leave the page.")) mutate(path + "/start", {}, "Attempt started."); }}
            onSubmit={note => { if (state.last) mutate(path + "/" + state.last.id + "/submit", { note }, "Artwork submitted for teacher review."); }}
            onUpload={state.last ? upload(task, state.last) : async () => {}} onView={setTarget}
            error={messageAssignment === task.assignment ? error : ""} notice={messageAssignment === task.assignment ? notice : ""} onRefresh={refresh}/>
        </div>;
      })}
    </>}
    {target && <PrivateFileViewer title={target.title} fileName={target.fileName} loadFile={loadViewer} onClose={() => setTarget(null)}/>}
  </section>;
}

function AssessmentSkeleton() {
  return <div role="status" aria-busy="true">
    <span className="sr-only">Loading assignments…</span>
    <div aria-hidden="true" className="space-y-4 motion-safe:animate-pulse">
      <div className="flex flex-wrap gap-2">{filters.map(item => <SkeletonBlock key={item.value} className="h-11 w-24 rounded-xl"/>)}</div>
      {[0, 1].map(i => <div key={i} className="space-y-4 rounded-2xl border border-white/10 bg-[#10192f] p-4 sm:p-6">
        <div className="flex justify-between gap-2"><SkeletonBlock className="h-4 w-24"/><SkeletonBlock className="h-6 w-24 rounded-full"/></div>
        <SkeletonBlock className="h-6 w-2/3"/>
        <div className="flex flex-wrap gap-3">{[0, 1, 2].map(j => <SkeletonBlock key={j} className="h-4 w-24"/>)}</div>
        <div className="flex justify-between gap-3"><SkeletonBlock className="h-4 w-36"/><SkeletonBlock className="h-5 w-20"/></div>
      </div>)}
    </div>
  </div>;
}

function AssignmentRow({ task, now, disabled, onOpen }: { task: Assignment; now: number; disabled: boolean; onOpen: () => void }) {
  const state = assessmentState(task, now);
  const result = state.last?.result;
  const action = state.draft ? "Continue" : state.filter === "evaluated" ? "View result" : state.filter === "review" ? "View submission" : "View assignment";
  return <button type="button" disabled={disabled} onClick={onOpen}
    className="group w-full min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-4 text-left transition duration-200 hover:border-cyan-400/40 hover:bg-[#142038] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 disabled:cursor-wait disabled:opacity-70 sm:p-5">
    <span className="flex items-start gap-3 sm:gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-cyan-400/15 bg-cyan-400/10 text-cyan-300 sm:size-12"><ClipboardList className="size-5" aria-hidden="true"/></span>
      <span className="min-w-0 flex-1 space-y-3">
        <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="min-w-0 break-words text-xs font-semibold text-cyan-300">{task.category}</span>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badgeColor[state.filter]}`}>{state.label}</span>
        </span>
        <span className="block break-words text-lg font-bold leading-snug text-white">{task.title}</span>
        <span className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-300 sm:text-sm">
          <span className="inline-flex items-center gap-1.5"><Target className="size-4 text-slate-400" aria-hidden="true"/>{task.marks} marks</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4 text-slate-400" aria-hidden="true"/>{task.minutes ? task.minutes + " min" : "Untimed"}</span>
          {task.due_at && <span className="inline-flex min-w-0 items-center gap-1.5"><CalendarDays className="size-4 shrink-0 text-slate-400" aria-hidden="true"/><span>{state.closed ? "Closed" : "Due"} {dateLabel(task.due_at)}</span></span>}
        </span>
        <span className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
          <span className="text-xs text-slate-400 sm:text-sm">
            {result ? <span className="font-semibold text-emerald-300">Score: {result.score} / {task.marks}</span> :
              state.draft && state.deadline !== null && now > 0 ? <span className="font-semibold tabular-nums text-amber-200">{remainingLabel(state.deadline, now)} remaining</span> :
              state.last ? "Attempt " + state.last.attempt + (task.attempts === null ? "" : " of " + task.attempts) :
              task.attempts === null ? "Unlimited attempts" : task.attempts + (task.attempts === 1 ? " attempt" : " attempts")}
          </span>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-cyan-300">{action}<ArrowRight className="size-4 transition-transform motion-safe:group-hover:translate-x-1" aria-hidden="true"/></span>
        </span>
      </span>
    </span>
  </button>;
}

function AssessmentDetail({ task, now, busy, blocked, base, onStart, onSubmit, onUpload, onView, error, notice, onRefresh }: {
  task: Assignment; now: number; busy: string | null; blocked: boolean; base: string;
  onStart: () => void; onSubmit: (note: string) => void; onUpload: UploadBatch; onView: (target: ViewerTarget) => void;
  error: string; notice: string; onRefresh: () => void;
}) {
  const state = assessmentState(task, now);
  const { last, draft, closed, canStart } = state;
  const path = base + "/" + task.assignment;
  const actionPath = "/" + task.assignment;
  return <article className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#10192f]">
    <header className="space-y-4 border-b border-white/10 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="break-words text-sm font-semibold text-cyan-300">{task.category}</span>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${badgeColor[state.filter]}`}>{state.label}</span>
      </div>
      <h3 className="break-words text-xl font-bold leading-snug sm:text-2xl">{task.title}</h3>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Meta icon={Target} label="Total marks" value={String(task.marks)}/>
        <Meta icon={Clock3} label="Duration" value={task.minutes ? task.minutes + " min" : "Untimed"}/>
        <Meta icon={ClipboardList} label="Attempt limit" value={task.attempts === null ? "Unlimited" : String(task.attempts)}/>
      </div>
      {task.due_at && <div className={`flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${closed ? "bg-slate-400/10 text-slate-300" : "bg-amber-400/5 text-amber-200"}`}><CalendarDays className="mt-0.5 size-4 shrink-0" aria-hidden="true"/><span>{closed ? "Closed" : "Due"}: {dateLabel(task.due_at)}</span></div>}
    </header>
    <div className="space-y-5 p-4 sm:p-6">
      <div className="space-y-2"><h4 className="font-semibold">Instructions</h4><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-300">{task.instructions}</p></div>
      {task.criteria.length > 0 && <details className="group rounded-xl border border-white/10 bg-[#0d162a]">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-400 [&::-webkit-details-marker]:hidden"><span className="flex items-center gap-2"><Target className="size-4 text-cyan-300" aria-hidden="true"/> Marking criteria <span className="text-xs font-normal text-slate-400">({task.criteria.length})</span></span><ChevronDown className="size-4 shrink-0 text-slate-400 transition group-open:rotate-180" aria-hidden="true"/></summary>
        <dl className="divide-y divide-white/5 border-t border-white/10 px-3">{task.criteria.map(k => <div key={k.id} className="flex items-center justify-between gap-3 py-3 text-sm"><dt className="min-w-0 break-words text-slate-300">{k.label}</dt><dd className="shrink-0 font-semibold text-white">{k.marks} marks</dd></div>)}</dl>
      </details>}
      {!!task.files.length && <div className="space-y-3"><h4 className="text-sm font-semibold">Reference material</h4><ArtworkGallery files={task.files} path={path} label="Reference" onView={onView}/></div>}
      {!draft && error && <Message type="error">{error}{blocked && <button type="button" disabled={!!busy} onClick={onRefresh} className="ml-2 font-semibold underline disabled:opacity-50">Refresh</button>}</Message>}
      {!draft && notice && <Message type="success">{notice}</Message>}
      {canStart && <div className="flex flex-col gap-3 rounded-xl border border-cyan-400/15 bg-cyan-400/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="font-semibold">{last?.status === "revision" ? "Revise your artwork" : last ? "Ready for another attempt?" : "Ready to begin?"}</p><p className="mt-1 text-xs leading-5 text-slate-400">{task.minutes ? "The timer begins when you start." : "Upload your artwork when it is ready."}</p></div>
        <button type="button" disabled={!!busy || blocked || !now} className={`${primaryButton} shrink-0 gap-2`} onClick={onStart}>{busy === actionPath + "/start" ? <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true"/> : <ArrowRight className="size-4" aria-hidden="true"/>}{last?.status === "revision" ? "Start revision" : last ? "Start next attempt" : "Start assessment"}</button>
      </div>}
      {draft && last && <>
        <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-semibold">Attempt {last.attempt}</h4>{last.deadline && state.deadline !== null && now > 0 && <span className="flex items-center gap-2 rounded-lg bg-amber-400/10 px-3 py-2 text-sm font-bold tabular-nums text-amber-200"><Clock3 className="size-4" aria-hidden="true"/> {remainingLabel(state.deadline, now)} remaining</span>}</div>
        <DraftArtwork key={last.id} attempt={last} path={path} busy={!!busy} uploading={busy === actionPath + "/" + last.id + "/files"} blocked={blocked} onUpload={onUpload} onSubmit={onSubmit} onView={onView} error={error} notice={notice} onRefresh={onRefresh}/>
      </>}
      {last && !draft && <AttemptCard attempt={last} task={task} path={path} now={now} onView={onView}/>}
      {task.history.length > 1 && <details className="group rounded-xl border border-white/10"><summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 p-3 text-sm font-semibold text-slate-300 focus-visible:outline-2 focus-visible:outline-cyan-400 [&::-webkit-details-marker]:hidden">Previous attempts ({task.history.length - 1})<ChevronDown className="size-4 transition group-open:rotate-180" aria-hidden="true"/></summary><div className="space-y-3 border-t border-white/10 p-3">{task.history.slice(1).map(attempt => <AttemptCard key={attempt.id} attempt={attempt} task={task} path={path} now={now} onView={onView}/>)}</div></details>}
    </div>
  </article>;
}

function Meta({ icon: Icon, label, value }: { icon: typeof Clock3; label: string; value: string }) {
  return <div className="flex min-w-0 items-center gap-2 rounded-xl border border-white/5 bg-[#0b1427] p-3"><Icon className="size-4 shrink-0 text-cyan-300" aria-hidden="true"/><div className="min-w-0"><p className="text-xs text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-semibold">{value}</p></div></div>;
}

function AttemptCard({ attempt, task, path, now, onView }: { attempt: Attempt; task: Assignment; path: string; now: number; onView: (target: ViewerTarget) => void }) {
  const result = attempt.result;
  const expired = attempt.status === "draft" && [attempt.deadline, task.due_at].some(value => value && Date.parse(value) <= now);
  const label = expired ? "Expired" : attempt.status === "revision" ? "Revision requested" : attempt.status === "reviewing" ? "Under review" : attempt.status === "submitted" ? "Submitted" : attempt.status === "evaluated" ? "Evaluated" : attempt.status.replaceAll("_", " ");
  const reviewed = attempt.status === "evaluated" || attempt.status === "revision";
  const percent = result && task.marks > 0 ? Math.round(result.score / task.marks * 100) : 0;
  return <div className="space-y-4 rounded-xl border border-white/10 bg-[#0c1528] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="font-bold">Attempt {attempt.attempt}</h4><span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${attempt.status === "evaluated" ? badgeColor.evaluated : reviewed || attempt.status === "submitted" || attempt.status === "reviewing" ? badgeColor.review : badgeColor.closed}`}>{label}</span></div>
    {attempt.submitted_at && <p className="text-xs text-slate-400">Submitted {dateLabel(attempt.submitted_at)}</p>}
    {!!attempt.files.length && <div className="space-y-2"><h5 className="text-sm font-medium text-slate-300">Your artwork</h5><ArtworkGallery files={attempt.files} path={path} label="Artwork" onView={onView}/></div>}
    {attempt.note && <p className="whitespace-pre-wrap break-words text-sm leading-6 text-slate-300"><span className="font-semibold text-white">Your note: </span>{attempt.note}</p>}
    {!result && (attempt.status === "submitted" || attempt.status === "reviewing") && <Message><span className="flex items-center gap-2"><CheckCircle2 className="size-4 shrink-0 text-cyan-300" aria-hidden="true"/> Your artwork is saved. Feedback will appear here after your teacher reviews it.</span></Message>}
    {result && <div className="space-y-4 border-t border-white/10 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 text-sm font-semibold text-slate-300"><Star className="size-4 text-amber-300" aria-hidden="true"/> Score</p><p className="mt-1 text-3xl font-bold text-cyan-300">{result.score}<span className="text-base font-normal text-slate-400"> / {task.marks} marks</span></p></div><span className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xl font-bold text-white">{percent}%</span></div>
      <div className="space-y-3">{task.criteria.map(k => {
        const score = result.scores?.[k.id];
        return <div key={k.id} className="space-y-1.5"><div className="flex items-center justify-between gap-3 text-sm"><span className="min-w-0 break-words text-slate-300">{k.label}</span><span className="shrink-0 font-semibold">{score ?? "—"} / {k.marks}</span></div><div className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: Math.max(0, Math.min(100, (score ?? 0) / Math.max(1, k.marks) * 100)) + "%" }}/></div></div>;
      })}</div>
      {result.feedback && <div className="rounded-xl border border-white/10 bg-[#10192f] p-4"><h5 className="text-sm font-semibold">Teacher feedback</h5><p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">{result.feedback}</p></div>}
      {result.corrected && <button type="button" className={`${secondaryButton} gap-2 border-cyan-400/30 text-cyan-200`} onClick={() => onView({ title: "Teacher correction", fileName: "teacher-correction", path: path + "/" + attempt.id + "/correction" })}><FileText className="size-4" aria-hidden="true"/> View teacher correction</button>}
    </div>}
  </div>;
}
