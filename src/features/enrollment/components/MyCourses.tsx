"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, CalendarDays, ChevronDown, Clock, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { enrollmentApi } from "../api/enrollmentApi";
import type { AccessStatus, Enrollment, EnrollmentOrder, EnrollmentPage } from "../types";
import { checkoutHref, courseHref, formatDate, formatPaise, formatStatus, pendingPurchase } from "../utils/checkout";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton, StatusBadge } from "./EnrollmentUI";

export default function MyCourses() {
  const { user, isInitializing, openAuth } = useAuth();
  return <section className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My <span className="text-cyan-300">Courses</span></h1>
        <p className="text-slate-300">Your enrolled courses and access details.</p>
      </div>
      <Link href="/courses" className={`${secondaryButton} gap-2`}>Explore courses <ArrowRight aria-hidden="true" className="size-4" /></Link>
    </header>
    {isInitializing ? <LoadingState /> : !user?.id ? <div className={`${panelClass} space-y-4`}>
      <h2 className="text-lg font-semibold">Sign in to view your courses</h2>
      <button className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
    </div> : <StudentEnrollments key={user.id} />}
  </section>;
}

type Loaded = { request: string; data?: EnrollmentPage; error?: string };

function StudentEnrollments() {
  const [status, setStatus] = useState<AccessStatus | "">("");
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const request = `${page}:${status}:${revision}`;
  const current = loaded?.request === request ? loaded : null;

  useEffect(() => {
    const controller = new AbortController();
    enrollmentApi.list(page, status || undefined, controller.signal).then(
      data => {
        if (!controller.signal.aborted) setLoaded({ request, data });
      },
      error => {
        if (!controller.signal.aborted) setLoaded({ request, error: getApiErrorMessage(error) });
      },
    );
    return () => controller.abort();
  }, [request, page, status]);

  const data = current?.data;
  const filters: { value: AccessStatus | ""; label: string }[] = [
    { value: "", label: "All courses" },
    { value: "active", label: "Active" },
    { value: "pending", label: "Pending" },
    { value: "expired", label: "Expired" },
    { value: "revoked", label: "Revoked" },
  ];

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div role="group" aria-label="Filter courses by access status" className="flex flex-wrap gap-2">
        {filters.map(filter => <button
          key={filter.value}
          type="button"
          aria-pressed={status === filter.value}
          onClick={() => { setStatus(filter.value); setPage(1); }}
          className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${status === filter.value ? "border-cyan-400/35 bg-cyan-400/10 text-cyan-300" : "border-white/10 bg-[#10192f] text-slate-300 hover:border-white/25 hover:text-white"}`}
        >{filter.label}</button>)}
      </div>
      <button type="button" className={`${secondaryButton} gap-2`} disabled={!current} onClick={() => setRevision(value => value + 1)}>
        <RefreshCw aria-hidden="true" className="size-4" /> Refresh
      </button>
    </div>
    {!current ? <div role="status" className="space-y-4">
      <span className="sr-only">Loading your courses…</span>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden="true">
        {[0, 1, 2].map(item => <div key={item} className="overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] motion-safe:animate-pulse">
          <div className="aspect-video bg-white/5" />
          <div className="space-y-4 p-5">
            <div className="h-5 w-4/5 rounded bg-white/10" />
            <div className="h-3 w-2/3 rounded bg-white/5" />
            <div className="h-11 rounded-xl bg-white/5" />
          </div>
        </div>)}
      </div>
    </div> : current.error ? <div className={`${panelClass} space-y-3`}>
      <Message type="error">{current.error}</Message>
      <button className={secondaryButton} onClick={() => setRevision(value => value + 1)}>Try again</button>
    </div> : data && <>
      {data.enrollments.length === 0 ? <div className={`${panelClass} flex flex-col items-center gap-4 py-12 text-center`}>
        <div className="flex size-16 items-center justify-center rounded-2xl border border-cyan-400/20 bg-cyan-400/10 text-cyan-300">
          <BookOpen aria-hidden="true" className="size-8" />
        </div>
        <h2 className="text-xl font-semibold">{status ? "No matching courses" : "No courses yet"}</h2>
        <p className="text-sm text-slate-300">{status ? "No enrollments match this access status." : "Browse courses to find your next learning opportunity."}</p>
        {status ? <button type="button" className={secondaryButton} onClick={() => { setStatus(""); setPage(1); }}>Show all courses</button> :
          <Link href="/courses" className={primaryButton}>Browse courses</Link>}
      </div> : <>
        <p className="text-sm text-slate-400">{data.pagination.total} {data.pagination.total === 1 ? "course" : "courses"}{status ? " matching" : " enrolled"}</p>
        <div className={`mx-auto grid w-full items-start gap-5 ${data.enrollments.length === 1 ? "max-w-md grid-cols-1" : data.enrollments.length === 2 ? "max-w-4xl grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
          {data.enrollments.map(enrollment => <EnrollmentCard key={enrollment.id} enrollment={enrollment} />)}
        </div>
      </>}
      {data.pagination.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <button className={secondaryButton} disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page} of {data.pagination.totalPages}</span>
        <button className={secondaryButton} disabled={page >= data.pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next</button>
      </div>}
    </>}
  </>;
}

function CourseThumbnail({ thumbnailUrl, title }: { thumbnailUrl: string | null; title: string }) {
  const [failed, setFailed] = useState(false);
  return <div className="relative aspect-video overflow-hidden bg-[#0a1434]">
    {thumbnailUrl && !failed ? <Image
      src={thumbnailUrl}
      alt={title}
      fill
      unoptimized
      loading="lazy"
      onError={() => setFailed(true)}
      className="object-cover transition-transform duration-500 motion-safe:group-hover/card:scale-105"
    /> : <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#172554] via-[#101a34] to-[#12445b]">
      <BookOpen aria-hidden="true" className="size-14 text-cyan-200/60" />
    </div>}
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/45 to-transparent" />
  </div>;
}

function EnrollmentCard({ enrollment }: { enrollment: Enrollment }) {
  const order = enrollment.orders[0];
  const hasPendingPurchase = !!pendingPurchase(enrollment);
  const published = enrollment.course.status === "published";
  const active = enrollment.accessStatus === "active";
  const source = enrollment.source === "manual" ? "Admin enrollment" : enrollment.source === "purchase" ? "Online enrollment" : "Free enrollment";

  return <article className="group/card min-w-0 overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] shadow-lg shadow-black/10 transition-colors hover:border-cyan-400/30">
    <div className="relative">
      <CourseThumbnail key={enrollment.course.thumbnailUrl ?? ""} thumbnailUrl={enrollment.course.thumbnailUrl} title={enrollment.course.title} />
      <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-[#080d1d]/95 shadow-sm">
        <StatusBadge value={enrollment.accessStatus} />
      </div>
    </div>
    <div className="space-y-5 p-4 sm:p-5">
      <div className="space-y-3">
        <h2 className="break-words text-lg font-semibold leading-snug tracking-tight text-white">{enrollment.course.title}</h2>
        <p className="text-xs text-slate-400">{source}</p>
        <div className="space-y-2 text-xs text-slate-300">
          <p className="flex items-center gap-2"><CalendarDays aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />
            Enrolled {formatDate(enrollment.enrolledAt)}
          </p>
          <p className="flex items-center gap-2"><Clock aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />
            Access: {enrollment.startsAt ? (enrollment.expiresAt ? `Until ${formatDate(enrollment.expiresAt)}` : "Lifetime") : "Not started"}
          </p>
        </div>
      </div>

      {hasPendingPurchase && published ? <Link className={`${primaryButton} w-full gap-2`} href={checkoutHref(enrollment.course.slug)}>Resume checkout <ArrowRight aria-hidden="true" className="size-4" /></Link> :
        published ? <Link className={`${active ? primaryButton : secondaryButton} w-full gap-2`} href={courseHref(enrollment.course.slug)}>View course details <ArrowRight aria-hidden="true" className="size-4" /></Link> : null}

      {order && <details className="group/payment overflow-hidden rounded-xl border border-white/10 bg-[#080D1D]">
        <summary className="flex cursor-pointer list-none items-center gap-2 p-3 focus-visible:outline-2 focus-visible:outline-cyan-400 [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 text-sm font-semibold">Payment details</span>
          <StatusBadge value={order.paymentStatus} />
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-slate-400 transition-transform group-open/payment:rotate-180" />
        </summary>
        <div className="space-y-3 border-t border-white/10 p-3">
          <OrderSummary order={order} />
          {enrollment.orders.length > 1 && <details className="rounded-lg border border-white/10 p-3">
            <summary className="cursor-pointer text-sm font-semibold text-cyan-300">Previous orders ({enrollment.orders.length - 1})</summary>
            <div className="mt-3 space-y-3">{enrollment.orders.slice(1).map(previous => <OrderSummary key={previous.id} order={previous} />)}</div>
          </details>}
        </div>
      </details>}
      {order && Number(order.outstandingPaise) > 0 && <p className="rounded-lg border border-amber-400/15 bg-amber-400/5 px-3 py-2.5 text-xs leading-relaxed text-amber-200">
        Outstanding: {formatPaise(order.outstandingPaise)}
        {enrollment.source === "manual" && <> · Contact the academy to record your next installment or offline payment.</>}
      </p>}
      {!active && !hasPendingPurchase && <Link href="/contact" className="block text-sm text-cyan-300 hover:underline">Contact support about access</Link>}
      {!published && (hasPendingPurchase || active) && <Link href="/contact" className="block text-sm text-cyan-300 hover:underline">
        {hasPendingPurchase ? "Course unavailable. Contact support about your pending payment." : "Course unavailable. Contact support."}
      </Link>}
    </div>
  </article>;
}

function OrderSummary({ order }: { order: EnrollmentOrder }) {
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Payment summary</h3>
      <StatusBadge value={order.paymentStatus} />
    </div>
    <dl className="space-y-2">
      {[
        { label: "Final price", value: order.finalAmountPaise },
        { label: "Paid (net)", value: order.paidPaise },
        { label: "Outstanding", value: order.outstandingPaise },
      ].map(item => <div key={item.label} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 rounded-lg border border-white/10 p-2.5">
        <dt className="text-xs text-slate-400">{item.label}</dt><dd className="break-all text-sm font-semibold tabular-nums">{formatPaise(item.value)}</dd>
      </div>)}
    </dl>
    {order.couponCodeSnapshot && <p className="text-xs text-emerald-300">Coupon: {order.couponCodeSnapshot} · Saved {formatPaise(order.couponDiscountPaise)}</p>}
    {Number(order.refundedPaise) > 0 && <p className="text-sm text-slate-300">Refunded: {formatPaise(order.refundedPaise)}</p>}
    {Number(order.overpaidPaise) > 0 && <p className="text-sm text-slate-300">Overpaid: {formatPaise(order.overpaidPaise)}. Contact support.</p>}
    {order.installments.length > 0 && <div className="space-y-2">
      <h4 className="text-sm font-semibold">Installment schedule (IST)</h4>
      <div className="grid gap-2">
        {order.installments.map(item => <div key={item.id} className="space-y-2 rounded-lg border border-white/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Installment {item.installmentNumber}</p>
            <StatusBadge value={item.overdue ? "overdue" : item.status} />
          </div>
          <p className="text-sm text-slate-300">Due {formatDate(item.dueDate)}</p>
          <dl className="grid grid-cols-2 gap-2 break-words text-xs">
            <div><dt className="text-xs text-slate-400">Amount</dt><dd>{formatPaise(item.amountPaise)}</dd></div>
            <div><dt className="text-xs text-slate-400">Remaining</dt><dd>{formatPaise(item.outstandingPaise)}</dd></div>
          </dl>
        </div>)}
      </div>
    </div>}
    <p className="break-all text-xs text-slate-400">Order: {order.id} · {formatStatus(order.collectionMode)}</p>
  </div>;
}
