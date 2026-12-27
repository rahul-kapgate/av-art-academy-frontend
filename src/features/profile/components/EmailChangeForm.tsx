"use client";

import { useState, type FormEvent } from "react";
import { primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { profileApi } from "../api/profileApi";
import type { EmailChangeRequest } from "../types";
import { formClass, inputClass } from "./formStyles";

interface Props {
  busy: boolean;
  run: (action: (signal: AbortSignal) => Promise<void>) => Promise<void>;
  onInvalid: (message: string) => void;
  onCancel: () => void;
  onChanged: (email: string) => void;
}

export default function EmailChangeForm({ busy, run, onInvalid, onCancel, onChanged }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [request, setRequest] = useState<EmailChangeRequest | null>(null);

  function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async signal => {
      const result = await profileApi.requestEmailChange(email.trim(), password, signal);
      if (signal.aborted) return;
      // Do not keep the password after it has been confirmed.
      setPassword(""); setOtp(""); setRequest(result);
    });
  }
  function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request) return;
    if (!/^\d{6}$/.test(otp)) return onInvalid("Enter the 6-digit verification code.");
    void run(async signal => {
      const result = await profileApi.verifyEmailChange(request.requestId, otp, signal);
      if (!signal.aborted) onChanged(result.email);
    });
  }
  if (request) return <form onSubmit={verify} className={formClass}>
    <p role="status" className="text-sm leading-6 text-slate-300">Enter the 6-digit code sent to <span className="font-semibold text-white [overflow-wrap:anywhere]">{request.newEmail}</span>. Your current email stays active until you verify it.</p>
    <label htmlFor="email-otp" className="block text-sm font-medium text-slate-300">Verification code</label>
    <input id="email-otp" name="otp" inputMode="numeric" autoComplete="one-time-code" autoFocus required maxLength={6} disabled={busy}
      value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, ""))} className={`${inputClass} tracking-[0.4em]`} />
    <p className="text-xs text-slate-400">No code? Check spam, or go back after a minute to request a new one.</p>
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={secondaryButton} disabled={busy} onClick={() => setRequest(null)}>Back</button>
      <button type="submit" className={primaryButton} disabled={busy || otp.length !== 6}>{busy ? "Verifying…" : "Verify and change"}</button>
    </div>
  </form>;
  return <form onSubmit={sendCode} className={formClass}>
    <div className="space-y-2">
      <label htmlFor="new-email" className="block text-sm font-medium text-slate-300">New email address</label>
      <input id="new-email" name="email" type="email" autoComplete="email" autoFocus required maxLength={255} disabled={busy}
        value={email} onChange={event => setEmail(event.target.value)} className={inputClass} />
    </div>
    <div className="space-y-2">
      <label htmlFor="email-password" className="block text-sm font-medium text-slate-300">Current password</label>
      <input id="email-password" name="password" type="password" autoComplete="current-password" required maxLength={128} disabled={busy}
        value={password} onChange={event => setPassword(event.target.value)} className={inputClass} />
    </div>
    <p className="text-xs text-slate-400">After verification, you will be signed out on all devices and must sign in using the new email.</p>
    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className={secondaryButton} onClick={onCancel} disabled={busy}>Cancel</button>
      <button type="submit" className={primaryButton} disabled={busy || !email.trim() || !password}>{busy ? "Sending…" : "Send code"}</button>
    </div>
  </form>;
}
