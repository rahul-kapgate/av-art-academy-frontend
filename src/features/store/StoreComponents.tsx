import Image from "next/image";
import { Package } from "lucide-react";
import { SkeletonBlock } from "@/src/components/ui/loading-skeletons";
import { BuyButton } from "./BuyButton";
import { safeExternalUrl, type Product } from "./model";

export function ProductCard({ product }: { product: Product }) {
  return <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] transition-colors hover:border-cyan-400/30">
    <div className="relative aspect-square overflow-hidden bg-[#0a1324]">
      {safeExternalUrl(product.imageUrl) ? <Image src={product.imageUrl} alt={product.name} width={800} height={800} unoptimized
        className="h-full w-full object-contain p-2" sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"/> :
        <div className="flex h-full items-center justify-center"><Package className="size-12 text-slate-500" aria-hidden="true"/></div>}
    </div>
    <div className="flex min-w-0 flex-1 flex-col gap-3 p-3 sm:p-5">
      <span className="w-fit max-w-full break-words rounded-md bg-cyan-400/10 px-2 py-1 text-xs font-semibold text-cyan-300">{product.platform}</span>
      <h3 className="break-words font-bold leading-snug text-white sm:text-lg">{product.name}</h3>
      <p className="text-xs leading-relaxed text-slate-400">{product.categoryName}</p>
      {product.description && <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">{product.description}</p>}
      <div className="mt-auto pt-2"><BuyButton id={product.id} platform={product.platform}/></div>
    </div>
  </article>;
}
export function ProductGrid({ products }: { products: Product[] }) {
  return <div className="grid grid-cols-1 items-stretch gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
    {products.map(product => <ProductCard key={product.id} product={product}/>)}
  </div>;
}
export function StoreDisclosure() {
  return <p className="text-xs leading-6 text-slate-400">We may earn a commission from qualifying purchases through affiliate links. Purchases, prices, delivery and returns are handled by the external seller.</p>;
}
export function StoreSkeleton({ compact = false }: { compact?: boolean }) {
  return <div role="status" aria-busy="true" className="mx-auto max-w-7xl px-4 py-8 sm:px-8">
    <span className="sr-only">Loading art supplies…</span>
    <div aria-hidden="true" className="space-y-5 motion-safe:animate-pulse">
      {!compact && <><SkeletonBlock className="h-12 w-full sm:w-1/2"/><div className="flex flex-wrap gap-2">{[0,1,2,3].map(i => <SkeletonBlock key={i} className="h-9 w-28 rounded-xl"/>)}</div></>}
      {compact && <SkeletonBlock className="h-8 w-64 max-w-full"/>}
      <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {[0,1,2,3].map(i => <div key={i} className={`overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] ${i === 1 ? "hidden min-[420px]:block" : i === 2 ? "hidden md:block" : i === 3 ? "hidden xl:block" : ""}`}><SkeletonBlock className="aspect-square w-full rounded-none"/><div className="space-y-3 p-4"><SkeletonBlock className="h-5 w-20"/><SkeletonBlock className="h-5 w-full"/><SkeletonBlock className="h-3 w-3/4"/><SkeletonBlock className="h-12 w-full rounded-xl"/></div></div>)}
      </div>
    </div>
  </div>;
}
