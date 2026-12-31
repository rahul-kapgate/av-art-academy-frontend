import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "../../landing/components/Header";
import Footer from "../../landing/components/Footer";
import FreeMockPractice from "@/src/features/learning/free-mock/FreeMockPractice";
import { LoadingState } from "@/src/features/enrollment/components/EnrollmentUI";
export const metadata:Metadata={title:"My Free Mock Tests",robots:{index:false,follow:false}};
export default function Page(){return <><Header/><main id="main-content" className="min-h-[70vh] bg-[#080d1d] text-white"><div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12"><Suspense fallback={<LoadingState kind="list">Loading practice exam…</LoadingState>}><FreeMockPractice/></Suspense></div></main><Footer/></>;}
