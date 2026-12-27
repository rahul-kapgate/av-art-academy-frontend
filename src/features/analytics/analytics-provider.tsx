"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import {
  analyticsEnabled, CONSENT_EVENT, CONSENT_KEY, publicPage,
  stopTracking, trackPublicPage,
} from "./analytics";

type Consent = "accepted" | "declined" | "undecided" | "unavailable";
let sessionChoice: Consent = "undecided";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CONSENT_EVENT, onChange);
  };
}

function getConsent(): Consent {
  if (process.env.NODE_ENV !== "production" || !analyticsEnabled(window.location.hostname)) {
    return "unavailable";
  }
  try {
    const choice = localStorage.getItem(CONSENT_KEY);
    return choice === "accepted" || choice === "declined" ? choice : sessionChoice;
  } catch {
    return sessionChoice;
  }
}

function choose(choice: "accepted" | "declined") {
  if (choice === "declined") stopTracking();
  sessionChoice = choice;
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // A browser that blocks storage can still make a choice for this page session.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

const button = "rounded-lg px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-cyan-400";

export function Analytics() {
  const pathname = usePathname();
  const path = publicPage(pathname ?? "");
  const consent = useSyncExternalStore<Consent>(subscribe, getConsent, () => "unavailable");

  useEffect(() => {
    if (consent === "accepted" && path) trackPublicPage(path);
    else stopTracking();
  }, [consent, path]);

  if (!path || consent === "unavailable" || consent !== "undecided") return null;

  return (
    <aside aria-label="Analytics preferences" className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-xl sm:bottom-5">
      <p className="font-semibold">Help us improve AV Art Academy</p>
      <p className="mt-1 text-sm text-slate-300">
        Optional analytics help us understand how visitors use our website.
        You can decline and still use all features.{" "}
        <Link href="/privacy-policy#cookies" className="text-cyan-400 underline">Privacy policy</Link>
      </p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" className={button + " border border-slate-600"} onClick={() => choose("declined")}>Decline</button>
        <button type="button" className={button + " bg-cyan-400 text-slate-950"} onClick={() => choose("accepted")}>Accept analytics</button>
      </div>
    </aside>
  );
}

export function AnalyticsPreferences() {
  const consent = useSyncExternalStore<Consent>(subscribe, getConsent, () => "unavailable");
  if (consent === "unavailable") return null;
  return (
    <div className="rounded-xl border border-white/10 p-4">
      <p className="text-sm">Optional analytics: {consent === "accepted" ? "Enabled" : "Disabled"}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={button + " border border-slate-600"} onClick={() => choose("declined")}>Disable analytics</button>
        <button type="button" className={button + " bg-cyan-400 text-slate-950"} onClick={() => choose("accepted")}>Enable analytics</button>
      </div>
    </div>
  );
}
