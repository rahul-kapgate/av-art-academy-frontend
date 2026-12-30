import type { ReactNode } from "react";

// Static, non-interactive placeholders: safe to render in a Server Component,
// a Suspense fallback, or a client-side API loading branch.
export type SkeletonKind =
  | "button" | "offer" | "list" | "rows" | "session" | "resources" | "enrolled" | "form"
  | "profile" | "security" | "payments" | "performance" | "receipt"
  | "checkout" | "learning" | "video-library" | "video" | "document"
  | "image" | "result";

const panel = "min-w-0 rounded-2xl border border-white/10 bg-[#10192f] p-4 sm:p-5";

export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`min-w-0 rounded-md bg-white/[0.08] ${className}`} />;
}

function Loading({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return <div role="status" aria-busy="true" className={`min-w-0 ${className}`}>
    <span className="sr-only">{label}</span>
    <div aria-hidden="true" className="motion-safe:animate-pulse">{children}</div>
  </div>;
}

function Lines({ short = false }: { short?: boolean }) {
  return <div className="min-w-0 flex-1 space-y-2.5">
    <SkeletonBlock className="h-4 w-3/4" />
    <SkeletonBlock className="h-3 w-11/12" />
    {!short && <SkeletonBlock className="h-3 w-2/3" />}
  </div>;
}

function Rows({ count = 3, bordered = false, grid = false, icon = false }: {
  count?: number; bordered?: boolean; grid?: boolean; icon?: boolean;
}) {
  return <div className={grid ? "grid gap-3 xl:grid-cols-2" : "space-y-3"}>
    {Array.from({ length: count }, (_, i) => <div key={i} className={`flex min-w-0 items-center gap-3 ${bordered ? panel : "rounded-xl border border-white/5 bg-[#080D1D]/60 p-3 sm:p-4"}`}>
      {icon && <SkeletonBlock className="size-10 shrink-0 rounded-xl" />}
      <Lines short />
      <SkeletonBlock className="h-9 w-16 shrink-0 rounded-lg sm:w-24" />
    </div>)}
  </div>;
}

function CardGrid({ kind = "course", carousel = false }: { kind?: "course" | "enrolled" | "blog" | "masterclass"; carousel?: boolean }) {
  return <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 3 }, (_, i) => <div key={i} className={`min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] ${carousel && i === 1 ? "hidden sm:block" : carousel && i === 2 ? "hidden lg:block" : ""}`}>
      <SkeletonBlock className="aspect-video w-full rounded-none" />
      <div className="space-y-4 p-4 sm:p-5">
        {kind === "masterclass" && <SkeletonBlock className="h-6 w-28 rounded-full" />}
        <Lines />
        {kind === "course" && <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3">
          {[0, 1, 2, 3].map(n => <SkeletonBlock key={n} className="h-3 w-4/5" />)}
        </div>}
        {kind === "enrolled" && <><SkeletonBlock className="h-4 w-3/5" /><SkeletonBlock className="h-4 w-2/3" /></>}
        {kind === "blog" ? <SkeletonBlock className="h-4 w-24" /> : <>
          {kind !== "enrolled" && <SkeletonBlock className="h-7 w-24" />}
          <SkeletonBlock className="h-11 w-full rounded-xl" />
        </>}
      </div>
    </div>)}
  </div>;
}

function Fields({ count = 4 }: { count?: number }) {
  return <div className="grid gap-4 sm:grid-cols-2">
    {Array.from({ length: count }, (_, i) => <div key={i} className="min-w-0 space-y-2">
      <SkeletonBlock className="h-3 w-24 max-w-full" />
      <SkeletonBlock className="h-11 w-full rounded-xl" />
    </div>)}
  </div>;
}

function Stats({ count = 3 }: { count?: number }) {
  return <div className={`grid gap-3 ${count === 4 ? "grid-cols-2 xl:grid-cols-4" : "sm:grid-cols-3"}`}>
    {Array.from({ length: count }, (_, i) => <div key={i} className={`${panel} space-y-3`}>
      <SkeletonBlock className="h-3 w-3/4" />
      <SkeletonBlock className="h-8 w-1/2" />
    </div>)}
  </div>;
}

