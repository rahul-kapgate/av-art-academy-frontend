"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BookOpen, CalendarDays, Clock, LockKeyhole, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import MySessions from "./MySessions";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { enrollmentApi } from "../api/enrollmentApi";
import type { AccessStatus, Enrollment, EnrollmentPage } from "../types";
import { checkoutHref, learningHref, formatDate, pendingPurchase } from "../utils/checkout";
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
    </div> : <><MySessions key={"sessions-"+user.id}/><StudentEnrollments key={user.id} /></>}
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
        <div className="grid w-full grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
  </div>;
}

function EnrollmentCard({ enrollment }: { enrollment: Enrollment }) {
  const { accessStatus, course, enrolledAt, startsAt, expiresAt } = enrollment;
  const published = course.status === "published";
  const active = accessStatus === "active";
  const canResumeCheckout = published && !!pendingPurchase(enrollment);

  const action = !published
    ? { href: "/contact", label: "Contact Support", primary: false }
    : active
      ? { href: learningHref(course.slug), label: "Access Course", primary: true }
      : canResumeCheckout
        ? { href: checkoutHref(course.slug), label: "Complete Enrollment", primary: true }
        : { href: "/contact", label: "Contact Support", primary: false };

  const accessLabel = accessStatus === "pending"
    ? "Enrollment incomplete"
    : accessStatus === "revoked"
      ? "Course access revoked"
      : accessStatus === "expired"
        ? expiresAt ? `Expired on ${formatDate(expiresAt)}` : "Course access expired"
        : !startsAt
          ? "Access not started"
          : expiresAt ? `Access until ${formatDate(expiresAt)}` : "Lifetime access";
  const AccessIcon = accessStatus === "revoked" ? LockKeyhole : Clock;
  const accessColor = accessStatus === "expired" || accessStatus === "revoked"
    ? "text-red-300"
    : "text-slate-300";

  return <article className="group/card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#10192f] shadow-lg shadow-black/10 transition-colors hover:border-cyan-400/30">
    <div className="relative">
      <CourseThumbnail key={course.thumbnailUrl ?? ""} thumbnailUrl={course.thumbnailUrl} title={course.title} />
      <div className="absolute left-3 top-3 rounded-full border border-white/10 bg-[#080d1d] shadow-sm">
        {accessStatus === "revoked"
          ? <span className="inline-flex rounded-full bg-slate-400/10 px-3 py-1 text-xs font-semibold text-slate-300">Revoked</span>
          : <StatusBadge value={accessStatus} />}
      </div>
    </div>
    <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
      <h2 className="break-words text-lg font-semibold leading-snug tracking-tight text-white">{course.title}</h2>
      <div className="space-y-2 text-sm">
        <p className="flex items-center gap-2 text-slate-300">
          <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-cyan-300" />
          {accessStatus === "pending" ? "Requested" : "Enrolled"} {formatDate(enrolledAt)}
        </p>
        <p className={`flex items-center gap-2 ${accessColor}`}>
          <AccessIcon aria-hidden="true" className={`size-4 shrink-0 ${accessStatus === "expired" || accessStatus === "revoked" ? "text-red-300" : "text-cyan-300"}`} />
          {accessLabel}
        </p>
        {!published && <p className="text-xs text-slate-400">Course currently unavailable.</p>}
      </div>
      <Link className={`${action.primary ? primaryButton : secondaryButton} mt-auto min-h-12 w-full gap-2`} href={action.href}>
        {action.label}
        {action.primary && <ArrowRight aria-hidden="true" className="size-4" />}
      </Link>
    </div>
  </article>;
}
