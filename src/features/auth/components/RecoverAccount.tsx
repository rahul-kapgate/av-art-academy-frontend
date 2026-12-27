import { formatDate } from "@/src/features/enrollment/utils/checkout";
import { primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

// Shown only after a successful email or Google sign-in to a scheduled account.
export default function RecoverAccount({ deletionScheduledAt, busy, onRecover, onCancel }: {
  deletionScheduledAt: string; busy: boolean; onRecover: () => void; onCancel: () => void;
}) {
  return <div className="mt-5 space-y-5">
    <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm leading-6 text-amber-100">
      Your account will be permanently deleted after <strong className="font-semibold text-white">{formatDate(deletionScheduledAt)}</strong>.
    </div>
    <p className="text-sm leading-6 text-slate-300">Recovering your account cancels the deletion. Your profile, courses and test history will be available again.</p>
    <div className="grid gap-3">
      <button type="button" className={`${primaryButton} w-full`} disabled={busy} onClick={onRecover}>{busy ? "Recovering…" : "Recover my account"}</button>
      <button type="button" className={`${secondaryButton} w-full`} disabled={busy} onClick={onCancel}>Continue with deletion</button>
    </div>
  </div>;
}