function VideoPanel() {
  return <div className="min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#10192f]">
    <SkeletonBlock className="aspect-video w-full rounded-none bg-white/5" />
    <div className="space-y-4 p-4 sm:p-5"><Lines short /><SkeletonBlock className="h-10 w-32 rounded-xl" /></div>
  </div>;
}

function Filters() {
  return <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
    <SkeletonBlock className="h-11 w-full flex-1 rounded-xl sm:max-w-sm" />
    <div className="flex min-w-0 flex-wrap gap-2"><SkeletonBlock className="h-10 w-24 rounded-lg" /><SkeletonBlock className="h-10 w-20 rounded-lg" /></div>
  </div>;
}

function CheckoutBody() {
  return <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
    <div className={`${panel} space-y-5`}>
      <SkeletonBlock className="h-5 w-36" />
      <Lines short />
      <div className="flex gap-2"><SkeletonBlock className="h-12 flex-1 rounded-xl" /><SkeletonBlock className="h-12 w-20 shrink-0 rounded-xl" /></div>
      <SkeletonBlock className="h-12 w-full rounded-xl" />
    </div>
    <div className={`${panel} space-y-4`}>
      <SkeletonBlock className="h-5 w-36" />
      {[0, 1, 2].map(i => <div key={i} className="flex justify-between gap-4"><SkeletonBlock className="h-4 w-28 max-w-[55%]" /><SkeletonBlock className="h-4 w-16" /></div>)}
      <div className="border-t border-white/10 pt-4"><SkeletonBlock className="h-8 w-28" /></div>
    </div>
  </div>;
}

function LearningBody() {
  return <div className="space-y-5">
    <div className={`${panel} flex items-start justify-between gap-4`}>
      <Lines short /><SkeletonBlock className="h-6 w-16 shrink-0 rounded-full" />
    </div>
    <SkeletonBlock className="h-11 w-40 rounded-xl lg:hidden" />
    <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className={`${panel} hidden space-y-3 lg:block`}>
        {Array.from({ length: 6 }, (_, i) => <SkeletonBlock className="h-11 rounded-xl" key={i} />)}
      </aside>
      <div className="min-w-0 space-y-4"><SkeletonBlock className="h-7 w-40" /><Lines short /><Filters /><Rows count={4} bordered grid icon /></div>
    </div>
  </div>;
}

function ReceiptBody() {
  return <div className="space-y-4">
    <SkeletonBlock className="h-11 w-32 rounded-xl" />
    <div className="rounded-2xl border border-white/10 bg-[#10192f] p-5 sm:p-10">
      <div className="flex flex-wrap justify-between gap-5 border-b border-white/10 pb-6">
        <div className="basis-44 space-y-3"><SkeletonBlock className="h-6 w-full" /><SkeletonBlock className="h-3 w-3/4" /></div>
        <div className="basis-36 space-y-3"><SkeletonBlock className="h-5 w-full" /><SkeletonBlock className="h-3 w-2/3" /></div>
      </div>
      <div className="space-y-5 py-5">
        {Array.from({ length: 7 }, (_, i) => <div key={i} className="flex items-center justify-between gap-4"><SkeletonBlock className="h-4 w-2/5" /><SkeletonBlock className="h-4 w-1/4" /></div>)}
      </div>
      <div className="flex justify-between gap-4 border-t border-white/10 pt-5"><SkeletonBlock className="h-5 w-28" /><SkeletonBlock className="h-8 w-24" /></div>
    </div>
  </div>;
}

