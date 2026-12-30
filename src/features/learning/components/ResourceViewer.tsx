"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Minus, Plus, X } from "lucide-react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { learningApi } from "../api/learningApi";
import type { LearningResource } from "../types";

export function downloadResource(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function ResourceViewer({ courseId, resource, onClose }: {
  courseId: string; resource: LearningResource; onClose: () => void;
}) {
  const loadFile = useCallback((signal: AbortSignal) => learningApi.file(courseId, resource.id, signal), [courseId, resource.id]);
  return <PrivateFileViewer title={resource.title} fileName={resource.fileName || resource.title} loadFile={loadFile} onClose={onClose}/>;
}

// Shared private viewer. The caller supplies an authenticated file loader or a local draft Blob.
export function PrivateFileViewer({ title, fileName, loadFile, onClose }: {
  title: string; fileName: string; loadFile: (signal: AbortSignal) => Promise<Blob>; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; blob?: Blob; error?: string } | null>(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    loadFile(controller.signal).then(
      blob => { if (!controller.signal.aborted) setResult({ revision, blob }); },
      error => { if (!controller.signal.aborted) setResult({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [loadFile, revision]);

  const current = result?.revision === revision ? result : null;
  return <dialog ref={dialog} aria-label={title}
    onCancel={event => { event.preventDefault(); onClose(); }}
    className="fixed inset-0 m-auto h-dvh max-h-dvh w-screen max-w-none overflow-hidden bg-[#080d1d] text-white backdrop:bg-black/75 sm:h-[92dvh] sm:w-[min(1100px,95vw)] sm:rounded-2xl sm:border sm:border-white/15">
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/10 bg-[#10192f] p-3 sm:p-4">
        <h2 className="min-w-0 flex-1 truncate text-sm font-semibold sm:text-base" title={title}>{title}</h2>
        {current?.blob && <button type="button" className={`${secondaryButton} gap-2 px-3`} aria-label="Download file" onClick={() => downloadResource(current.blob!, withFileExtension(fileName, current.blob!.type))}>
          <Download className="size-4" aria-hidden="true"/><span className="hidden sm:inline">Download</span>
        </button>}
        <button type="button" aria-label="Close viewer" className={`${secondaryButton} px-3`} onClick={onClose}><X className="size-5" aria-hidden="true"/></button>
      </header>
      {!current ? <LoadingState kind="document">Loading resource…</LoadingState> : current.error || !current.blob ? <div className="space-y-3 p-5">
        <Message type="error">{current.error || "Resource unavailable."}</Message>
        <button className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button>
      </div> : current.blob.type === "application/pdf" ? <PdfPages key={revision} blob={current.blob}/> : <ImagePreview blob={current.blob} title={title}/>}
    </div>
  </dialog>;
}

function withFileExtension(fileName: string, mime: string) {
  if (/\.[a-z0-9]{1,5}$/i.test(fileName)) return fileName;
  const extensions: Record<string, string> = { "application/pdf": ".pdf", "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
  return fileName + (extensions[mime] || "");
}

function ImagePreview({ blob, title }: { blob: Blob; title: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const objectUrl = URL.createObjectURL(blob);
    const element = image.current;
    if (element) element.src = objectUrl;
    return () => {
      element?.removeAttribute("src");
      URL.revokeObjectURL(objectUrl);
    };
  }, [blob]);
  // This is a private, in-memory Blob URL, not a remote optimized image.
  return <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img ref={image} alt={title} className="max-h-full max-w-full object-contain"/>
  </div>;
}

function PdfPages({ blob }: { blob: Blob }) {
  const [document, setDocument] = useState<PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(600);
  const [error, setError] = useState("");
  const [rendering, setRendering] = useState(true);
  const scroll = useRef<HTMLDivElement>(null);
  const canvasHost = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    let cleanup: (() => Promise<void>) | undefined;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      if (cancelled) return;
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf-assets/pdf.worker.min.mjs";
      const data = new Uint8Array(await blob.arrayBuffer());
      if (cancelled) return;
      const task = pdfjs.getDocument({
        data, isEvalSupported: false,
        cMapUrl: "/pdf-assets/cmaps/", cMapPacked: true,
        standardFontDataUrl: "/pdf-assets/standard_fonts/",
        wasmUrl: "/pdf-assets/wasm/", iccUrl: "/pdf-assets/iccs/",
      });
      cleanup = () => task.destroy();
      const pdf = await task.promise;
      if (!cancelled) setDocument(pdf);
    })().catch(() => { if (!cancelled) setError("Unable to open this PDF. You can download the original file."); });
    return () => { cancelled = true; void cleanup?.().catch(() => {}); };
  }, [blob]);

  useEffect(() => {
    const container = scroll.current;
    if (!container) return;
    const observer = new ResizeObserver(() => setWidth(Math.max(100, Math.min(950, container.clientWidth - 24))));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!document) return;
    let cancelled = false;
    let task: RenderTask | undefined;
    (async () => {
      setRendering(true);
      setError("");
      const pdfPage = await document.getPage(page);
      if (cancelled) return;
      const original = pdfPage.getViewport({ scale: 1 });
      const viewport = pdfPage.getViewport({ scale: width / original.width * zoom });
      // Limit pixels for large scans and mobile GPUs.
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(8_000_000 / (viewport.width * viewport.height)));
      const canvas = window.document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width * scale));
      canvas.height = Math.max(1, Math.floor(viewport.height * scale));
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      canvas.setAttribute("aria-label", `PDF page ${page}`);
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Canvas unavailable");
      task = pdfPage.render({ canvas, canvasContext: context, viewport, transform: [scale, 0, 0, scale, 0, 0] });
      await task.promise;
      if (!cancelled) canvasHost.current?.replaceChildren(canvas);
    })().catch(() => { if (!cancelled) setError("Unable to render this page. Try another page or download the PDF."); })
      .finally(() => { if (!cancelled) setRendering(false); });
    return () => { cancelled = true; task?.cancel(); };
  }, [document, page, width, zoom]);

  const total = document?.numPages || 0;
  const move = (next: number) => {
    if (next < 1 || next > total) return;
    setPage(next);
    scroll.current?.scrollTo({ top: 0, left: 0 });
  };
  return <>
    <div className="flex shrink-0 flex-wrap items-center justify-center gap-2 border-b border-white/10 bg-[#10192f] p-2 text-sm">
      <button type="button" className={`${secondaryButton} px-3`} disabled={page <= 1 || !total} aria-label="Previous page" onClick={() => move(page-1)}><ChevronLeft className="size-4"/></button>
      <span className="tabular-nums">Page {total ? page : "—"} / {total || "—"}</span>
      <button type="button" className={`${secondaryButton} px-3`} disabled={page >= total} aria-label="Next page" onClick={() => move(page+1)}><ChevronRight className="size-4"/></button>
      <span className="mx-1 h-6 border-l border-white/15"/>
      <button type="button" className={`${secondaryButton} px-3`} disabled={!total || zoom <= 0.75} aria-label="Zoom out" onClick={() => setZoom(z => Math.max(0.75,z-0.25))}><Minus className="size-4"/></button>
      <button type="button" className={`${secondaryButton} min-w-16 px-2 tabular-nums`} disabled={!total} aria-label="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom*100)}%</button>
      <button type="button" className={`${secondaryButton} px-3`} disabled={!total || zoom >= 2.5} aria-label="Zoom in" onClick={() => setZoom(z => Math.min(2.5,z+0.25))}><Plus className="size-4"/></button>
    </div>
    <div ref={scroll} className="min-h-0 flex-1 overflow-auto overscroll-contain bg-[#060b18] p-3">
      {error ? <Message type="error">{error}</Message> : rendering && <div className="pb-3 text-center"><LoadingState>{total ? "Rendering page…" : "Opening PDF…"}</LoadingState></div>}
      <div ref={canvasHost} className={`mx-auto w-max max-w-none ${error || rendering ? "hidden" : ""}`}/>
    </div>
  </>;
}
