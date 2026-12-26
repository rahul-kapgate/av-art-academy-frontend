"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { CheckCircle2, Circle, Clock3 } from "lucide-react";
import { normalizeApiError } from "@/src/lib/api/apiError";
import { Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { videoApi, type Lecture, type ProgressChange, type VideoProgress } from "./api";
import { createProgressQueue, formatVideoTime, resumePosition } from "./progressQueue";
import YouTubePlayer, { type VideoPlayerHandle } from "./YouTubePlayer";

export type LecturePanelHandle = { flush: () => Promise<boolean> };

export default function LecturePanel({ courseId, lecture, onProgress, onReload, ref }: {
  courseId: string; lecture: Lecture;
  onProgress: (id: string, progress: VideoProgress) => void;
  onReload: () => void;
  ref?: Ref<LecturePanelHandle>;
}) {
  const [saved, setSaved] = useState(lecture.progress);
  const [startSeconds] = useState(() => resumePosition(
    lecture.progress.positionSeconds,
    lecture.durationSeconds ?? lecture.progress.observedDurationSeconds,
    Boolean(lecture.progress.completedAt),
  ));
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState("");
  const [fatal, setFatal] = useState(false);
  const player = useRef<VideoPlayerHandle>(null);
  const queue = useRef<ReturnType<typeof createProgressQueue> | null>(null);
  const { id, mediaVersion } = lecture;
  const completed = Boolean(saved.completedAt);
  const duration = lecture.durationSeconds ?? saved.observedDurationSeconds;
  const supported = lecture.videoProvider === "youtube";

  useEffect(() => {
    const controller = new AbortController();
    const active = createProgressQueue(async change => {
      const result = await videoApi.save(courseId, id, mediaVersion, change, controller.signal);
      if (!controller.signal.aborted) {
        setSaved(result.progress);
        onProgress(id, result.progress);
      }
    }, (next, failure) => {
      if (controller.signal.aborted) return;
      setStatus(next);
      if (next === "error") {
        const apiError = normalizeApiError(failure);
        setError(apiError.message);
        if ([401, 403, 404, 409].includes(apiError.status)) {
          player.current?.pause();
          setFatal(true);
        }
      } else setError("");
    });
    queue.current = active;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (active.isDirty()) { event.preventDefault(); event.returnValue = ""; }
    };
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      active.stop();
      controller.abort();
      queue.current = null;
    };
  }, [courseId, id, mediaVersion, onProgress]);

  const onSample = useCallback((change: ProgressChange) => queue.current?.enqueue(change), []);
  useImperativeHandle(ref, () => ({
    async flush() {
      const sample = player.current?.sample(true);
      if (sample) queue.current?.enqueue(sample);
      return await queue.current?.flush() ?? true;
    },
  }), []);

  function toggleComplete() {
    const sample = player.current?.sample();
    queue.current?.enqueue({ ...sample, completed: !completed });
  }

  return <article className="min-w-0 space-y-4 rounded-2xl border border-white/10 bg-[#10192f] p-3 sm:p-5">
    {!fatal && supported ? <YouTubePlayer ref={player} videoId={lecture.videoId} title={lecture.title} startSeconds={startSeconds} onSample={onSample} />
      : <Message type="error">{fatal ? "Playback stopped because this lesson or your access has changed." : "This video provider is not supported yet."}</Message>}
    <div className="space-y-2">
      <h3 className="break-words text-lg font-bold sm:text-xl">{lecture.title}</h3>
      {lecture.description && <p className="whitespace-pre-line text-sm leading-6 text-slate-300">{lecture.description}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
        {duration && <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4 text-cyan-300" aria-hidden="true" />{formatVideoTime(duration)}</span>}
        {saved.positionSeconds > 0 && <span>Saved at {formatVideoTime(saved.positionSeconds)}</span>}
        {completed && <span className="font-semibold text-emerald-300">Completed</span>}
      </div>
    </div>
    {duration !== null && duration > 0 && <div role="progressbar" aria-label="Saved playback position" aria-valuemin={0} aria-valuemax={duration} aria-valuenow={Math.min(saved.positionSeconds, duration)} className="h-1.5 overflow-hidden rounded-full bg-white/10">
      <div className="h-full rounded-full bg-cyan-400 transition-[width]" style={{ width: `${Math.min(100, saved.positionSeconds / duration * 100)}%` }} />
    </div>}
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
      <p role="status" className="text-xs text-slate-400">{status === "saving" ? "Saving progress…" : status === "error" ? "Progress not saved" : saved.updatedAt ? "Progress saved" : "Progress saves while watching"}</p>
      <button type="button" className={`${secondaryButton} gap-2`} disabled={fatal || !supported || status !== "idle"} onClick={toggleComplete}>
        {completed ? <CheckCircle2 className="size-4 text-emerald-300" aria-hidden="true" /> : <Circle className="size-4" aria-hidden="true" />}
        {completed ? "Mark as incomplete" : "Mark as complete"}
      </button>
    </div>
    {status === "error" && <div className="space-y-2">
      <Message type="error">{error}</Message>
      <button className={secondaryButton} onClick={fatal ? onReload : () => queue.current?.retry()}>{fatal ? "Reload lessons (discard unsaved progress)" : "Retry save"}</button>
    </div>}
  </article>;
}
