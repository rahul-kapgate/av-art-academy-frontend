import type { Metadata } from "next";
import AccountPayments from "@/src/features/payments/components/AccountPayments";

export const metadata: Metadata = { title: "Payments" };

export default function PaymentsPage() {
  return <AccountPayments />;
}
