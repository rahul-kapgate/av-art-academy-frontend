import type { Metadata } from "next";
import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";
import MyCourses from "@/src/features/enrollment/components/MyCourses";

export const metadata: Metadata = {
  title: "My Courses",
  robots: { index: false, follow: false },
};

export default function MyCoursesPage() {
  return <>
    <Header />
    <main id="main-content" className="min-h-[70vh] bg-[#080D1D] text-white">
      <MyCourses />
    </main>
    <Footer />
  </>;
}
