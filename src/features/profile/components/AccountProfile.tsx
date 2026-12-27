"use client";

import { useEffect, useState } from "react";
import AccountShell from "@/src/features/account/components/AccountShell";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { profileApi } from "../api/profileApi";
import ProfileDetails from "./ProfileDetails";
import type { StudentProfile } from "../types";

export default function AccountProfile() {
  return <AccountShell active="/my-account/profile" description="Manage your personal information.">
    {(userId, onSignedOut) => <ProfileContent key={userId} userId={userId} onEmailChanged={email =>
      onSignedOut(<>Your email was changed to <span className="break-all font-semibold">{email}</span>. You were signed out on all devices. Sign in using your new email.</>)} />}
  </AccountShell>;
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
  if (!current) return <div className={`${panelClass} space-y-3`}><LoadingState>Loading profile…</LoadingState><div aria-hidden="true" className="h-28 animate-pulse rounded-xl bg-white/5 motion-reduce:animate-none" /></div>;
  if (!current.profile) return <section className={`${panelClass} space-y-4`}>
    <Message type="error">{current.error}</Message>
    <button type="button" className={secondaryButton} onClick={() => setRevision(r => r + 1)}>Try again</button>
  </section>;
  return <ProfileDetails key={userId} initial={current.profile} onEmailChanged={onEmailChanged} />;
}
