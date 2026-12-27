"use client";

import { CalendarDays, Mail, Pencil, Phone } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { profileApi } from "../api/profileApi";
import type { StudentProfile } from "../types";
import EmailChangeForm from "./EmailChangeForm";
import ProfilePicture from "./ProfilePicture";
import { formClass, inputClass } from "./formStyles";

type Section = "picture" | "name" | "mobile" | "email";
const editButton = `${secondaryButton} shrink-0 gap-2`;
const formatJoined = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
}).format(new Date(value));
const providerLabel = { email: "Email and password", google: "Google", both: "Email and Google" } as const;

export default function ProfileDetails({ initial, onEmailChanged }: { initial: StudentProfile; onEmailChanged: (email: string) => void }) {
  const { updateProfileName } = useAuth();
  const [profile, setProfile] = useState(initial);
  const [editing, setEditing] = useState<Section | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ section: Section; type: "error" | "success"; text: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  // One change at a time, so an older response can never replace newer details.
  async function run(section: Section, action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setFeedback(null);
    try {
      await action(controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) setFeedback({ section, type: "error", text: getApiErrorMessage(error) });
    } finally {
      if (request.current === controller) request.current = null;
      // Also after an abort: Next.js can keep this page hidden and show it again.
      setBusy(false);
    }
  }
  function save(section: Section, text: string, action: (signal: AbortSignal) => Promise<StudentProfile>) {
    return run(section, async signal => {
      const updated = await action(signal);
      if (signal.aborted) return;
      setProfile(updated); setEditing(null);
      updateProfileName(updated.id, updated.name);
      setFeedback({ section, type: "success", text });
    });
  }
  function beginEdit(section: Section, value = "") {
    setDraft(value); setFeedback(null); setEditing(section);
  }
  function cancelEdit() {
    setFeedback(null); setEditing(null);
  }
  function fail(section: Section, text: string) {
    setFeedback({ section, type: "error", text });
  }
  function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.trim();
    if (next.length < 2 || next.length > 100 || /[\p{Cc}\p{Cs}]/u.test(next)) {
      return fail("name", "Enter a valid name between 2 and 100 characters.");
    }
    void save("name", "Your name has been updated.", signal => profileApi.updateName(next, signal));
  }
  function saveMobile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = draft.replace(/[\s-]/g, "");
    if (next && !/^\+[1-9]\d{7,14}$/.test(next)) {
      return fail("mobile", "Enter a valid mobile number with country code, for example +919876543210.");
    }
    void save("mobile", next ? "Your mobile number has been updated." : "Your mobile number has been removed.",
      signal => profileApi.updateMobile(next || null, signal));
  }
  const message = (section: Section): ReactNode => feedback?.section === section
    ? <Message type={feedback.type}>{feedback.text}</Message> : null;
  const actions = (unchanged: boolean) => <div className="flex flex-wrap justify-end gap-2">
    <button type="button" className={secondaryButton} onClick={cancelEdit} disabled={busy}>Cancel</button>
    <button type="submit" className={primaryButton} disabled={busy || unchanged}>{busy ? "Saving…" : "Save changes"}</button>
  </div>;

  return <div className="min-w-0 space-y-5">
    <section className={`${panelClass} space-y-4`}>
      <div className="flex flex-wrap items-center gap-4">
        <ProfilePicture profile={profile} busy={busy} onInvalid={text => fail("picture", text)}
          onUpload={file => save("picture", "Your profile picture has been updated.", signal => profileApi.uploadPicture(file, signal))}
          onRemove={() => save("picture", "Your profile picture has been removed.", signal => profileApi.removePicture(signal))}>
          <h2 className="break-words text-xl font-bold sm:text-2xl">{profile.name}</h2>
          <p className="break-all text-sm text-slate-300">{profile.email}</p>
          <p className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-400"><CalendarDays aria-hidden="true" className="size-4 text-cyan-300" /> Member since {formatJoined(profile.createdAt)}</p>
        </ProfilePicture>
      </div>
      {message("picture")}
    </section>
    <section className={`${panelClass} space-y-5`}>
      <h2 className="text-xl font-semibold">Personal information</h2>
      <div className="space-y-3">
        {message("name")}
        {editing === "name" ? <form onSubmit={saveName} className={formClass}>
          <label htmlFor="profile-name" className="block text-sm font-medium text-slate-300">Full name</label>
          <input id="profile-name" name="name" autoComplete="name" autoFocus value={draft} onChange={event => setDraft(event.target.value)}
            required minLength={2} maxLength={100} disabled={busy} className={inputClass} />
          {actions(draft.trim().length < 2 || draft.trim() === profile.name)}
        </form> : <Row label="Full name" value={profile.name}>
          <button type="button" aria-label="Edit name" className={editButton} disabled={busy} onClick={() => beginEdit("name", profile.name)}><Pencil aria-hidden="true" className="size-4" /> Edit</button>
        </Row>}
      </div>
      <div className="space-y-3 border-t border-white/10 pt-5">
        {message("mobile")}
        {editing === "mobile" ? <form onSubmit={saveMobile} className={formClass}>
          <label htmlFor="profile-mobile" className="block text-sm font-medium text-slate-300">Mobile number</label>
          <input id="profile-mobile" name="mobile" type="tel" autoComplete="tel" autoFocus value={draft} onChange={event => setDraft(event.target.value)}
            maxLength={24} disabled={busy} placeholder="+919876543210" aria-describedby="profile-mobile-help" className={inputClass} />
          <p id="profile-mobile-help" className="text-xs text-slate-400">Include the country code. The academy uses this number to contact you. Leave it empty to remove it.</p>
          {actions(draft.replace(/[\s-]/g, "") === (profile.mobile ?? ""))}
        </form> : <Row icon={<Phone aria-hidden="true" className="size-4 text-cyan-300" />} label="Mobile number" value={profile.mobile || "Not provided"}>
          <button type="button" aria-label={profile.mobile ? "Edit mobile number" : "Add mobile number"} className={editButton} disabled={busy} onClick={() => beginEdit("mobile", profile.mobile ?? "+91")}><Pencil aria-hidden="true" className="size-4" /> {profile.mobile ? "Edit" : "Add"}</button>
        </Row>}
      </div>
      <div className="space-y-3 border-t border-white/10 pt-5">
        {message("email")}
        {editing === "email" ? <EmailChangeForm busy={busy} run={action => run("email", action)}
          onInvalid={text => fail("email", text)} onCancel={cancelEdit} onChanged={onEmailChanged} /> :
          <Row icon={<Mail aria-hidden="true" className="size-4 text-cyan-300" />} label="Email address" value={profile.email}>
            {profile.canChangeEmail && <button type="button" aria-label="Change email address" className={editButton} disabled={busy} onClick={() => beginEdit("email")}><Pencil aria-hidden="true" className="size-4" /> Change</button>}
          </Row>}
        {!profile.canChangeEmail && <p className="text-xs text-slate-400">You sign in with Google, so this email cannot be changed here.</p>}
      </div>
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

function Row({ icon, label, value, children }: { icon?: ReactNode; label: string; value: string; children?: ReactNode }) {
  return <div className="flex items-center justify-between gap-4">
    <dl className="min-w-0">
      <dt className="flex items-center gap-2 text-sm text-slate-400">{icon}{label}</dt>
      <dd className="mt-1 font-medium [overflow-wrap:anywhere]">{value}</dd>
    </dl>
    {children}
  </div>;
}
