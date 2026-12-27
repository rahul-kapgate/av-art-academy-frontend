"use client";

import Image from "next/image";
import Link from "next/link";
import { BookOpen, CalendarDays, CheckCircle2, Clock, Globe, MessageCircle, ShieldCheck } from "lucide-react";
import type { CourseDetails } from "../types";
import { useCoursePageEnrollment } from "./CourseEnrollmentProvider";
import CourseEnrollmentAction from "./CourseEnrollmentAction";
import { formatDate } from "@/src/features/enrollment/utils/checkout";
import { StatusBadge, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

function formatDuration(minutes: number | null) {
  if (!minutes || minutes <= 0) return null;
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  return hours ? `${hours}h${rest ? ` ${rest}m` : ""}` : `${rest} min`;
}

function formatAccess(access: CourseDetails["access"]) {
  if (access.type === "lifetime") return "Lifetime";
  if (access.type === "duration" && access.durationDays) return `${access.durationDays} days`;
  if (access.endAt) return `Until ${formatDate(access.endAt)}`;
  return "As per course terms";
}

function whatsappHref(contact: string | null | undefined, title: string) {
  if (!contact) return null;
  // Only accept an international phone number, not a user-supplied URL.
  const number = contact.trim().replace(/[\s()-]/g, "").replace(/^\+/, "");
  if (!/^[1-9]\d{7,14}$/.test(number)) return null;
  return `https://wa.me/${number}?text=${encodeURIComponent(`Hi AV Art Academy, I need help with my course: ${title}.`)}`;
}

export default function CourseInfoCard({ course }: { course: CourseDetails }) {
  const { result } = useCoursePageEnrollment();
  const enrollment = result.status === "success" ? result.enrollment : null;
  const showPrice = result.status === "guest" || (result.status === "success" && !enrollment);
  const active = enrollment?.accessStatus === "active" && enrollment.course.status === "published";
  const { isFree, priceAmount, salePriceAmount, currency } = course.pricing;
  const hasDiscount = !isFree && priceAmount > 0 && salePriceAmount !== null && salePriceAmount >= 0 && salePriceAmount < priceAmount;
  const finalPrice = hasDiscount ? salePriceAmount! : priceAmount;
  const money = (amount: number) => new Intl.NumberFormat("en-IN", {style:"currency",currency,maximumFractionDigits:2,minimumFractionDigits:0}).format(amount);
  const image = course.media.bannerPath || course.media.thumbnailPath;
  const support = active ? whatsappHref(enrollment.whatsappContact, course.title) : null;
  const duration = formatDuration(course.estimatedDurationMinutes);
  const info = [
    { icon: Globe, label:"Language", value:course.language },
    { icon: Clock, label:"Duration", value:duration },
    { icon: BookOpen, label:"Level", value:course.level },
    { icon: CalendarDays, label:"Access", value: enrollment
      ? (active ? (enrollment.expiresAt ? `Until ${formatDate(enrollment.expiresAt)}` : "Lifetime") : null)
      : showPrice ? formatAccess(course.access) : null },
    { icon: ShieldCheck, label:"Certificate", value:course.certificateAvailable ? "Available" : null },
    { icon: CalendarDays, label:"Live classes", value:course.liveClassesAvailable ? "Available" : null },
  ].filter(item => item.value);

  return <div className="space-y-4">
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#101A34] shadow-xl shadow-black/20">
      <div className="relative aspect-[16/10] overflow-hidden bg-[#10194F]">
        {image ? <Image src={image} alt={course.title} fill unoptimized className="object-cover" sizes="(max-width: 1023px) 100vw, 380px" />
          : <div className="flex h-full flex-col items-center justify-center gap-4 p-5 text-center">
            <Image src="/logo.jpeg" alt="AV Art Academy" width={64} height={64} className="rounded-xl" />
            <p className="text-lg font-bold text-white">{course.title}</p>
          </div>}
        {showPrice && (isFree || hasDiscount) && <span className="absolute left-3 top-3 rounded-full bg-cyan-400 px-3 py-1.5 text-xs font-bold text-slate-950">
          {isFree ? "Free course" : `${Math.round((priceAmount-finalPrice)/priceAmount*100)}% OFF`}
        </span>}
      </div>
      <div className="p-5 sm:p-6">
        {showPrice && <div className="mb-5">
          <p className="text-xs font-medium text-slate-400">Course price</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-white">{isFree ? "Free" : money(finalPrice)}</span>
            {hasDiscount && <span className="text-slate-400 line-through">{money(priceAmount)}</span>}
          </div>
          {hasDiscount && <p className="mt-2 text-xs font-semibold text-emerald-400">Save {money(priceAmount-finalPrice)}</p>}
        </div>}
        {enrollment && <div className="mb-5">
          <div className="flex flex-wrap items-center gap-2">
            {active && <CheckCircle2 className="size-5 shrink-0 text-emerald-400" aria-hidden="true" />}
            <h2 className="text-lg font-bold text-white">{active ? "You're enrolled!" : enrollment.accessStatus === "expired" ? "Access expired" : enrollment.accessStatus === "revoked" ? "Access revoked" : enrollment.accessStatus === "pending" ? "Enrollment pending" : "Course unavailable"}</h2>
            <StatusBadge value={active ? "active" : enrollment.accessStatus === "active" ? "unavailable" : enrollment.accessStatus} />
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-300">{active
            ? "Your enrollment is active. Start learning whenever you are ready."
            : "Check your enrollment for payment or access details."}</p>
          {active && <dl className="mt-4 space-y-2 rounded-xl bg-[#080D1D]/60 p-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-slate-400">Enrolled on</dt><dd className="text-right text-slate-100">{formatDate(enrollment.enrolledAt)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-slate-400">Valid until</dt><dd className="text-right font-medium text-slate-100">{enrollment.expiresAt ? formatDate(enrollment.expiresAt) : "Lifetime"}</dd></div>
          </dl>}
        </div>}
        <CourseEnrollmentAction courseId={course.id} slug={course.slug} isFree={isFree} />
        {info.length > 0 && <div className="mt-6 border-t border-white/10 pt-5">
          <h2 className="text-sm font-bold text-white">Course information</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {info.map(({icon:Icon,label,value}) => <div key={label} className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-2 text-slate-400"><Icon className="size-4 shrink-0 text-cyan-300" aria-hidden="true" />{label}</dt>
              <dd className="text-right font-medium text-slate-200">{value}</dd>
            </div>)}
          </dl>
        </div>}
        {!active && <Link href="/contact" className={`${secondaryButton} mt-5 w-full`}>Contact support</Link>}
      </div>
    </section>
    {support && <section className="rounded-2xl border border-emerald-400/20 bg-[#101A34] p-5">
      <h2 className="flex items-center gap-2 text-base font-bold text-white"><MessageCircle className="size-5 text-emerald-400" aria-hidden="true" /> Course support</h2>
      <p className="mt-2 text-sm leading-6 text-slate-300">Need help with your course? Connect with our team.</p>
      <a href={support} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400">
        <MessageCircle className="size-4" aria-hidden="true"/> Contact on WhatsApp
      </a>
    </section>}
    {active && !support && <Link href="/contact" className={`${secondaryButton} w-full`}>Contact support</Link>}
  </div>;
}
