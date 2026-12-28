"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { copyShareUrl, nativeShare, whatsAppShareUrl } from "./share";

type CopyState = "idle" | "copied" | "manual";

export function BlogShare({ title, canonicalUrl }: { title: string; canonicalUrl: string }) {
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [sharing, setSharing] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (open && copyState === "manual") {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [open, copyState]);

  async function share() {
    if (open) {
      setOpen(false);
      return;
    }
    setCopyState("idle");
    setSharing(true);
    const result = await nativeShare(navigator, { title, url: canonicalUrl });
    setSharing(false);
    if (result === "fallback") setOpen(true);
  }

  async function copy() {
    const copied = await copyShareUrl(navigator, canonicalUrl);
    setCopyState(copied ? "copied" : "manual");
  }

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-label="Share article"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={sharing}
        onClick={() => { void share(); }}
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-cyan-300 transition-colors hover:border-cyan-400/60 hover:bg-cyan-400/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 disabled:opacity-60"
      >
        <Share2 size={16} aria-hidden="true" />
        Share
      </button>
      {open && (
        <div id={menuId} role="group" aria-label="Share article options" className="absolute right-0 top-full z-20 mt-2 w-[min(16rem,calc(100vw-2rem))] space-y-1 rounded-xl border border-white/15 bg-[#101A34] p-2 shadow-xl shadow-black/30 max-sm:left-0 max-sm:right-auto">
          <a
            href={whatsAppShareUrl(title, canonicalUrl)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-100 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <MessageCircle size={18} aria-hidden="true" className="text-emerald-400" />
            Share on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => { void copy(); }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-medium text-slate-100 transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            {copyState === "copied" ? <Check size={18} aria-hidden="true" className="text-emerald-400" /> : <Copy size={18} aria-hidden="true" className="text-cyan-300" />}
            {copyState === "copied" ? "Link copied!" : "Copy link"}
          </button>
          <p role="status" className="sr-only">{copyState === "copied" ? "Article link copied." : copyState === "manual" ? "Select and copy the link manually." : ""}</p>
          {copyState === "manual" && (
            <div className="space-y-2 px-3 pb-2">
              <label htmlFor={menuId + "-url"} className="text-xs text-slate-300">Copy this link manually</label>
              <input
                ref={inputRef}
                id={menuId + "-url"}
                readOnly
                value={canonicalUrl}
                className="w-full rounded-md border border-white/15 bg-[#080D1D] px-2 py-2 text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-cyan-400"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
