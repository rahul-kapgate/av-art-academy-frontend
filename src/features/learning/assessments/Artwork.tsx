"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, CloudUpload, FileImage, FileText, ImagePlus, Loader2, Maximize2, X } from "lucide-react";
import { apiBlobRequest } from "@/src/lib/api/client";
import { Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { ACCEPT_ARTWORK, MAX_ARTWORK, fileKey, formatSize, isImage, selectArtwork, type Attachment, type Attempt } from "./model";

export type ViewerTarget = { title: string; fileName: string; path?: string; blob?: Blob };
export type UploadProgress = { index: number; total: number; name: string; percent: number | null };
export type UploadBatch = (
  files: File[],
  onSaved: (file: File) => void,
  onProgress: (progress: UploadProgress | null) => void,
) => Promise<void>;

// Artwork is private. Fetch only visible image thumbnails with the authenticated API.
function PrivateThumbnail({ path }: { path: string }) {
  const host = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [state, setState] = useState<"idle" | "ready" | "failed">("idle");
  useEffect(() => {
    const abort = new AbortController();
    let url: string | undefined;
    const load = async () => {
      try {
        const blob = await apiBlobRequest({ url: path, method: "GET", signal: abort.signal, timeout: 60000 });
        if (abort.signal.aborted) return;
        if (!blob.type.startsWith("image/")) { setState("failed"); return; }
        url = URL.createObjectURL(blob);
        if (image.current) image.current.src = url;
        setState("ready");
      } catch { if (!abort.signal.aborted) setState("failed"); }
    };
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((entries, io) => {
      if (entries.some(entry => entry.isIntersecting)) { io.disconnect(); void load(); }
    }, { rootMargin: "0px" }) : null;
    if (observer && host.current) observer.observe(host.current); else void load();
    return () => { observer?.disconnect(); abort.abort(); if (url) URL.revokeObjectURL(url); };
  }, [path]);
  return <div ref={host} className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#090f20] text-slate-400">
    {state !== "ready" && <FileImage className={`size-7 ${state === "idle" ? "motion-safe:animate-pulse" : ""}`} aria-hidden="true"/>}
    {/* Private in-memory Blob. Keep the full artwork visible, without cropping. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={image} alt="" className={`absolute inset-0 h-full w-full object-contain p-2 ${state === "ready" ? "" : "invisible"}`} onError={() => setState("failed")}/>
  </div>;
}

function LocalThumbnail({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div className="relative flex aspect-[4/3] items-center justify-center bg-[#090f20] text-slate-400">
    {file.type.startsWith("image/") ? <>
      {failed && <FileImage className="size-8" aria-hidden="true"/>}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={image} alt="" onError={() => setFailed(true)} className={`absolute inset-0 h-full w-full object-contain p-2 ${failed ? "invisible" : ""}`}/>
    </> : <div className="flex flex-col items-center gap-2"><FileText className="size-8 text-rose-300" aria-hidden="true"/><span className="text-xs font-semibold">PDF</span></div>}
  </div>;
}

export function ArtworkGallery({ files, path, label, onView }: {
  files: Attachment[]; path: string; label: string; onView: (target: ViewerTarget) => void;
}) {
  if (!files.length) return null;
  return <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
    {files.map((file, i) => {
      const title = `${label} ${i + 1}`;
      const url = path + "/files/" + file.id;
      return <button key={file.id} type="button" onClick={() => onView({ title, fileName: file.name, path: url })}
        aria-label={`Preview ${title.toLowerCase()}`} className="group min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#0c1427] text-left transition hover:border-cyan-400/50 focus-visible:outline-2 focus-visible:outline-cyan-400">
        {isImage(file.name) ? <PrivateThumbnail path={url}/> : <div className="flex aspect-[4/3] flex-col items-center justify-center gap-2 bg-[#090f20] text-slate-400"><FileText className="size-8 text-rose-300" aria-hidden="true"/><span className="text-xs">PDF</span></div>}
        <div className="flex min-w-0 items-center justify-between gap-2 p-3">
          <div className="min-w-0"><p className="truncate text-xs font-semibold text-white sm:text-sm">{title}</p><p className="mt-1 truncate text-xs text-slate-400">{isImage(file.name) ? "Image" : "PDF"} · View</p></div>
          <Maximize2 className="size-4 shrink-0 text-cyan-300 group-hover:text-white" aria-hidden="true"/>
        </div>
      </button>;
    })}
  </div>;
}

export function DraftArtwork({ attempt, path, busy, uploading, blocked, onUpload, onSubmit, onView, error, notice, onRefresh }: {
  attempt: Attempt; path: string; busy: boolean; uploading: boolean; blocked: boolean; onUpload: UploadBatch;
  onSubmit: (note: string) => void; onView: (target: ViewerTarget) => void;
  error: string; notice: string; onRefresh: () => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const uploadLock = useRef(false);
  const [queue, setQueue] = useState<File[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [note, setNote] = useState(attempt.note || "");
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const saved = attempt.files.length;
  const slots = MAX_ARTWORK - saved - queue.length;
  const disabled = busy || blocked;
  const selectionDisabled = disabled || queue.length > 0;

  function remove(file: File) {
    setQueue(current => current.filter(item => fileKey(item) !== fileKey(file)));
  }

  async function uploadFiles(files: File[]) {
    if (disabled || uploadLock.current || !files.length) return;
    uploadLock.current = true;
    try {
      await onUpload(files, remove, setProgress);
    } finally {
      uploadLock.current = false;
      setProgress(null);
    }
  }

  function add(files: File[]) {
    if (selectionDisabled || uploadLock.current || !files.length) return;
    const result = selectArtwork(files, [], saved);
    setQueue(result.files);
    setErrors(result.errors);
    // Picker, camera and drag/drop all use the same immediate upload path.
    // Failed files stay in the queue for an explicit retry or removal.
    if (result.files.length) void uploadFiles(result.files);
  }
  return <div className="space-y-5 rounded-2xl border border-cyan-400/20 bg-[#0c1528] p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><h4 className="font-bold text-white">Your artwork</h4><p className="mt-1 text-sm leading-5 text-slate-400">Choose files to upload. Submit for review when you are ready.</p></div>
      <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200">{saved} / {MAX_ARTWORK} uploaded</span>
    </div>
    {saved > 0 && <div className="space-y-2"><h5 className="flex items-center gap-2 text-sm font-semibold text-emerald-300"><CheckCircle2 className="size-4" aria-hidden="true"/> Uploaded artwork</h5>
      <ArtworkGallery files={attempt.files} path={path} label="Artwork" onView={onView}/>
      <p className="text-xs leading-relaxed text-emerald-300">Saved to your draft. Not submitted yet.</p>
    </div>}
    {slots > 0 && <div
      onDragOver={event => { event.preventDefault(); if (!selectionDisabled) setDragging(true); }}
      onDragLeave={event => { if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
      onDrop={event => { event.preventDefault(); setDragging(false); add(Array.from(event.dataTransfer.files)); }}
      className={`space-y-3 rounded-2xl border-2 border-dashed p-5 text-center transition-colors sm:p-7 ${dragging ? "border-cyan-300 bg-cyan-400/10" : "border-cyan-400/30 bg-[#101c30]"}`}>
      <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><CloudUpload className="size-7" aria-hidden="true"/></div>
      <div><p className="font-semibold text-white">Choose your artwork</p><p className="mt-1 text-xs leading-5 text-slate-400">Drag &amp; drop, browse files or take a photo.<br/>JPG, PNG, WebP or PDF · Max 10 MB each<br/>{slots} more {slots === 1 ? "file" : "files"} allowed</p></div>
      <p className="mx-auto max-w-sm text-xs leading-5 text-amber-200">Files upload automatically when selected and cannot be removed once saved. Choose your final artwork carefully.</p>
      <input ref={picker} type="file" multiple accept={ACCEPT_ARTWORK} className="hidden" disabled={selectionDisabled} onChange={event => { add(Array.from(event.currentTarget.files || [])); event.currentTarget.value = ""; }}/>
      <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="hidden" disabled={selectionDisabled} onChange={event => { add(Array.from(event.currentTarget.files || [])); event.currentTarget.value = ""; }}/>
      <div className="flex flex-wrap justify-center gap-2">
        <button type="button" className={`${primaryButton} gap-2`} disabled={selectionDisabled} onClick={() => picker.current?.click()}><ImagePlus className="size-4" aria-hidden="true"/> Choose files</button>
        <button type="button" className={`${secondaryButton} gap-2 md:hidden`} disabled={selectionDisabled} onClick={() => camera.current?.click()}><Camera className="size-4" aria-hidden="true"/> Take photo</button>
      </div>
    </div>}
    {error && <Message type="error">{error}{blocked && <button type="button" disabled={busy} onClick={onRefresh} className="ml-2 font-semibold underline disabled:opacity-50">Refresh</button>}</Message>}
    {notice && <Message type="success">{notice}</Message>}
    {!!errors.length && <Message type="error"><ul className="space-y-1 break-words">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></Message>}
    {!!queue.length && <div className="space-y-3">
      <h5 className="flex items-center gap-2 text-sm font-semibold">{uploading ? <><Loader2 className="size-4 text-cyan-300 motion-safe:animate-spin" aria-hidden="true"/> Uploading artwork…</> : "Files not uploaded yet"}</h5>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {queue.map(file => <div key={fileKey(file)} className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#111c31]">
          <button type="button" aria-label={"Preview " + file.name} onClick={() => onView({ title: file.name, fileName: file.name, blob: file })} className="block w-full text-left focus-visible:outline-2 focus-visible:outline-cyan-400">
            <LocalThumbnail file={file}/>
            <div className="p-3"><p title={file.name} className="truncate text-xs font-semibold">{file.name}</p><p className="mt-1 text-xs text-slate-400">{formatSize(file.size)}</p></div>
          </button>
          <button type="button" disabled={disabled} aria-label={"Remove " + file.name} onClick={() => remove(file)} className="absolute right-1.5 top-1.5 flex size-9 items-center justify-center rounded-lg border border-white/15 bg-[#0b1020]/90 text-white hover:bg-red-950 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-cyan-400"><X className="size-4" aria-hidden="true"/></button>
        </div>)}
      </div>
      {!uploading && <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs leading-5 text-slate-400">{blocked ? "Refresh first to confirm which files were saved." : "Retry these files or remove them to choose different artwork."}</p>
        <button type="button" disabled={disabled || saved + queue.length > MAX_ARTWORK} className={`${secondaryButton} gap-2 border-cyan-400/35 text-cyan-200`} onClick={() => void uploadFiles(queue)}>
          <CloudUpload className="size-4" aria-hidden="true"/> Retry {queue.length === 1 ? "upload" : "uploads"}
        </button>
      </div>}
    </div>}
    {progress && <div className="space-y-2 rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-3" role="status">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold"><span>{progress.percent === 100 ? "Saving" : "Uploading"} file {progress.index} of {progress.total}</span><span className="text-cyan-300">{progress.percent !== null ? progress.percent + "%" : "Working…"}</span></div>
      <progress className="h-2 w-full overflow-hidden rounded-full accent-cyan-400" max={100} value={progress.percent ?? undefined}/>
      <p className="truncate text-xs text-slate-400">{progress.name}</p>
    </div>}
    <form className="space-y-3 border-t border-white/10 pt-4" onSubmit={event => { event.preventDefault(); if (!disabled && !uploadLock.current && !queue.length && saved > 0 && confirm("Submit your artwork for review? You cannot edit this attempt after submitting.")) onSubmit(note); }}>
      <label className="block text-sm font-medium">Note for your teacher <span className="font-normal text-slate-400">(optional)</span>
        <textarea value={note} onChange={event => setNote(event.target.value)} disabled={disabled} maxLength={2000} rows={3} placeholder="Tell your teacher about your artwork…" className="mt-2 block w-full resize-y rounded-xl border border-white/10 bg-[#10192f] p-3 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"/>
      </label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-5 text-slate-400">{uploading ? "Please wait for the upload to finish." : queue.length ? "Retry or remove files that have not uploaded." : saved ? "Ready to submit for teacher review." : "Choose at least one file to submit."}</p>
        <button type="submit" disabled={disabled || !saved || !!queue.length} className={`${primaryButton} shrink-0 gap-2`}><CheckCircle2 className="size-4" aria-hidden="true"/> Submit for review</button>
      </div>
    </form>
  </div>;
}
