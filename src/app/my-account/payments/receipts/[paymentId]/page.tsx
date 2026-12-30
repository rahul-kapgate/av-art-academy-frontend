import { AccountSkeleton } from "@/src/components/ui/loading-skeletons";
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
  return <Suspense fallback={<AccountSkeleton kind="receipt" fullPage />}>
    <Content params={params} />
  </Suspense>;
}
