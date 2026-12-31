import { LearningPageSkeleton } from "@/src/components/ui/loading-skeletons";
import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/src/app/landing/components/Header";
import LearningDashboard from "@/src/features/learning/components/LearningDashboard";

export const metadata: Metadata = {
  title: "Course Learning",
  robots: { index: false, follow: false },
};

export default function CourseLearningPage() {
  return <>
    <Header />
    <main id="main-content" className="min-h-screen bg-[#080D1D] text-white">
      <Suspense fallback={<LearningPageSkeleton />}>
        <LearningDashboard />
      </Suspense>
    </main>
  </>;
}
