"use client";

import { TriangleAlert } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formClass, inputClass } from "@/src/features/profile/components/formStyles";

interface Props {
  recoveryDays: number;
  busy: string;
  message: ReactNode;
  onReset: () => void;
  // Resolves to the request ID, or undefined when sending failed.
  onSendCode: () => Promise<string | undefined>;
  onConfirm: (requestId: string, otp: string) => void;
}
const dangerButton = "inline-flex min-h-12 items-center justify-center rounded-xl bg-red-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-400";

export default function DeleteAccountSection({ recoveryDays, busy, message, onReset, onSendCode, onConfirm }: Props) {
  const [open, setOpen] = useState(false);
  const [understood, setUnderstood] = useState(false);
  const [requestId, setRequestId] = useState("");
  const [otp, setOtp] = useState("");
  const disabled = Boolean(busy);
  const period = `${recoveryDays} ${recoveryDays === 1 ? "day" : "days"}`;

  function toggle(next: boolean) {
    setOpen(next); setUnderstood(false); setRequestId(""); setOtp(""); onReset();
  }
  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = await onSendCode();
    if (id) { setOtp(""); setRequestId(id); }
  }
  function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (/^\d{6}$/.test(otp)) onConfirm(requestId, otp);
  }
  return <section className={`${panelClass} space-y-4`}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h2 className="text-xl font-semibold">Delete account</h2>
        <p className="text-sm text-slate-400">You can recover your account for {period} after confirming.</p>
      </div>
      {!open && <button type="button" className={`${secondaryButton} text-red-300`} disabled={disabled} onClick={() => toggle(true)}>Delete account</button>}
    </div>
    {message}
    {open && !requestId && <form onSubmit={sendCode} className={formClass}>
      <h3 className="flex items-center gap-2 font-semibold"><TriangleAlert aria-hidden="true" className="size-5 shrink-0 text-amber-300" /> Before you delete your account</h3>
      <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300">
        <li>You will be signed out on all devices and lose access to your courses.</li>
        <li>To recover your account, sign in within {period} and choose to recover it.</li>
        <li>After {period}, your account, profile, video progress and access to test results are permanently removed.</li>
        <li>Payment and test records may be kept without your name or contact details.</li>
        <li>Deleting your account does not request a refund.</li>
      </ul>
      <label className="flex items-start gap-3 text-sm leading-6">
        <input type="checkbox" checked={understood} disabled={disabled} onChange={event => setUnderstood(event.target.checked)} className="mt-1 size-4 shrink-0 accent-cyan-400" />
        I understand that my account will be permanently deleted after {period}.
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={secondaryButton} disabled={disabled} onClick={() => toggle(false)}>Keep my account</button>
        <button type="submit" className={dangerButton} disabled={disabled || !understood}>{busy === "deletion-code" ? "Sending…" : "Send verification code"}</button>
      </div>
    </form>}
    {open && requestId && <form onSubmit={confirm} className={formClass}>
      <p role="status" className="text-sm leading-6 text-slate-300">Enter the 6-digit code sent to your account email. Your account is not deleted until you confirm.</p>
      <label htmlFor="deletion-otp" className="block text-sm font-medium text-slate-300">Verification code</label>
      <input id="deletion-otp" name="otp" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} disabled={disabled}
        value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, ""))} className={`${inputClass} tracking-[0.4em]`} />
      <p className="text-xs text-slate-400">No code? Check spam, or go back after a minute to request a new one.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={secondaryButton} disabled={disabled} onClick={() => { setRequestId(""); onReset(); }}>Back</button>
        <button type="button" className={secondaryButton} disabled={disabled} onClick={() => toggle(false)}>Keep my account</button>
        <button type="submit" className={dangerButton} disabled={disabled || otp.length !== 6}>{busy === "deletion" ? "Deleting…" : "Delete my account"}</button>
      </div>
    </form>}
  </section>;
}
