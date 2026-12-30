import { ContentSkeleton, type SkeletonKind } from "@/src/components/ui/loading-skeletons";
import type { ReactNode } from "react";
import Link from "next/link";
import { formatStatus } from "../utils/checkout";

export const primaryButton = "inline-flex min-h-12 items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-bold text-[#061426] transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400";
export const secondaryButton = "inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400";
export const panelClass = "rounded-2xl border border-white/10 bg-[#10192f] p-5 sm:p-6";

export function LoadingState({ children = "Checking enrollment…", kind }: { children?: ReactNode; kind?: SkeletonKind }) {
  if (kind) return <ContentSkeleton kind={kind} label={typeof children === "string" ? children : "Loading…"} />;
  return <p role="status" className="animate-pulse text-sm text-slate-300 motion-reduce:animate-none">{children}</p>;
}
export function Message({ children, type = "info" }: { children: ReactNode; type?: "info" | "error" | "success" }) {
  const color = type === "error" ? "border-red-400/20 bg-red-400/10 text-red-200" :
    type === "success" ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-200" :
    "border-cyan-400/20 bg-cyan-400/5 text-slate-200";
  return <div role={type === "error" ? "alert" : "status"} className={`rounded-xl border p-3 text-sm leading-6 ${color}`}>{children}</div>;
}
export function StatusBadge({ value }: { value: string }) {
  const color = ["active", "paid", "confirmed"].includes(value) ? "bg-emerald-400/10 text-emerald-300" :
    ["expired", "revoked", "overdue", "refunded", "cancelled"].includes(value) ? "bg-red-400/10 text-red-300" :
    "bg-amber-400/10 text-amber-200";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${color}`}>{formatStatus(value)}</span>;
}
export function AccountLinks() {
  return <div className="flex flex-wrap gap-3">
    <Link href="/my-courses" className={primaryButton}>My Courses</Link>
    <Link href="/contact" className={secondaryButton}>Contact support</Link>
  </div>;
}
