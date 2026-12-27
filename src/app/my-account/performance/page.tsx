import type { Metadata } from "next";
import AccountPerformance from "@/src/features/performance/components/AccountPerformance";

export const metadata: Metadata = { title: "My Performance" };

export default function PerformancePage() {
  return <AccountPerformance />;
}
