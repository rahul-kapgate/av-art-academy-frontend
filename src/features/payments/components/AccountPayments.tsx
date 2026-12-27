"use client";

import AccountShell from "@/src/features/account/components/AccountShell";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate, formatPaise } from "@/src/features/enrollment/utils/checkout";
import { paymentsApi } from "../api/paymentsApi";
import type { PaymentOverview } from "../types";
import { useLoad } from "@/src/features/account/useLoad";
import OrderCard from "./OrderCard";
import TransactionHistory from "./TransactionHistory";

const loadOverview = (_id: string, signal: AbortSignal) => paymentsApi.overview(signal);

export default function AccountPayments() {
  return <AccountShell active="/my-account/payments" description="View your course payments, installments and receipts.">
    {userId => <PaymentsContent key={userId} userId={userId} />}
  </AccountShell>;
}

function PaymentsContent({ userId }: { userId: string }) {
  const { loading, data, error, retry } = useLoad(loadOverview, userId);
  if (loading) return <div className={panelClass}><LoadingState>Loading your payments…</LoadingState></div>;
  if (!data) return <section className={`${panelClass} space-y-4`}>
    <Message type="error">{error}</Message>
    <button type="button" className={secondaryButton} onClick={retry}>Try again</button>
  </section>;
  return <div className="min-w-0 space-y-5">
    <Summary summary={data.summary} />
    <section className={`${panelClass} space-y-4`}>
      <h2 className="text-xl font-semibold">Course payments</h2>
      {data.orders.length ? data.orders.map(order => <OrderCard key={order.id} order={order} />) :
        <p className="text-sm text-slate-300">You have no course payments yet.</p>}
    </section>
    <TransactionHistory />
  </div>;
}

function Summary({ summary }: { summary: PaymentOverview["summary"] }) {
  const { nextInstallment: next, overdueCount } = summary;
  return <div className="space-y-4">
    {overdueCount > 0 && <Message type="error">
      {overdueCount === 1 ? "1 installment is" : `${overdueCount} installments are`} overdue, totalling {formatPaise(summary.overduePaise)}. Please contact the academy to pay.
    </Message>}
    <dl className="grid gap-4 sm:grid-cols-3">
      <Tile label="Total paid" value={formatPaise(summary.paidPaise)} />
      <Tile label="Remaining" value={formatPaise(summary.duePaise)} />
      <Tile label="Next installment" value={next ? formatPaise(next.outstandingPaise) : "None"}
        note={next ? `Due ${formatDate(next.dueDate)} · ${next.courseTitle}` : undefined} />
    </dl>
  </div>;
}
function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return <div className="min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-5">
    <dt className="text-sm text-slate-400">{label}</dt>
    <dd className="mt-1 text-xl font-bold [overflow-wrap:anywhere]">{value}</dd>
    {note && <dd className="mt-1 text-xs leading-5 text-slate-400 [overflow-wrap:anywhere]">{note}</dd>}
  </div>;
}
