import type { Metadata } from "next";
import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";

export const metadata: Metadata = {
  title: "My Account",
  robots: { index: false, follow: false },
};

export default function MyAccountLayout({ children }: { children: React.ReactNode }) {
  return <>
    {/* `contents` keeps the header sticky while still allowing it to be hidden in print. */}
    <div className="contents print:hidden"><Header /></div>
    <main id="main-content" className="min-h-[70vh] bg-[#080D1D] text-white print:min-h-0 print:bg-white">{children}</main>
    <div className="contents print:hidden"><Footer /></div>
  </>;
}
