"use client";

import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, Headphones, Mail, Pencil, Phone, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { profileApi } from "../api/profileApi";
import type { StudentProfile } from "../types";

const formatJoined = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
}).format(new Date(value));
const providerLabel = { email: "Email and password", google: "Google", both: "Email and Google" } as const;

export default function AccountProfile() {
  const { user, isInitializing, openAuth } = useAuth();
  return <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <header className="mb-7 border-b border-white/10 pb-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My <span className="text-cyan-300">Account</span></h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">Manage your personal information.</p>
    </header>
    {isInitializing ? <div className={panelClass}><LoadingState>Checking your account…</LoadingState></div> :
      !user?.id ? <section className={`${panelClass} space-y-4`}>
        <h2 className="text-lg font-semibold">Sign in to view your account</h2>
        <button type="button" className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
      </section> : <ProfileContent key={user.id} userId={user.id} />}
  </section>;
}

function ProfileContent({ userId }: { userId: string }) {
  const { updateProfileName } = useAuth();
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; profile?: StudentProfile; error?: string } | null>(null);
  const current = loaded?.revision === revision ? loaded : null;
  useEffect(() => {
    const controller = new AbortController();
    profileApi.get(controller.signal).then(profile => {
      if (controller.signal.aborted) return;
      if (profile.id !== userId) {
        setLoaded({ revision, error: "Your account changed. Please refresh and try again." });
        return;
      }
      setLoaded({ revision, profile });
      updateProfileName(userId, profile.name);
    }).catch(error => {
      if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error) });
    });
    return () => controller.abort();
  }, [userId, revision, updateProfileName]);
  return <div className="grid min-w-0 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
    <nav aria-label="Account navigation" className="min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-2.5">
      <div className="grid gap-1 sm:grid-cols-3 lg:grid-cols-1">
        <Link href="/my-account/profile" aria-current="page" className="flex items-center gap-3 rounded-xl bg-cyan-400/10 px-3 py-3 text-sm font-semibold text-cyan-300">
          <UserRound aria-hidden="true" className="size-5 shrink-0" /> Personal information
        </Link>
        <Link href="/my-courses" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          <BookOpen aria-hidden="true" className="size-5 shrink-0" /> My Courses <ChevronRight aria-hidden="true" className="ml-auto size-4" />
        </Link>
        <Link href="/contact" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 hover:bg-white/5 hover:text-white">
          <Headphones aria-hidden="true" className="size-5 shrink-0" /> Help & Support <ChevronRight aria-hidden="true" className="ml-auto size-4" />
        </Link>
      </div>
    </nav>
    {!current ? <div className={`${panelClass} space-y-3`}><LoadingState>Loading profile…</LoadingState><div aria-hidden="true" className="h-28 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" /></div> :
      current.error ? <section className={`${panelClass} space-y-4`}>
        <Message type="error">{current.error}</Message>
        <button type="button" className={secondaryButton} onClick={() => setRevision(r => r + 1)}>Try again</button>
      </section> : current.profile ? <ProfileDetails key={userId} initial={current.profile} /> : null}
  </div>;
}

