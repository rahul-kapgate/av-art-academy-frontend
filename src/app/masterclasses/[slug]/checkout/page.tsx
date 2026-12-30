import { Suspense } from "react";
import { bySlug } from "../../catalog";
import StudentCheckout from "@/src/features/enrollment/components/StudentCheckout";

export const metadata = { title: "Masterclass checkout", robots: { index: false, follow: false } };

type Props = { params: Promise<{ slug: string }> };

async function CheckoutContent({ params }: Props) {
  const session = await bySlug((await params).slug);
  return <StudentCheckout course={{ ...session, masterclass: true }} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<p role="status" className="mx-auto max-w-5xl p-6 text-slate-300">Loading checkout…</p>}>
      <CheckoutContent params={params} />
    </Suspense>
  );
}
