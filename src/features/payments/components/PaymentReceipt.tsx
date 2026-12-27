"use client";

import { ArrowLeft, Printer } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import AccountShell from "@/src/features/account/components/AccountShell";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate, formatPaise } from "@/src/features/enrollment/utils/checkout";
import { paymentsApi } from "../api/paymentsApi";
import { methodLabel } from "../labels";
import type { Receipt } from "../types";
import { useLoad } from "@/src/features/account/useLoad";

export default function PaymentReceipt({ paymentId }: { paymentId: string }) {
  return <AccountShell active="/my-account/payments" description="View your course payments, installments and receipts.">
    {userId => <ReceiptContent key={`${userId}:${paymentId}`} paymentId={paymentId} />}
  </AccountShell>;
}

function ReceiptContent({ paymentId }: { paymentId: string }) {
  const { loading, data, error, retry } = useLoad(paymentsApi.receipt, paymentId);
  const back = <Link href="/my-account/payments" className={`${secondaryButton} gap-2`}><ArrowLeft aria-hidden="true" className="size-4" /> All payments</Link>;
  if (loading) return <div className={panelClass}><LoadingState>Loading receipt…</LoadingState></div>;
  if (!data) return <section className={`${panelClass} space-y-4`}>
    <Message type="error">{error}</Message>
    <div className="flex flex-wrap gap-2">{back}<button type="button" className={secondaryButton} onClick={retry}>Try again</button></div>
  </section>;
  return <div className="min-w-0 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">{back}
      <button type="button" className={`${primaryButton} gap-2`} onClick={() => window.print()}><Printer aria-hidden="true" className="size-4" /> Print or save as PDF</button>
    </div>
    <ReceiptPaper receipt={data} />
  </div>;
}

function ReceiptPaper({ receipt }: { receipt: Receipt }) {
  const refunded = receipt.refundedPaise !== "0";
  const line = (label: string, value: ReactNode) => <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
    <dt className="text-slate-600">{label}</dt><dd className="min-w-0 font-medium [overflow-wrap:anywhere]">{value}</dd>
  </div>;
  return <article className="rounded-2xl bg-white p-6 text-sm text-slate-900 sm:p-10 print:rounded-none print:p-0">
    <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-300 pb-6">
      <div>
        <p className="text-xl font-bold">AV Art Academy</p>
        <p className="mt-1 text-slate-600">vikkitembhurne358@gmail.com<br />+91 9325217691</p>
      </div>
      <div className="sm:text-right">
        <h2 className="text-lg font-bold">Payment receipt</h2>
        <p className="mt-1 text-slate-600 [overflow-wrap:anywhere]">{receipt.receiptNumber}<br />{formatDate(receipt.paidAt)}</p>
      </div>
    </header>
    {receipt.testMode && <p className="mt-6 rounded-lg border border-amber-500 p-3 font-semibold text-amber-800">Test payment. No real money was received.</p>}
    <div className="py-6">
      <p className="text-slate-600">Received from</p>
      <p className="mt-1 text-base font-semibold">{receipt.student.name}</p>
      <p className="[overflow-wrap:anywhere]">{receipt.student.email}</p>
    </div>
    <dl className="divide-y divide-slate-200 border-y border-slate-300">
      {line("Course", receipt.course.title)}
      {receipt.installmentNumber !== null && line("Installment", receipt.installmentNumber)}
      {line("Payment method", methodLabel(receipt))}
      {receipt.reference && line("Reference", receipt.reference)}
      {line("Total course fee", formatPaise(receipt.orderTotalPaise))}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-base font-bold"><dt>Amount received</dt><dd className="text-xl">{formatPaise(receipt.amountPaise)}</dd></div>
      {refunded && line("Refunded later", `−${formatPaise(receipt.refundedPaise)}`)}
    </dl>
    <p className="mt-6 text-xs leading-5 text-slate-600">This receipt confirms a payment received by AV Art Academy. It is not a tax invoice.</p>
  </article>;
}
