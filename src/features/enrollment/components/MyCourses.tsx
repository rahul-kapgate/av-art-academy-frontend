"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { enrollmentApi } from "../api/enrollmentApi";
import type { AccessStatus, Enrollment, EnrollmentOrder, EnrollmentPage } from "../types";
import { checkoutHref, courseHref, formatDate, formatPaise, formatStatus, pendingPurchase } from "../utils/checkout";
import { LoadingState, Message, panelClass, primaryButton, secondaryButton, StatusBadge } from "./EnrollmentUI";

export default function MyCourses() {
  const { user, isInitializing, openAuth } = useAuth();
  return <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">My Courses</h1>
        <p className="text-slate-300">Manage your enrollments, payments and access.</p>
      </div>
      <Link href="/courses" className={secondaryButton}>Explore courses →</Link>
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
  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <label className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
        Access status
        <select value={status} onChange={event => { setStatus(event.target.value as AccessStatus | ""); setPage(1); }}
          className="rounded-xl border border-white/15 bg-[#10192f] px-4 py-2.5 text-white">
          <option value="">All enrollments</option>
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="expired">Expired</option>
          <option value="revoked">Revoked</option>
        </select>
      </label>
      <button type="button" className={secondaryButton} disabled={!current} onClick={() => setRevision(value => value + 1)}>Refresh</button>
    </div>
    {!current ? <LoadingState>Loading your courses…</LoadingState> : current.error ? <div className={`${panelClass} space-y-3`}>
      <Message type="error">{current.error}</Message>
      <button className={secondaryButton} onClick={() => setRevision(value => value + 1)}>Try again</button>
    </div> : data && <>
      {data.enrollments.length === 0 ? <div className={`${panelClass} space-y-4`}>
        <p className="text-slate-300">{status ? "No enrollments match this status." : "You have not enrolled in any courses yet."}</p>
        <Link href="/courses" className={primaryButton}>Browse courses</Link>
      </div> : <div className="grid gap-4">
        {data.enrollments.map(enrollment => <EnrollmentCard key={enrollment.id} enrollment={enrollment} />)}
      </div>}
      {data.pagination.totalPages > 1 && <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <button className={secondaryButton} disabled={page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page} of {data.pagination.totalPages}</span>
        <button className={secondaryButton} disabled={page >= data.pagination.totalPages} onClick={() => setPage(value => value + 1)}>Next</button>
      </div>}
    </>}
  </>;
}

function EnrollmentCard({ enrollment }: { enrollment: Enrollment }) {
  const order = enrollment.orders[0];
  const hasPendingPurchase = !!pendingPurchase(enrollment);
  const published = enrollment.course.status === "published";
  return <article className={`${panelClass} space-y-5`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 space-y-2">
        <h2 className="break-words text-xl font-bold text-white">{enrollment.course.title}</h2>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge value={enrollment.accessStatus} />
          <span className="text-xs text-slate-300">{enrollment.source === "manual" ? "Admin enrollment" : enrollment.source === "purchase" ? "Online enrollment" : "Free enrollment"}</span>
        </div>
        <p className="text-xs text-slate-400">Enrolled: {formatDate(enrollment.enrolledAt)} · Access: {enrollment.startsAt ? formatDate(enrollment.expiresAt) : "Not started"}</p>
      </div>
      {hasPendingPurchase && published ? <Link className={primaryButton} href={checkoutHref(enrollment.course.slug)}>Resume checkout</Link> :
        published ? <Link className={secondaryButton} href={courseHref(enrollment.course.slug)}>View course details</Link> : null}
    </div>
    {order && <OrderSummary order={order} />}
    {enrollment.orders.length > 1 && <details className="rounded-xl border border-white/10 p-4">
      <summary className="cursor-pointer text-sm font-semibold text-cyan-300">Previous orders ({enrollment.orders.length - 1})</summary>
      <div className="mt-4 space-y-4">{enrollment.orders.slice(1).map(previous => <OrderSummary key={previous.id} order={previous} />)}</div>
    </details>}
    {enrollment.source === "manual" && order && Number(order.outstandingPaise) > 0 &&
      <p className="text-sm text-slate-300">Contact the academy to record your next installment or offline payment.</p>}
    {enrollment.accessStatus !== "active" && !hasPendingPurchase &&
      <Link href="/contact" className="text-sm text-cyan-300 hover:underline">Contact support about access</Link>}
    {hasPendingPurchase && !published &&
      <Link href="/contact" className="text-sm text-cyan-300 hover:underline">Course unavailable. Contact support about your pending payment.</Link>}
  </article>;
}

function OrderSummary({ order }: { order: EnrollmentOrder }) {
  return <div className="space-y-4 rounded-xl border border-white/10 bg-[#080D1D] p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold">Payment summary</h3>
      <StatusBadge value={order.paymentStatus} />
    </div>
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {[
        { label: "Final price", value: order.finalAmountPaise },
        { label: "Paid (net)", value: order.paidPaise },
        { label: "Outstanding", value: order.outstandingPaise },
      ].map(item => <div key={item.label} className="rounded-lg border border-white/10 p-3">
        <dt className="text-xs text-slate-400">{item.label}</dt><dd className="mt-1 text-base font-semibold">{formatPaise(item.value)}</dd>
      </div>)}
    </dl>
    {order.couponCodeSnapshot && <p className="text-xs text-emerald-300">Coupon: {order.couponCodeSnapshot} · Saved {formatPaise(order.couponDiscountPaise)}</p>}
    {Number(order.refundedPaise) > 0 && <p className="text-sm text-slate-300">Refunded: {formatPaise(order.refundedPaise)}</p>}
    {Number(order.overpaidPaise) > 0 && <p className="text-sm text-slate-300">Overpaid: {formatPaise(order.overpaidPaise)}. Contact support.</p>}
    {order.installments.length > 0 && <div className="space-y-2">
      <h4 className="text-sm font-semibold">Installment schedule (IST)</h4>
      <div className="grid gap-2 sm:grid-cols-2">
        {order.installments.map(item => <div key={item.id} className="space-y-2 rounded-lg border border-white/10 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Installment {item.installmentNumber}</p>
            <StatusBadge value={item.overdue ? "overdue" : item.status} />
          </div>
          <p className="text-sm text-slate-300">Due {formatDate(item.dueDate)}</p>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <div><dt className="text-xs text-slate-400">Amount</dt><dd>{formatPaise(item.amountPaise)}</dd></div>
            <div><dt className="text-xs text-slate-400">Remaining</dt><dd>{formatPaise(item.outstandingPaise)}</dd></div>
          </dl>
        </div>)}
      </div>
    </div>}
    <p className="break-all text-xs text-slate-400">Order: {order.id} · {formatStatus(order.collectionMode)}</p>
  </div>;
}
