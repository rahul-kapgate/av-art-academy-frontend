import Link from "next/link";
import { primaryButton, secondaryButton, StatusBadge } from "@/src/features/enrollment/components/EnrollmentUI";
import { checkoutHref, formatDate, formatPaise } from "@/src/features/enrollment/utils/checkout";
import type { PaymentOrder } from "../types";

export default function OrderCard({ order }: { order: PaymentOrder }) {
  const { course, installments } = order;
  const unfinished = order.status === "pending";
  const total = Number(order.finalAmountPaise);
  const free = total === 0;
  const percent = free ? 100 : Math.min(100, Math.floor(Number(order.paidPaise) / total * 100));
  const hasDue = order.duePaise !== "0";
  const showProgress = order.collectionMode === "installments" || hasDue;
  const canResume = unfinished && order.accessStatus === "pending" && course.status === "published";
  return <article className="space-y-4 rounded-xl border border-white/10 bg-[#080D1D] p-4 sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-1">
        <h3 className="font-semibold [overflow-wrap:anywhere]">{course.title}</h3>
        <p className="text-xs text-slate-400">{unfinished ? "Started" : "Enrolled"} {formatDate(order.createdAt)}</p>
      </div>
      <StatusBadge value={unfinished ? "payment_incomplete" : free ? "free" : order.paymentStatus} />
    </div>
    <dl className="grid gap-3 text-sm sm:grid-cols-3">
      <Amount label="Course fee" value={free ? "Free" : formatPaise(order.finalAmountPaise)}
        note={order.discountPaise !== "0" ? `${formatPaise(order.discountPaise)} discount applied` : undefined} />
      <Amount label="Paid" value={formatPaise(order.paidPaise)}
        note={order.refundedPaise !== "0" ? `${formatPaise(order.refundedPaise)} refunded` : undefined} />
      <Amount label="Remaining" value={formatPaise(unfinished ? order.finalAmountPaise : order.duePaise)} />
    </dl>
    {showProgress && <div role="progressbar" aria-label={`Paid for ${course.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
      className="h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-cyan-400" style={{ width: `${percent}%` }} /></div>}
    {installments.length > 0 && <div className="space-y-2">
      <h4 className="text-sm font-semibold text-slate-300">Installments</h4>
      <ol className="divide-y divide-white/10 rounded-lg border border-white/10">
        {installments.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-sm">
          <div className="min-w-0">
            <p className="font-medium">Installment {item.installmentNumber}</p>
            <p className="text-xs text-slate-400">Due {formatDate(item.dueDate)}</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="font-medium">{formatPaise(item.amountPaise)}</p>
              {item.paidPaise !== "0" && item.outstandingPaise !== "0" && <p className="text-xs text-slate-400">{formatPaise(item.outstandingPaise)} left</p>}
            </div>
            <StatusBadge value={item.status} />
          </div>
        </li>)}
      </ol>
    </div>}
    {canResume ? <Link href={checkoutHref(course.slug)} className={primaryButton}>Complete payment</Link> :
      hasDue && <div className="flex flex-wrap items-center gap-3">
        <Link href="/contact" className={secondaryButton}>Contact academy to pay</Link>
        <p className="text-xs text-slate-400">Your balance updates after the academy records the payment.</p>
      </div>}
  </article>;
}
function Amount({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="min-w-0"><dt className="text-slate-400">{label}</dt><dd className="mt-0.5 font-semibold">{value}</dd>
    {note && <dd className="text-xs text-slate-400">{note}</dd>}</div>;
}
