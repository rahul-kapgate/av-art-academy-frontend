"use client";

import { useEffect, useRef, useState } from "react";
import { Download, ExternalLink, FileText, FolderOpen, ImageIcon, Link2, Search } from "lucide-react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { learningApi } from "../api/learningApi";
import type { LearningResource } from "../types";
import ResourceViewer, { downloadResource } from "./ResourceViewer";

const labels = { pdf: "PDF", image: "Image", link: "Link" };
function sizeLabel(bytes: number | null) {
  if (!bytes) return "";
  return bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function ResourcesSection({ courseId }: { courseId: string }) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; resources?: LearningResource[]; error?: string } | null>(null);
  const [search, setSearch] = useState("");
  const [type, setType] = useState<"all" | LearningResource["resourceType"]>("all");

  useEffect(() => {
    const controller = new AbortController();
    learningApi.listResources(courseId, controller.signal).then(
      ({ resources }) => { if (!controller.signal.aborted) setResult({ revision, resources }); },
      error => { if (!controller.signal.aborted) setResult({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, revision]);

  const current = result?.revision === revision ? result : null;
  const visible = (current?.resources ?? []).filter(resource =>
    (type === "all" || resource.resourceType === type) &&
    `${resource.title} ${resource.description ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return <section className="space-y-5">
    <div>
      <h2 className="text-2xl font-bold tracking-tight">Resources</h2>
      <p className="mt-1 text-sm text-slate-400">Study materials for your course.</p>
    </div>
    {!current ? <LoadingState kind="resources">Loading resources…</LoadingState> : current.error ? <div className="space-y-3">
      <Message type="error">{current.error}</Message>
      <button className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button>
    </div> : <>
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-[#10192f] px-3">
          <Search className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="sr-only">Search resources</span>
          <input className="min-h-11 min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-400" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search resources…" />
        </label>
        <label className="sr-only" htmlFor="resource-type">File type</label>
        <select id="resource-type" value={type} onChange={e => setType(e.target.value as typeof type)} className="min-h-11 rounded-xl border border-white/15 bg-[#10192f] px-3 text-sm text-white">
          <option value="all">All types</option><option value="pdf">PDF</option><option value="image">Images</option><option value="link">Links</option>
        </select>
      </div>
      {visible.length ? <div className="grid gap-3 xl:grid-cols-2">
        {visible.map(resource => <ResourceCard key={resource.id} resource={resource} courseId={courseId} />)}
      </div> : <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center">
        <FolderOpen className="mx-auto mb-3 size-10 text-cyan-300/70" aria-hidden="true" />
        <p className="font-semibold">{search || type !== "all" ? "No matching resources" : "No resources available yet"}</p>
        <p className="mt-1 text-sm text-slate-400">{search || type !== "all" ? "Try another search or file type." : "Study materials will appear here when published."}</p>
      </div>}
    </>}
  </section>;
}

function ResourceCard({ resource, courseId }: { resource: LearningResource; courseId: string }) {
  const [busy, setBusy] = useState<"view" | "download" | null>(null);
  const [error, setError] = useState("");
  const [viewing, setViewing] = useState(false);
  const request = useRef<AbortController | null>(null);
  const popup = useRef<Window | null>(null);

  useEffect(() => () => {
    request.current?.abort();
    popup.current?.close();
  }, []);

  async function openResource(mode: "view" | "download") {
    if (request.current) return;
    if (mode === "view" && resource.resourceType !== "link") {
      setError("");
      setViewing(true);
      return;
    }
    if (resource.resourceType === "link") {
      const tab = window.open("about:blank", "_blank");
      if (!tab) { setError("Allow pop-ups to open this link."); return; }
      tab.opener = null;
      popup.current = tab;
    }
    const controller = new AbortController();
    request.current = controller;
    setBusy(mode);
    setError("");
    try {
      if (resource.resourceType === "link") {
        const access = await learningApi.access(courseId, resource.id, "view", controller.signal);
        if (controller.signal.aborted) return;
        const url = new URL(access.url);
        if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid resource link.");
        if (!popup.current || popup.current.closed) throw new Error("The resource tab was closed. Try again.");
        popup.current.location.replace(url.href);
        popup.current = null;
      } else {
        const blob = await learningApi.file(courseId, resource.id, controller.signal);
        if (controller.signal.aborted) return;
        downloadResource(blob, resource.fileName || resource.title);
      }
    } catch (err) {
      popup.current?.close();
      popup.current = null;
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : getApiErrorMessage(err));
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setBusy(null);
    }
  }

  const Icon = resource.resourceType === "pdf" ? FileText : resource.resourceType === "image" ? ImageIcon : Link2;
  return <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-white/10 bg-[#10192f] p-4">
    <div className="flex min-w-0 items-start gap-3">
      <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${resource.resourceType === "pdf" ? "bg-red-400/10 text-red-300" : "bg-cyan-400/10 text-cyan-300"}`}><Icon className="size-5" aria-hidden="true" /></div>
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-semibold leading-snug">{resource.title}</h3>
        <p className="mt-1 text-xs text-slate-400">{labels[resource.resourceType]}{resource.fileSize ? ` · ${sizeLabel(resource.fileSize)}` : ""}</p>
      </div>
    </div>
    {resource.description && <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">{resource.description}</p>}
    <div className="mt-auto flex flex-wrap gap-2">
      <button type="button" disabled={busy !== null} onClick={() => openResource("view")} className={`${primaryButton} flex-1 gap-2`}>
        {busy === "view" ? "Opening…" : resource.resourceType === "link" ? "Open Link" : "View"} <ExternalLink className="size-4" aria-hidden="true" />
      </button>
      {resource.resourceType !== "link" && <button type="button" disabled={busy !== null} onClick={() => openResource("download")} className={`${secondaryButton} gap-2`}>
        <Download className="size-4" aria-hidden="true" /> {busy === "download" ? "Preparing…" : "Download"}
      </button>}
    </div>
    {error && <Message type="error">{error}</Message>}
    {viewing && <ResourceViewer resource={resource} courseId={courseId} onClose={() => setViewing(false)}/>}
  </article>;
}
