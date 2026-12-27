import type { Metadata } from "next";
import { JsonLd, organization } from "@/src/lib/seo/structured-data";

export const metadata: Metadata = { alternates: { canonical: "/" } };
import LandingPage from "./landing/LandingPage";

export default function Home() {
  return (
    <>
      <JsonLd data={organization} />
      <LandingPage />
    </>
  );
}
