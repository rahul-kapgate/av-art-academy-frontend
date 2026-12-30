import { CalendarDays, Clock, Video } from "lucide-react";
import type { Session } from "./catalog";

const date = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium",
});
const time = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true,
});
const money = new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export function formatSessionDate(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "To be announced" : date.format(d);
}

export function formatSessionTime(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "To be announced" : `${time.format(d)} IST`;
}

export function formatSessionDateTime(value: string) {
  return `${formatSessionDate(value)}, ${formatSessionTime(value)}`;
}

export function durationLabel(startsAt: string, endsAt: string) {
  const minutes = Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / 60000);
  if (!Number.isFinite(minutes) || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours ? `${hours} hr` : "", rest ? `${rest} min` : ""].filter(Boolean).join(" ");
}

export function RegistrationStatus({ open }: { open: boolean }) {
  return <span className={`inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${open ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/5 text-slate-300"}`}>
    <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
    {open ? "Registration open" : "Registration closed"}
  </span>;
}

export function MasterclassImage({ image, title, featured = false, banner = false }: { image: string | null; title: string; featured?: boolean; banner?: boolean }) {
  return (
    <div className={`relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#0b1428] ${featured ? "md:h-full md:min-h-64 md:aspect-auto" : ""} ${banner ? "rounded-2xl border border-white/10" : ""}`}>
      {image ? (
        /* Existing ImageKit URLs are managed by the backend. Preserve the complete artwork instead of cropping text. */
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={image} alt={title} loading={banner ? "eager" : "lazy"} decoding="async" className={`absolute inset-0 h-full w-full ${banner || featured ? "object-contain" : "object-cover"}`} />
      ) : (
        <div className="flex flex-col items-center gap-3 text-cyan-300/70"><Video aria-hidden="true" className="size-12" /><span className="text-sm">Live masterclass</span></div>
      )}
    </div>
  );
}

export function MasterclassPrice({ pricing, large = false }: { pricing: Session["pricing"]; large?: boolean }) {
  const sale = !pricing.isFree && pricing.salePriceAmount !== null && pricing.salePriceAmount >= 0 && pricing.salePriceAmount < pricing.priceAmount;
  const price = pricing.isFree ? "Free" : money.format(sale ? pricing.salePriceAmount! : pricing.priceAmount);
  return <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
    <strong className={`font-extrabold tracking-tight text-white ${large ? "text-3xl sm:text-4xl" : "text-2xl"}`}>{price}</strong>
    {sale && <span className="text-sm text-slate-400 line-through">{money.format(pricing.priceAmount)}</span>}
  </div>;
}

export function SessionFacts({ item, compact = false }: { item: Session; compact?: boolean }) {
  const duration = durationLabel(item.startsAt, item.endsAt);
  return <div className={`flex flex-wrap gap-x-4 gap-y-2 ${compact ? "text-xs" : "text-sm"} text-cyan-300`}>
    <span className="flex items-center gap-2"><CalendarDays aria-hidden="true" className="size-4 shrink-0" />{formatSessionDate(item.startsAt)} · {formatSessionTime(item.startsAt)}</span>
    {duration && <span className="flex items-center gap-2 text-slate-300"><Clock aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />{duration}</span>}
  </div>;
}
