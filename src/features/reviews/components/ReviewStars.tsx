import { Star } from "lucide-react";

/** Use exact fractional fill for average ratings; do not round the displayed stars. */
export default function ReviewStars({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className="inline-flex shrink-0 items-center gap-1"
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} aria-hidden="true" className="relative inline-flex">
          <Star size={size} strokeWidth={1.6} className="text-slate-600" />
          <span
            className="absolute inset-y-0 left-0 overflow-hidden text-amber-400"
            style={{ width: `${Math.max(0, Math.min(1, rating - star + 1)) * 100}%` }}
          >
            <Star size={size} strokeWidth={1.6} className="shrink-0 fill-current" />
          </span>
        </span>
      ))}
    </span>
  );
}
