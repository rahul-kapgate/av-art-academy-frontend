import type { Metadata } from "next";
import AccountSecurity from "@/src/features/security/components/AccountSecurity";

export const metadata: Metadata = { title: "Security" };

export default function SecurityPage() {
  return <AccountSecurity />;
}
