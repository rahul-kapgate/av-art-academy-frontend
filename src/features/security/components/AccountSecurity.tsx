"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import AccountShell from "@/src/features/account/components/AccountShell";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate } from "@/src/features/enrollment/utils/checkout";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { securityApi } from "../api/securityApi";
import type { SecurityOverview } from "../types";
import DeleteAccountSection from "./DeleteAccountSection";
import DeviceList from "./DeviceList";
import PasswordSection from "./PasswordSection";

type Area = "password" | "devices" | "deletion";

export default function AccountSecurity() {
  return <AccountShell active="/my-account/security" description="Manage your password and signed-in devices.">
    {(userId, onSignedOut) => <SecurityContent key={userId} onSignedOut={onSignedOut} />}
  </AccountShell>;
}

function SecurityContent({ onSignedOut }: { onSignedOut: (notice: ReactNode) => void }) {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; overview?: SecurityOverview; error?: string } | null>(null);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState<{ area: Area; type: "error" | "success"; text: string } | null>(null);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    const controller = new AbortController();
    securityApi.get(controller.signal).then(
      overview => { if (!controller.signal.aborted) setLoaded({ revision, overview }); },
      error => { if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [revision]);

  // One change at a time. `id` identifies the button that is working.
  async function run(area: Area, id: string, action: (signal: AbortSignal) => Promise<void>) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(id); setFeedback(null);
    try {
      await action(controller.signal);
    } catch (error) {
      if (!controller.signal.aborted) setFeedback({ area, type: "error", text: getApiErrorMessage(error) });
    } finally {
      if (request.current === controller) request.current = null;
      // Also after an abort: Next.js can keep this page hidden and show it again.
      setBusy("");
    }
  }
  function updateDevices(id: string, text: string, action: (signal: AbortSignal) => Promise<SecurityOverview>) {
    void run("devices", id, async signal => {
      const overview = await action(signal);
      if (signal.aborted) return;
      setLoaded({ revision, overview });
      setFeedback({ area: "devices", type: "success", text });
    });
  }
  const message = (area: Area) => feedback?.area === area ? <Message type={feedback.type}>{feedback.text}</Message> : null;
  const current = loaded?.revision === revision ? loaded : null;
  if (!current) return <div className={panelClass}><LoadingState>Loading security settings…</LoadingState></div>;
  if (!current.overview) return <section className={`${panelClass} space-y-4`}>
    <Message type="error">{current.error}</Message>
    <button type="button" className={secondaryButton} onClick={() => setRevision(value => value + 1)}>Try again</button>
  </section>;
  return <div className="min-w-0 space-y-5">
    <PasswordSection overview={current.overview} busy={busy} message={message("password")}
      onInvalid={text => setFeedback({ area: "password", type: "error", text })} onReset={() => setFeedback(null)}
      onSubmit={values => run("password", "password", async signal => {
        await securityApi.changePassword(values, signal);
        if (!signal.aborted) onSignedOut("Your password was changed and you were signed out on all devices. Sign in using your new password.");
      })} />
    <DeviceList sessions={current.overview.sessions} busy={busy} message={message("devices")}
      onLogout={device => updateDevices(device.id, `${device.label} has been signed out.`, signal => securityApi.logoutDevice(device.id, signal))}
      onLogoutOthers={() => updateDevices("others", "All other devices have been signed out.", signal => securityApi.logoutOthers(signal))}
      onLogoutAll={() => void run("devices", "all", async signal => {
        await securityApi.logoutAll(signal);
        if (!signal.aborted) onSignedOut("You were signed out on all devices.");
      })} />
    <DeleteAccountSection recoveryDays={current.overview.deletionRecoveryDays} busy={busy} message={message("deletion")} onReset={() => setFeedback(null)}
      onSendCode={async () => {
        let requestId: string | undefined;
        await run("deletion", "deletion-code", async signal => { requestId = (await securityApi.requestDeletion(signal)).requestId; });
        return requestId;
      }}
      onConfirm={(requestId, otp) => void run("deletion", "deletion", async signal => {
        const result = await securityApi.verifyDeletion(requestId, otp, signal);
        if (!signal.aborted) onSignedOut(`Your account is scheduled for deletion after ${formatDate(result.deletionScheduledAt)}. To keep it, sign in before then and choose to recover it.`);
      })} />
  </div>;
}