function ProfileDetails({ initial }: { initial: StudentProfile }) {
  const { updateProfileName } = useAuth();
  const [profile, setProfile] = useState(initial);
  const [name, setName] = useState(initial.name);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function beginEdit() {
    setName(profile.name); setError(""); setNotice(""); setEditing(true);
  }
  function cancelEdit() {
    setName(profile.name); setError(""); setEditing(false);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const next = name.trim();
    if (next.length < 2 || next.length > 100 || /[\p{Cc}\p{Cs}]/u.test(next)) {
      setError("Enter a valid name between 2 and 100 characters."); return;
    }
    if (next === profile.name) { cancelEdit(); return; }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await profileApi.updateName(next, controller.signal);
      if (controller.signal.aborted) return;
      if (updated.id !== profile.id) throw new Error("Your account changed. Please sign in again.");
      setProfile(updated); setName(updated.name); setEditing(false);
      updateProfileName(updated.id, updated.name);
      setNotice("Your profile has been updated.");
    } catch (error) {
      if (!controller.signal.aborted) setError(getApiErrorMessage(error));
    } finally {
      if (request.current === controller) request.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return <div className="min-w-0 space-y-5">
    <section className={`${panelClass} flex flex-wrap items-center gap-4`}>
      <div aria-hidden="true" className="flex size-16 shrink-0 items-center justify-center rounded-full border border-cyan-400/20 bg-cyan-400/15 text-2xl font-bold text-cyan-300 sm:size-20">
        {Array.from(profile.name.trim())[0]?.toUpperCase() || "S"}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h2 className="break-words text-xl font-bold sm:text-2xl">{profile.name}</h2>
        <p className="break-all text-sm text-slate-300">{profile.email}</p>
        <p className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-400"><CalendarDays aria-hidden="true" className="size-4 text-cyan-300" /> Member since {formatJoined(profile.createdAt)}</p>
      </div>
    </section>
    <section className={`${panelClass} space-y-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Personal information</h2>
        {!editing && <button type="button" className={`${secondaryButton} gap-2`} onClick={beginEdit}><Pencil aria-hidden="true" className="size-4" /> Edit name</button>}
      </div>
      {notice && <Message type="success">{notice}</Message>}
      {error && <Message type="error">{error}</Message>}
      {editing ? <form onSubmit={save} className="space-y-4 rounded-xl border border-cyan-400/20 bg-[#080D1D] p-4">
        <label htmlFor="profile-name" className="block text-sm font-medium text-slate-300">Full name</label>
        <input id="profile-name" name="name" autoComplete="name" value={name} onChange={event => setName(event.target.value)}
          required minLength={2} maxLength={100} disabled={busy}
          className="w-full rounded-xl border border-white/15 bg-[#10192f] px-4 py-3 text-white outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 disabled:opacity-50" />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={secondaryButton} onClick={cancelEdit} disabled={busy}>Cancel</button>
          <button type="submit" className={primaryButton} disabled={busy || name.trim().length < 2 || name.trim() === profile.name}>{busy ? "Saving…" : "Save changes"}</button>
        </div>
      </form> : <dl><dt className="text-sm font-medium text-slate-400">Full name</dt><dd className="mt-1 break-words font-medium">{profile.name}</dd></dl>}
      <dl className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#080D1D] p-4">
          <dt className="flex items-center gap-2 text-sm text-slate-400"><Mail aria-hidden="true" className="size-4 text-cyan-300" /> Email address</dt>
          <dd className="mt-2 break-all text-sm font-medium">{profile.email}</dd>
        </div>
        <div className="min-w-0 rounded-xl border border-white/10 bg-[#080D1D] p-4">
          <dt className="flex items-center gap-2 text-sm text-slate-400"><Phone aria-hidden="true" className="size-4 text-cyan-300" /> Mobile number</dt>
          <dd className="mt-2 break-all text-sm font-medium">{profile.mobile || "Not provided"}</dd>
        </div>
      </dl>
    </section>
    <section className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">Account details</h2>
      <dl className="grid min-w-0 gap-4 sm:grid-cols-2">
        <div><dt className="text-sm text-slate-400">Sign-in method</dt><dd className="mt-1 text-sm">{providerLabel[profile.authProvider]}</dd></div>
        <div><dt className="text-sm text-slate-400">Joined on</dt><dd className="mt-1 text-sm">{formatJoined(profile.createdAt)}</dd></div>
        <div className="sm:col-span-2"><dt className="text-sm text-slate-400">Account ID</dt><dd className="mt-1 break-all font-mono text-xs text-slate-300">{profile.id}</dd></div>
      </dl>
    </section>
  </div>;
}