function Shape({ kind }: { kind: SkeletonKind }) {
  switch (kind) {
    case "button": return <SkeletonBlock className="h-12 w-full rounded-xl" />;
    case "offer": return <div className="space-y-4"><SkeletonBlock className="h-6 w-32 rounded-full" /><SkeletonBlock className="h-9 w-28" /><SkeletonBlock className="h-12 w-full rounded-xl" /></div>;
    case "list": return <Rows />;
    case "rows": return <Rows bordered icon />;
    case "session": return <Rows count={1} bordered />;
    case "resources": return <div className="space-y-4"><Filters /><Rows count={4} bordered grid icon /></div>;
    case "enrolled": return <CardGrid kind="enrolled" />;
    case "form": return <div className={`${panel} space-y-5`}><SkeletonBlock className="h-6 w-40" /><Fields /><SkeletonBlock className="h-11 w-32 rounded-xl" /></div>;
    case "profile": return <div className="space-y-5"><div className={`${panel} space-y-5`}><div className="flex items-center gap-4"><SkeletonBlock className="size-16 shrink-0 rounded-full" /><Lines short /></div><Fields count={6} /><SkeletonBlock className="h-11 w-32 rounded-xl" /></div><div className={`${panel} space-y-3`}><SkeletonBlock className="h-6 w-40" /><Lines short /></div></div>;
    case "security": return <div className="space-y-5"><Shape kind="form" /><div className={`${panel} space-y-4`}><SkeletonBlock className="h-6 w-40" /><Rows icon /></div><div className={`${panel} space-y-3`}><Lines short /><SkeletonBlock className="h-11 w-32 rounded-xl" /></div></div>;
    case "payments": return <div className="space-y-5"><Stats /><div className={`${panel} space-y-4`}><SkeletonBlock className="h-6 w-40" /><Rows count={2} /></div><div className={`${panel} space-y-4`}><SkeletonBlock className="h-6 w-40" /><Rows /></div></div>;
    case "performance": return <div className="space-y-5"><Filters /><Stats count={4} /><div className={`${panel} space-y-4`}><SkeletonBlock className="h-6 w-40" /><div className="flex h-40 items-end gap-3 rounded-xl border-b border-white/10 px-2 pb-2 sm:h-52 sm:gap-5">{["h-1/3", "h-1/2", "h-2/5", "h-3/5", "h-4/5", "h-2/3"].map((height, i) => <SkeletonBlock key={i} className={`flex-1 ${height}`} />)}</div></div><Rows bordered /></div>;
    case "receipt": return <ReceiptBody />;
    case "checkout": return <CheckoutBody />;
    case "learning": return <LearningBody />;
    case "video-library": return <div className="space-y-4"><SkeletonBlock className="h-7 w-40" /><div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]"><VideoPanel /><div className={`${panel} space-y-3`}><SkeletonBlock className="h-5 w-32" /><Rows count={4} /></div></div></div>;
    case "video": return <VideoPanel />;
    case "document": return <div className="min-w-0 space-y-3 p-3"><div className="flex flex-wrap justify-center gap-2"><SkeletonBlock className="h-9 w-20 rounded-lg" /><SkeletonBlock className="h-9 w-24 rounded-lg" /><SkeletonBlock className="h-9 w-20 rounded-lg" /></div><div className="mx-auto h-64 w-full max-w-md space-y-5 rounded-xl border border-white/10 bg-white/5 p-6 sm:h-80 sm:p-8"><Lines /><Lines /><Lines /></div></div>;
    case "image": return <SkeletonBlock className="aspect-video max-h-64 w-full max-w-lg rounded-xl" />;
    case "result": return <div className="space-y-5"><Stats count={4} /><div className={`${panel} space-y-4`}><SkeletonBlock className="h-6 w-40" /><Rows count={4} /></div></div>;
  }
}

export function ContentSkeleton({ kind, label, className = "" }: { kind: SkeletonKind; label: string; className?: string }) {
  return <Loading label={label} className={className}><Shape kind={kind} /></Loading>;
}

