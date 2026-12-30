"use client";

import { ReceiptText } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { LoadingState, Message, panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { formatDate, formatPaise } from "@/src/features/enrollment/utils/checkout";
import { paymentsApi } from "../api/paymentsApi";
import { methodLabel } from "../labels";
import { useLoad } from "@/src/features/account/useLoad";

export default function TransactionHistory() {
  const [page, setPage] = useState(1);
  const { loading, data, error, retry } = useLoad(paymentsApi.transactions, page);
  return <section className={`${panelClass} space-y-4`}>
    <h2 className="text-xl font-semibold">Payment history</h2>
    {loading ? <LoadingState kind="list">Loading payment history…</LoadingState> : !data ? <div className="space-y-4">
      <Message type="error">{error}</Message>
      <button type="button" className={secondaryButton} onClick={retry}>Try again</button>
    </div> : !data.transactions.length ? <p className="text-sm text-slate-300">Completed payments will appear here.</p> : <>
      <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#080D1D]">
        {data.transactions.map(item => {
          const refund = item.type === "refund";
          return <li key={item.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-4">
            <div className="min-w-0 flex-1 basis-52 space-y-1">
              <p className="font-medium [overflow-wrap:anywhere]">{item.course.title}</p>
              <p className="text-xs leading-5 text-slate-400">{refund ? "Refund" : item.installmentNumber ? `Installment ${item.installmentNumber}` : "Payment"} · {formatDate(item.paidAt)} · {methodLabel(item)}</p>
              {item.reference && <p className="text-xs text-slate-400 [overflow-wrap:anywhere]">Ref: {item.reference}</p>}
            </div>
            <p className={`font-semibold ${refund ? "text-amber-200" : "text-emerald-300"}`}>{refund ? "−" : ""}{formatPaise(item.amountPaise)}</p>
            {!refund && <Link href={`/my-account/payments/receipts/${item.id}`} aria-label={`View receipt ${item.receiptNumber}`} className={`${secondaryButton} gap-2`}>
              <ReceiptText aria-hidden="true" className="size-4" /> Receipt
            </Link>}
          </li>;
        })}
      </ul>
      {data.pagination.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <button type="button" className={secondaryButton} disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page} of {data.pagination.totalPages}</span>
        <button type="button" className={secondaryButton} disabled={page >= data.pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next</button>
      </div>}
    </>}
  </section>;
}
