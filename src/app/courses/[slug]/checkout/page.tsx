import { CheckoutSkeleton } from "@/src/components/ui/loading-skeletons";
import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";
import { getCourseBySlug } from "@/src/features/courses/api/getCourseBySlug";
import StudentCheckout from "@/src/features/enrollment/components/StudentCheckout";

export const metadata: Metadata = {
  title: "Course Checkout",
  robots: { index: false, follow: false },
};

async function CheckoutContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = await getCourseBySlug(slug);
  if (!course) notFound();
  return <StudentCheckout course={course} />;
}

export default function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  return <>
    <Header />
    <main id="main-content" className="min-h-[70vh] bg-[#080D1D] text-white">
      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutContent params={params} />
      </Suspense>
    </main>
    <Footer />
  </>;
}