export function CatalogSkeleton({ kind }: { kind: "landing" | "courses" | "masterclasses" | "compact-masterclasses" | "blog" }) {
  if (kind === "landing") return <section className="bg-[#080D1D] text-white">
    <Loading label="Loading courses…" className="mx-auto max-w-7xl space-y-7 px-4 py-16 sm:px-8 sm:py-20">
      <div className="mx-auto max-w-xl space-y-4"><SkeletonBlock className="mx-auto h-8 w-40 rounded-full" /><SkeletonBlock className="mx-auto h-10 w-4/5" /><SkeletonBlock className="mx-auto h-4 w-2/3" /></div>
      <div className="mt-8"><CardGrid carousel /></div>
    </Loading>
  </section>;
  if (kind === "masterclasses" || kind === "compact-masterclasses") return <section className="border-y border-white/5 bg-[#080D1D] text-white">
    <Loading label="Loading masterclasses…" className="mx-auto max-w-7xl px-4 py-14 sm:px-8 sm:py-20">
      <div className="mb-9 space-y-4"><SkeletonBlock className="h-5 w-40" /><SkeletonBlock className="h-10 w-4/5 max-w-md" /><SkeletonBlock className="h-4 w-3/5 max-w-xl" /></div>
      {kind === "compact-masterclasses" ? <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] md:grid-cols-2">
        <SkeletonBlock className="aspect-video w-full rounded-none md:h-full md:min-h-64 md:aspect-auto" /><div className="space-y-4 p-5 sm:p-7"><SkeletonBlock className="h-6 w-32 rounded-full" /><Lines /><Lines short /><SkeletonBlock className="h-11 w-full rounded-xl" /></div>
      </div> : <CardGrid kind="masterclass" />}
    </Loading>
  </section>;
  return <Loading label={kind === "blog" ? "Loading articles…" : "Loading courses…"} className={kind === "blog" ? "mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12" : ""}>
    <div className="space-y-6"><Filters /><SkeletonBlock className="h-5 w-32" /><CardGrid kind={kind === "blog" ? "blog" : "course"} /></div>
  </Loading>;
}

export function BlogArticleSkeleton() {
  return <Loading label="Loading article…" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
    <div className="space-y-5"><SkeletonBlock className="h-4 w-36" /><SkeletonBlock className="h-10 w-4/5 max-w-2xl" /><SkeletonBlock className="h-5 w-2/3 max-w-lg" /><SkeletonBlock className="aspect-video max-h-[460px] w-full rounded-2xl" />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_250px]"><div className={`${panel} space-y-6`}><Lines /><Lines /><Lines /></div><div className={`${panel} space-y-4`}><SkeletonBlock className="h-5 w-32" /><Lines /><Lines short /></div></div>
    </div>
  </Loading>;
}

export function CheckoutSkeleton() {
  return <Loading label="Loading checkout…" className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
    <div className="space-y-6"><SkeletonBlock className="h-4 w-20" /><div className="space-y-3"><SkeletonBlock className="h-10 w-3/4 max-w-md" /><SkeletonBlock className="h-5 w-2/3 max-w-lg" /></div><CheckoutBody /></div>
  </Loading>;
}

export function AccountSkeleton({ kind = "profile", fullPage = false }: { kind?: "profile" | "security" | "payments" | "performance" | "receipt"; fullPage?: boolean }) {
  return <Loading label="Loading account…" className={fullPage ? "mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12" : ""}>
    {fullPage && <div className="mb-7 space-y-3 border-b border-white/10 pb-6"><SkeletonBlock className="h-10 w-48" /><SkeletonBlock className="h-5 w-3/4 max-w-sm" /></div>}
    <div className="grid min-w-0 gap-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:items-start">
      <div className={`${panel} grid gap-2 sm:grid-cols-2 lg:grid-cols-1`}>{Array.from({length:6},(_,i)=><SkeletonBlock key={i} className="h-11 rounded-xl"/>)}</div>
      <Shape kind={kind} />
    </div>
  </Loading>;
}

export function LearningPageSkeleton() {
  return <Loading label="Loading course…" className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
    <div className="space-y-5"><SkeletonBlock className="h-4 w-28" /><LearningBody /></div>
  </Loading>;
}
