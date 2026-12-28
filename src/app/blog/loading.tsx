export default function Loading() {
  return <div className="mx-auto max-w-7xl px-4 py-12 sm:px-8" role="status" aria-label="Loading blog">
    <div className="mb-8 h-10 w-48 animate-pulse rounded-lg bg-white/10" />
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i => <div key={i} className="h-80 animate-pulse rounded-2xl bg-white/5" />)}</div>
  </div>;
}
