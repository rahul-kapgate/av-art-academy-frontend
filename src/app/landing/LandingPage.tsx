import { CatalogSkeleton } from "@/src/components/ui/loading-skeletons";
import { Suspense } from "react";
import { Sessions } from "../masterclasses/catalog";
import Header from "./components/Header";
import HeroSection from "./components/HeroSection";
import Footer from "./components/Footer";
import AppDownloadSection from "./components/AppDownloadSection";
import BrandSignature from "./components/BrandSignature";
import CoursesSection from "./components/CoursesSection";
import { getCourses } from "@/src/features/courses/api/getCourses";
import ReviewsSection from "./components/ReviewsSection";
import FAQSection from "./components/FAQSection";

async function LandingCourses() {
  const courses = await getCourses();
  return <CoursesSection courses={courses} />;
}

export default function LandingPage() {
  return (
    <>
      <Header />

      <main>
        <HeroSection />
        <Suspense fallback={<CatalogSkeleton kind="landing" />}>
          <LandingCourses />
        </Suspense>
        <Sessions compact />
        <ReviewsSection />
        <AppDownloadSection />
        <FAQSection />
      </main>

      <Footer />
      <BrandSignature />
    </>
  );
}
