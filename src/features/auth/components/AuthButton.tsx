"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronDown, LogOut, UserRound } from "lucide-react";

import { useAuth } from "../context/AuthProvider";
import type { AuthMode } from "../types";

interface AuthButtonProps {
  mode?: AuthMode;
  label?: string;
  className?: string;
  showSession?: boolean;
  onOpen?: () => void;
}

const defaultClassName = `
  inline-flex min-h-10
  items-center justify-center
  gap-2 rounded-xl
  bg-cyan-400 px-5 py-2.5
  text-sm font-bold text-[#061426]
  transition-colors
  hover:bg-cyan-300
`;

function AuthSkeleton({ showSession }: { showSession: boolean }) {
  if (!showSession) {
    return (
      <div
        role="status"
        aria-label="Checking authentication"
        className="h-10 w-24 motion-safe:animate-pulse rounded-xl bg-white/10"
      />
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* Mobile skeleton */}
      <div className="h-9 w-9 motion-safe:animate-pulse rounded-full bg-white/10 md:hidden" />

      {/* Desktop skeleton */}
      <div className="hidden h-10 w-[180px] motion-safe:animate-pulse items-center gap-3 md:flex">
        <div className="h-9 w-9 rounded-full bg-white/10" />
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-3 w-[100px] rounded-md bg-white/15" />
          <div className="h-2.5 w-[45px] rounded-md bg-white/10" />
        </div>
      </div>
    </div>
  );
}

export default function AuthButton({
  mode = "login",
  label,
  className = defaultClassName,
  showSession = false,
  onOpen,
}: AuthButtonProps) {
  const { user, isAuthenticated, isInitializing, openAuth } = useAuth();

  if (isInitializing) {
    return <AuthSkeleton showSession={showSession} />;
  }

  if (showSession && isAuthenticated) {
    return <AccountMenu name={typeof user?.name === "string" && user.name.trim() ? user.name.trim() : "My Account"} />;
  }

  return (
    <button
      type="button"
      onClick={() => {
        openAuth(mode);
        onOpen?.();
      }}
      className={className}
    >
      {label || (mode === "signup" ? "Sign Up" : "Login")}
    </button>
  );
}

function AccountMenu({ name }: { name: string }) {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  async function signOut() {
    if (busy) return;
    setBusy(true); setError("");
    try { await logout(); }
    catch { setError("Could not sign out. Please try again."); }
    finally { setBusy(false); }
  }
  return <div ref={root} className="relative shrink-0" onKeyDown={event => {
    if (event.key === "Escape" && open) { setOpen(false); trigger.current?.focus(); }
  }} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <button ref={trigger} type="button" aria-label="My account menu" aria-expanded={open}
      onClick={() => { setOpen(value => !value); setError(""); }}
      className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 py-1.5 text-left transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-cyan-400">
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-cyan-400/15 text-sm font-bold text-cyan-300">{Array.from(name)[0]?.toUpperCase()}</span>
      <span className="hidden min-w-0 md:block"><span className="block max-w-[145px] truncate text-sm font-semibold text-white">{name}</span><span className="block text-xs text-slate-400">My Account</span></span>
      <ChevronDown aria-hidden="true" className={`hidden size-4 text-slate-400 transition md:block ${open ? "rotate-180" : ""}`} />
    </button>
    {open && <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-60 max-w-[calc(100vw-2rem)] rounded-xl border border-white/15 bg-[#10192f] p-2 shadow-xl">
      <Link href="/my-account" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-200 hover:bg-white/5 hover:text-cyan-300"><UserRound aria-hidden="true" className="size-4" /> My Account</Link>
      <Link href="/my-courses" onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-slate-200 hover:bg-white/5 hover:text-cyan-300"><BookOpen aria-hidden="true" className="size-4" /> My Courses</Link>
      <div className="my-1 border-t border-white/10" />
      <button type="button" disabled={busy} onClick={signOut} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm text-red-300 hover:bg-red-400/10 disabled:opacity-50"><LogOut aria-hidden="true" className="size-4" /> {busy ? "Signing out…" : "Logout"}</button>
      {error && <p role="alert" className="px-3 py-2 text-xs text-red-300">{error}</p>}
    </div>}
  </div>;
}
