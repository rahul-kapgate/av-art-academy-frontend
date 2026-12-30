"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { apiRequest } from "@/src/lib/api/client";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { primaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { safeExternalUrl } from "./model";

export function BuyButton({ id, platform }: { id: string; platform: string }) {
  const busy = useRef(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  async function open() {
    if (busy.current) return;
    busy.current = true;
    setOpening(true); setError("");
    try {
      const { affiliateUrl } = await apiRequest<{ affiliateUrl: string }>({
        url: "/affiliate-products/" + encodeURIComponent(id) + "/click", method: "POST", data: {},
      });
      if (!safeExternalUrl(affiliateUrl)) throw new Error("Product link unavailable.");
      // Same-tab navigation avoids async popup blocking; the backend returns the untouched tracking URL.
      window.location.assign(affiliateUrl);
    } catch (error) {
      setError(error instanceof Error && error.message === "Product link unavailable." ? error.message : getApiErrorMessage(error));
    } finally { busy.current = false; setOpening(false); }
  }
  return <div className="space-y-2">
    <button type="button" className={`${primaryButton} w-full gap-2`} disabled={opening} onClick={open}>
      <span className="min-w-0 break-words">{opening ? "Opening…" : "Buy on " + platform}</span>
      {opening ? <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden="true"/> : <ArrowUpRight className="size-4 shrink-0" aria-hidden="true"/>}
    </button>
    {error && <p role="alert" className="break-words text-xs leading-relaxed text-red-200">{error}</p>}
  </div>;
}
