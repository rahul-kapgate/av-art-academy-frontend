import Header from "../landing/components/Header";
import Footer from "../landing/components/Footer";
import {Suspense} from "react";
export default function Layout({children}:{children:React.ReactNode}){
  return <><Header/><main id="main-content" className="min-h-[70vh] bg-[#080D1D] text-white"><Suspense fallback={<p>Loading session…</p>}>{children}</Suspense></main><Footer/></>;
}
