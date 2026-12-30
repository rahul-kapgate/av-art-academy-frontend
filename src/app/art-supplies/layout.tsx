import type { ReactNode } from "react";
import Header from "@/src/app/landing/components/Header";
import Footer from "@/src/app/landing/components/Footer";

export default function StoreLayout({ children }: { children: ReactNode }) {
  return <><Header/><main id="main-content" className="min-h-[65vh] bg-[#080d1d] text-white">{children}</main><Footer/></>;
}
