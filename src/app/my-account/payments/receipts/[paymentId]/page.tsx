import type { Metadata } from "next";
import { Suspense } from "react";
import PaymentReceipt from "@/src/features/payments/components/PaymentReceipt";

export const metadata: Metadata = { title: "Payment Receipt" };

type Params = Promise<{ paymentId: string }>;
async function Content({ params }: { params: Params }) {
  const { paymentId } = await params;
  return <PaymentReceipt paymentId={paymentId} />;
}

export default function ReceiptPage({ params }: { params: Params }) {
  return <Suspense fallback={<p role="status" className="mx-auto max-w-6xl p-6 text-slate-300">Loading receipt…</p>}>
    <Content params={params} />
  </Suspense>;
}
