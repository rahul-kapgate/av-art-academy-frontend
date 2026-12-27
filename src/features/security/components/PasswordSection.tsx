"use client";

import { KeyRound } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formClass, inputClass } from "@/src/features/profile/components/formStyles";
import type { SecurityOverview } from "../types";

interface Values { currentPassword: string; newPassword: string; confirmPassword: string }
interface Props {
  overview: SecurityOverview;
  busy: string;
  message: ReactNode;
  onInvalid: (text: string) => void;
  onReset: () => void;
  onSubmit: (values: Values) => Promise<void>;
}
const empty: Values = { currentPassword: "", newPassword: "", confirmPassword: "" };
const fields = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Confirm new password", autoComplete: "new-password" },
] as const;
const formatDate = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata",
}).format(new Date(value));

export default function PasswordSection({ overview, busy, message, onInvalid, onReset, onSubmit }: Props) {
  const [editing, setEditing] = useState(false);
  const [show, setShow] = useState(false);
  const [values, setValues] = useState(empty);
  function toggle(open: boolean) {
    setValues(empty); setShow(false); setEditing(open); onReset();
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (values.newPassword.length < 8) return onInvalid("Password must contain at least 8 characters.");
    if (values.newPassword !== values.confirmPassword) return onInvalid("Passwords do not match.");
    if (values.newPassword === values.currentPassword) return onInvalid("Choose a password different from your current password.");
    void onSubmit(values);
  }
  return <section className={`${panelClass} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h2 className="text-xl font-semibold">Password</h2>
        <p className="text-sm text-slate-400">{!overview.canChangePassword ? "You sign in with Google, so this account has no password." :
          overview.passwordChangedAt ? `Last changed on ${formatDate(overview.passwordChangedAt)}` : "Use a strong password that you do not use anywhere else."}</p>
      </div>
      {overview.canChangePassword && !editing && <button type="button" className={`${secondaryButton} gap-2`} disabled={Boolean(busy)} onClick={() => toggle(true)}>
        <KeyRound aria-hidden="true" className="size-4" /> Change password
      </button>}
    </div>
    {message}
    {editing && <form onSubmit={submit} className={formClass}>
      {fields.map(field => <div key={field.name} className="space-y-2">
        <label htmlFor={field.name} className="block text-sm font-medium text-slate-300">{field.label}</label>
        <input id={field.name} name={field.name} type={show ? "text" : "password"} autoComplete={field.autoComplete}
          autoFocus={field.name === "currentPassword"} required maxLength={128} disabled={Boolean(busy)} className={inputClass}
          value={values[field.name]} onChange={event => setValues(previous => ({ ...previous, [field.name]: event.target.value }))} />
      </div>)}
      <label className="flex w-fit items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={show} onChange={event => setShow(event.target.checked)} className="size-4 accent-cyan-400" /> Show passwords
      </label>
      <p className="text-xs text-slate-400">Use at least 8 characters. You will be signed out on all devices and must sign in again.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={secondaryButton} disabled={Boolean(busy)} onClick={() => toggle(false)}>Cancel</button>
        <button type="submit" className={primaryButton} disabled={Boolean(busy) || Object.values(values).some(value => !value)}>{busy === "password" ? "Changing…" : "Save new password"}</button>
      </div>
    </form>}
  </section>;
}
