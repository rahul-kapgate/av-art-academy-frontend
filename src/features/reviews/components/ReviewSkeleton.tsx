export default function ReviewSkeleton({home=false}:{home?:boolean}){
  return <div role="status" aria-label="Loading reviews" className={home?"mx-auto max-w-6xl space-y-6 px-4 py-12 sm:px-6":"space-y-4 rounded-2xl border border-white/10 bg-[#101A34] p-5 sm:p-7"}>
    <div className="h-7 w-48 animate-pulse rounded bg-white/10" />
    <div className={home?"grid gap-4 sm:grid-cols-2 lg:grid-cols-3":"space-y-3"}>
      {Array.from({length:home?3:2},(_,i)=><div key={i} className="space-y-3 rounded-xl border border-white/10 p-4"><div className="h-4 w-24 animate-pulse rounded bg-white/10"/><div className="h-4 w-full animate-pulse rounded bg-white/10"/><div className="h-4 w-3/4 animate-pulse rounded bg-white/10"/></div>)}
    </div>
  </div>;
}
