"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { enrollmentApi } from "@/src/features/enrollment/api/enrollmentApi";
import { checkoutHref, learningHref, pendingPurchase } from "@/src/features/enrollment/utils/checkout";
import { LoadingState, Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { useCoursePageEnrollment } from "./CourseEnrollmentProvider";

interface Props {
  courseId: string;
  slug: string;
  isFree: boolean;
}

export default function CourseEnrollmentAction({ courseId, slug, isFree }: Props) {
  const { openAuth } = useAuth();
  const { result, reload } = useCoursePageEnrollment();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const lock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function enroll() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMessage("");
    try {
      await enrollmentApi.enrollFree(courseId);
      if (mounted.current) reload();
    } catch (error) {
      if (mounted.current) {
        setMessage(getApiErrorMessage(error));
        reload();
      }
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  if (result.status === "loading") return <LoadingState kind="offer" />;
  if (result.status === "error") return <div className="space-y-3">
    <Message type="error">{getApiErrorMessage(result.error)}</Message>
    <button type="button" className={`${secondaryButton} w-full`} onClick={reload}>Retry</button>
  </div>;
  if (result.status === "guest") return <button type="button" onClick={() => openAuth("login")} className={`${primaryButton} w-full`}>
    {isFree ? "Sign In to Get Started" : "Sign In to Enroll"} →
  </button>;

  const enrollment = result.enrollment;
  if (enrollment) {
    if (pendingPurchase(enrollment)) {
      return <Link className={`${primaryButton} w-full`} href={checkoutHref(slug)}>Resume checkout →</Link>;
    }
    const active = enrollment.accessStatus === "active" && enrollment.course.status === "published";
    return <Link className={`${primaryButton} w-full`} href={active ? learningHref(slug) : "/my-courses"}>
      {active ? "Access Course →" : "View Enrollment →"}
    </Link>;
  }

  if (!isFree) return <Link className={`${primaryButton} w-full`} href={checkoutHref(slug)}>Enroll Now →</Link>;

  return <div className="space-y-2">
    <button type="button" className={`${primaryButton} w-full`} disabled={busy} onClick={enroll}>
      {busy ? "Enrolling…" : "Enroll for Free →"}
    </button>
    {message && <Message type="error">{message}</Message>}
  </div>;
}
