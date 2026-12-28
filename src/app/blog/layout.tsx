import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";
import type { ReactNode } from "react";

export default function BlogLayout({ children }: { children: ReactNode }) {
  return <><Header /><main id="main-content" className="min-h-[65vh] bg-[#080D1D] text-white">{children}</main><Footer /></>;
}
