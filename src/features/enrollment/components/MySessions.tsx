"use client";

import { ContentSkeleton } from "@/src/components/ui/loading-skeletons";
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { LockKeyhole, Video } from "lucide-react";
import { apiRequest } from "@/src/lib/api/client";

type Item = {
  id: string; title: string; startsAt: string; endsAt: string; slug: string; status: string; access: string;
  join: boolean; joinOpensAt: string | null; slides: boolean; replay: boolean; pendingOrder: boolean;
};
type SessionsResponse = { masterclasses: Item[]; serverTime: string };

const actions = { replay: "Watch recording", slides: "View slides" } as const;
const pollInterval = 60_000;

function formatSessionDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
  }) + " IST";
}

// Only the server can unlock the button. Schedule a new request at the next
// opening/closing boundary using the server's clock, not the browser's clock.
function nextRefreshDelay({ masterclasses, serverTime }: SessionsResponse) {
  const now = Date.parse(serverTime);
  const remaining = masterclasses.flatMap(item => [
    !item.join && item.joinOpensAt ? Date.parse(item.joinOpensAt) - now : NaN,
    item.join ? Date.parse(item.endsAt) - now : NaN,
  ]).filter(delay => Number.isFinite(delay) && delay > 0);
  return Math.min(pollInterval, ...remaining.map(delay => Math.max(100, delay + 50)));
}

function LockedMeetingButton({ opensAt }: { opensAt: string }) {
  const [showHint, setShowHint] = useState(false);
  const hintId = useId();
  return <div className="relative w-full sm:w-auto">
    <button
      type="button"
      aria-disabled="true"
      aria-describedby={hintId}
      className="inline-flex min-h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 sm:w-auto"
      onMouseEnter={() => setShowHint(true)}
      onMouseLeave={() => setShowHint(false)}
      onFocus={() => setShowHint(true)}
      onBlur={() => setShowHint(false)}
      onClick={() => setShowHint(true)}
      onKeyDown={event => { if (event.key === "Escape") setShowHint(false); }}
    >
      <LockKeyhole aria-hidden="true" className="size-4 shrink-0" /> Join meeting
    </button>
    <div
      id={hintId}
      role="tooltip"
      className={showHint
        ? "absolute left-0 top-full z-20 mt-2 w-full rounded-xl border border-white/15 bg-[#18253d] p-3 text-left text-xs leading-relaxed text-slate-200 shadow-xl sm:left-auto sm:right-0 sm:w-64"
        : "sr-only"}
    >
      Meeting link will be available 10 minutes before the session.
      <p className="mt-1 font-semibold text-cyan-300">Available from {formatSessionDate(opensAt)}</p>
    </div>
  </div>;
}

export default function MySessions() {
  const [items, setItems] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [revision, refresh] = useState(0);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const data = await apiRequest<SessionsResponse>({
          method: "GET", requiresAuth: true, url: "/masterclasses/mine", signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setItems(data.masterclasses);
        setLoaded(true);
        setError("");
        timer = setTimeout(load, nextRefreshDelay(data));
      } catch {
        if (controller.signal.aborted) return;
        setLoaded(true);
        setError("Could not load masterclasses.");
        timer = setTimeout(load, pollInterval);
      }
    }
    void load();
    const reload = () => refresh(n => n + 1);
    const onVisible = () => { if (document.visibilityState === "visible") reload(); };
    window.addEventListener("focus", reload);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("focus", reload);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [revision]);

  async function open(id: string, key: "join" | keyof typeof actions) {
    setBusy(true);
    try {
      const { url } = await apiRequest<{ url: string }>({
        method: "GET", requiresAuth: true, url: `/masterclasses/${id}/access/${key}`,
      });
      if (new URL(url).protocol !== "https:") throw new Error();
      window.location.assign(url);
    } catch {
      setError("Link unavailable. Refresh to check access.");
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) return <section id="masterclasses" className="space-y-4">
    <h2 className="text-2xl font-bold">My Masterclasses</h2>
    <ContentSkeleton kind="session" label="Loading your masterclasses…" />
  </section>;
  if (!items.length && !error) return null;
  return <section id="masterclasses" className="space-y-4">
    <div className="flex items-center justify-between"><h2 className="text-2xl font-bold">My Masterclasses</h2>
      <button type="button" onClick={() => refresh(n => n + 1)} className="text-cyan-300">Refresh</button></div>
    {error && <p role="alert">{error}</p>}
    {items.map(m => <article key={m.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#10192f] p-5">
      <div className="min-w-0"><h3 className="text-lg font-semibold">{m.title}</h3>
        <p className="text-sm text-slate-300">{formatSessionDate(m.startsAt)} · {m.status === "published" ? m.access : m.status}</p>
      </div>
      <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
        {m.pendingOrder && m.status === "published" && <Link className="text-cyan-300" href={`/masterclasses/${m.slug}/checkout`}>Check payment →</Link>}
        {m.join ? <button type="button" disabled={busy} onClick={() => open(m.id, "join")} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-50 sm:w-auto"><Video aria-hidden="true" className="size-4 shrink-0" /> Join meeting</button>
          : m.joinOpensAt && <LockedMeetingButton opensAt={m.joinOpensAt} />}
        {(Object.keys(actions) as (keyof typeof actions)[]).map(key => m[key] &&
          <button type="button" key={key} disabled={busy} onClick={() => open(m.id, key)} className="rounded-xl bg-cyan-400 px-4 py-3 font-semibold text-slate-950 disabled:opacity-50">{actions[key]}</button>)}
      </div>
    </article>)}
  </section>;
}
