"use client";

import { LearningPageSkeleton } from "@/src/components/ui/loading-skeletons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen, CalendarDays, CalendarClock, ClipboardList, FileQuestion, FolderOpen, Menu, PlayCircle, X } from "lucide-react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { formatDate, learningHref } from "@/src/features/enrollment/utils/checkout";
import { LoadingState, Message, primaryButton, secondaryButton, StatusBadge } from "@/src/features/enrollment/components/EnrollmentUI";
import { learningApi } from "../api/learningApi";
import type { LearningCourse } from "../types";
import { parseLearningPath, selectLearningModule } from "../route";
import ResourcesSection from "./ResourcesSection";
import MockTestsSection from "../mock-tests/MockTestsSection";
import PyqTestsSection from "../pyq-tests/PyqTestsSection";
import VideoLessonsSection from "../video-lessons/VideoLessonsSection";
import Assessments from "./Assessments";
import LiveTestsSection from "../live-tests/LiveTestsSection";

const icons = {
  assessments: ClipboardList, resources: FolderOpen, "mock-tests": ClipboardList, "pyq-tests": FileQuestion,
  "video-lessons": PlayCircle, "live-tests": CalendarClock,
};

export default function LearningDashboard() {
  const pathname = usePathname();
  const route = parseLearningPath(pathname);
  const { user, isInitializing, openAuth } = useAuth();
  if (isInitializing) return <LearningPageSkeleton />;
  if (!user?.id) return <div className="mx-auto max-w-lg space-y-4 p-6">
    <h1 className="text-xl font-bold">Sign in to access your course</h1>
    <button className={primaryButton} onClick={() => openAuth("login")}>Sign in</button>
    <Link className="block text-sm text-cyan-300" href="/my-courses">Back to My Courses</Link>
  </div>;
  if (!route) return <div className="mx-auto max-w-lg space-y-4 p-6">
    <Message type="error">Course page unavailable.</Message>
    <Link className={secondaryButton} href="/my-courses">Back to My Courses</Link>
  </div>;
  const { slug, moduleSlug } = route;
  return <EnrolledDashboard key={JSON.stringify([user.id, slug, moduleSlug ?? null])} slug={slug} moduleSlug={moduleSlug} />;
}

function EnrolledDashboard({ slug, moduleSlug }: { slug: string; moduleSlug?: string }) {
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState<{ revision: number; data?: LearningCourse; error?: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    learningApi.getCourse(slug, controller.signal).then(
      data => { if (!controller.signal.aborted) setLoaded({ revision, data }); },
      error => { if (!controller.signal.aborted) setLoaded({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [slug, revision]);

  const current = loaded?.revision === revision ? loaded : null;
  const data = current?.data;
  const selected = selectLearningModule(data?.modules ?? [], moduleSlug);
  const navigation = <nav aria-label="Course modules" className="space-y-2">
    {data?.modules.map(module => {
      const Icon = icons[module.slug as keyof typeof icons] || BookOpen;
      const active = module.slug === selected?.slug;
      const href = `${learningHref(slug)}/${encodeURIComponent(module.slug)}`;
      return <Link key={module.moduleId} href={href} prefetch={false}
        onNavigate={event => {
          // In-course tabs share one client workspace. Update history directly
          // instead of requesting another possibly stale catch-all RSC payload.
          // Next's native history integration updates usePathname, including
          // browser Back/Forward. Modified clicks retain normal Link behavior.
          event.preventDefault();
          dialog.current?.close();
          if (window.location.pathname !== href) window.history.pushState(null, "", href);
        }} aria-current={active ? "page" : undefined}
        className={`flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-cyan-400/10 text-cyan-300" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
        <Icon className="size-5 shrink-0" aria-hidden="true" /> {module.name}
      </Link>;
    })}
  </nav>;

  return <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
    <Link href="/my-courses" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-cyan-300 hover:underline"><ArrowLeft className="size-4" aria-hidden="true" /> My Courses</Link>
    {!current ? <LoadingState kind="learning">Checking course access…</LoadingState> : current.error || !data ? <div className="max-w-xl space-y-4">
      <Message type="error">{current.error || "Course access unavailable."}</Message>
      <div className="flex flex-wrap gap-2">
        <button className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Retry</button>
        <Link href="/contact" className={secondaryButton}>Contact Support</Link>
      </div>
    </div> : <>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#10192f] p-4 sm:p-6">
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-bold leading-snug sm:text-2xl">{data.course.title}</h1>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-300"><CalendarDays className="size-4 text-cyan-300" aria-hidden="true" /> {data.enrollment.expiresAt ? `Access until ${formatDate(data.enrollment.expiresAt)}` : "Lifetime access"}</p>
        </div>
        <StatusBadge value="active" />
      </header>
      <button type="button" className={`${secondaryButton} mb-4 gap-2 lg:hidden`} onClick={() => dialog.current?.showModal()}><Menu className="size-5" aria-hidden="true" /> Course modules</button>
      <dialog ref={dialog} aria-label="Course modules" className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[85vw] border-r border-white/10 bg-[#10192f] p-4 text-white backdrop:bg-black/70 lg:hidden"
        onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="mb-4 flex items-center justify-between"><h2 className="font-semibold">Course modules</h2><button aria-label="Close menu" className={secondaryButton} onClick={() => dialog.current?.close()}><X className="size-5" /></button></div>
        {navigation}
      </dialog>
      <div className="grid items-start gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden rounded-2xl border border-white/10 bg-[#10192f] p-3 lg:block">{navigation}</aside>
        <div className="min-w-0">
          {!selected ? <div className="rounded-2xl border border-white/10 bg-[#10192f] p-6"><h2 className="font-semibold">{moduleSlug ? "Module not available" : "No modules available yet"}</h2><p className="mt-2 text-sm text-slate-400">Only modules enabled for this course can be accessed.</p></div>
            : selected.slug === "resources" ? <ResourcesSection key={data.course.id} courseId={data.course.id} />
            : selected.slug === "mock-tests" ? <MockTestsSection key={data.course.id} courseId={data.course.id} />
            : selected.slug === "pyq-tests" ? <PyqTestsSection key={data.course.id} courseId={data.course.id} />
            : selected.slug === "video-lessons" ? <VideoLessonsSection key={data.course.id} courseId={data.course.id} />
            : selected.slug === "assessments" ? <Assessments key={data.course.id} courseId={data.course.id} />
            : selected.slug === "live-tests" ? <LiveTestsSection key={data.course.id} courseId={data.course.id} />
            : <div className="rounded-2xl border border-white/10 bg-[#10192f] p-6"><h2 className="text-xl font-bold">{selected.name}</h2><p className="mt-2 text-sm text-slate-400">Coming soon.</p></div>}
        </div>
      </div>
    </>}
  </div>;
}
