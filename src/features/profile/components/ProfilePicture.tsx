"use client";

import { Camera, Trash2 } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import type { StudentProfile } from "../types";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024;

interface Props {
  profile: StudentProfile;
  busy: boolean;
  onInvalid: (message: string) => void;
  onUpload: (file: File) => Promise<void>;
  onRemove: () => Promise<void>;
  children: ReactNode;
}

export default function ProfilePicture({ profile, busy, onInvalid, onUpload, onRemove, children }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [failedUrl, setFailedUrl] = useState("");
  const [pending, setPending] = useState<"upload" | "remove" | null>(null);
  const url = profile.profilePicture && profile.profilePicture !== failedUrl ? profile.profilePicture : null;

  async function choose(file?: File) {
    // Allow choosing the same file again after an error.
    if (input.current) input.current.value = "";
    if (!file || busy) return;
    if (!TYPES.includes(file.type)) return onInvalid("Choose a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return onInvalid("Profile picture must be 5 MB or smaller.");
    setPending("upload");
    try { await onUpload(file); } finally { setPending(null); }
  }
  async function remove() {
    setPending("remove");
    try { await onRemove(); } finally { setPending(null); }
  }
  return <>
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-cyan-400/20 bg-cyan-400/15 text-2xl font-bold text-cyan-300 sm:size-24">
      {url
        // Signed, short-lived URL must not pass through Next's public image optimizer.
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={url} alt="Your profile picture" referrerPolicy="no-referrer" className="size-full object-cover" onError={() => setFailedUrl(url)} />
        : <span aria-hidden="true">{Array.from(profile.name.trim())[0]?.toUpperCase() || "S"}</span>}
    </div>
    <div className="min-w-0 flex-1 basis-48 space-y-1">{children}</div>
    <div className="flex w-full flex-wrap items-center gap-2">
      <input ref={input} type="file" accept={TYPES.join(",")} hidden aria-label="Choose profile picture"
        onChange={event => void choose(event.target.files?.[0])} />
      <button type="button" className={`${secondaryButton} gap-2`} disabled={busy} onClick={() => input.current?.click()}>
        <Camera aria-hidden="true" className="size-4" /> {pending === "upload" ? "Uploading…" : profile.profilePicture ? "Change photo" : "Upload photo"}
      </button>
      {profile.profilePicture && <button type="button" className={`${secondaryButton} gap-2`} disabled={busy} onClick={() => void remove()}>
        <Trash2 aria-hidden="true" className="size-4" /> {pending === "remove" ? "Removing…" : "Remove"}
      </button>}
      <p className="text-xs text-slate-400">JPG, PNG or WebP, up to 5 MB</p>
    </div>
  </>;
}
