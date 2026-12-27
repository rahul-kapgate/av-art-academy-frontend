import type { Metadata } from "next";
import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";

export const metadata: Metadata = {
  title: "My Account",
  robots: { index: false, follow: false },
};

export default function MyAccountLayout({ children }: { children: React.ReactNode }) {
  return <>
    <Header />
    <main id="main-content" className="min-h-[70vh] bg-[#080D1D] text-white">{children}</main>
    <Footer />
  </>;
}
