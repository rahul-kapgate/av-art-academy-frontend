"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, Headphones, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { profileApi } from "../api/profileApi";
import ProfileDetails from "./ProfileDetails";
import type { StudentProfile } from "../types";

export default function AccountProfile() {
  const { user, isInitializing, openAuth, endSession } = useAuth();
  const [changedEmail, setChangedEmail] = useState("");
  return <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <header className="mb-7 border-b border-white/10 pb-6">
      <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My <span className="text-cyan-300">Account</span></h1>
      <p className="mt-2 text-sm text-slate-300 sm:text-base">Manage your personal information.</p>
    </header>
    {isInitializing ? <div className={panelClass}><LoadingState>Checking your account…</LoadingState></div> :
      !user?.id ? <section className={`${panelClass} space-y-4`}>
        {changedEmail && <Message type="success">Your email was changed to <span className="break-all font-semibold">{changedEmail}</span>. You were signed out on all devices. Sign in using your new email.</Message>}
        <h2 className="text-lg font-semibold">Sign in to view your account</h2>
        <button type="button" className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
      </section> : <ProfileContent key={user.id} userId={user.id} onEmailChanged={email => {
        setChangedEmail(email);
        if (user.id) endSession(user.id);
      }} />}
  </section>;
}

function ProfileContent({ userId, onEmailChanged }: { userId: string; onEmailChanged: (email: string) => void }) {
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
      </section> : current.profile ? <ProfileDetails key={userId} initial={current.profile} onEmailChanged={onEmailChanged} /> : null}
  </div>;
}
