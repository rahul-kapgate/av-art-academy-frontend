import type { Metadata } from "next";
import Header from "../landing/components/Header";
import Footer from "../landing/components/Footer";
import FreeMockCatalog from "@/src/features/learning/free-mock/FreeMockCatalog";
import { absoluteUrl } from "@/src/lib/seo/config";
export const metadata: Metadata={
  title:"MAH AAC CET Free Mock Test",
  description:"Practice for MAH AAC CET with a free timed mock test, instant results and answer review from AV Art Academy.",
  alternates:{canonical:absoluteUrl("/free-mock-test")},
  openGraph:{title:"MAH AAC CET Free Mock Test",description:"Try a timed practice exam and review your answers.",url:absoluteUrl("/free-mock-test")},
};
export default function Page(){return <><Header/><main id="main-content" className="min-h-[70vh] bg-[#080d1d] text-white"><FreeMockCatalog/></main><Footer/></>;}
