"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { useCourseEnrollment } from "@/src/features/enrollment/hooks/useCourseEnrollment";
import { enrollmentApi } from "@/src/features/enrollment/api/enrollmentApi";
import { checkoutHref, pendingPurchase } from "@/src/features/enrollment/utils/checkout";
import { LoadingState, Message, primaryButton, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";

interface Props {
  courseId: string;
  slug: string;
  isFree: boolean;
}

export default function CourseEnrollmentAction(props: Props) {
  const { isInitializing, user, openAuth } = useAuth();
  if (isInitializing) return <LoadingState />;
  if (!user?.id) {
    return <button type="button" onClick={() => openAuth("login")} className={`${primaryButton} w-full`}>
      {props.isFree ? "Sign In to Get Started" : "Sign In to Enroll"} →
    </button>;
  }
  return <SignedInAction key={`${user.id}:${props.courseId}`} {...props} />;
}

function SignedInAction({ courseId, slug, isFree }: Props) {
  const router = useRouter();
  const { result, reload } = useCourseEnrollment(courseId);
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
      const data = await enrollmentApi.enrollFree(courseId);
      if (!mounted.current) return;
      if (data.enrollment.accessStatus === "active") router.push("/my-courses");
      else reload();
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

  if (result.status === "loading") return <LoadingState />;
  if (result.status === "error") return <div className="space-y-2">
    <Message type="error">{getApiErrorMessage(result.error)}</Message>
    <button type="button" className={`${secondaryButton} w-full`} onClick={reload}>Retry</button>
  </div>;

  const enrollment = result.enrollment;
  if (enrollment) {
    if (pendingPurchase(enrollment)) {
      return <Link className={`${primaryButton} w-full`} href={checkoutHref(slug)}>Resume checkout →</Link>;
    }
    return <div className="space-y-2">
      <Link className={`${primaryButton} w-full`} href="/my-courses">
        {enrollment.accessStatus === "active" ? "View My Courses" : "View Enrollment"}
      </Link>
      {enrollment.accessStatus !== "active" && <p className="text-xs text-slate-300">Access is {enrollment.accessStatus}. Check your enrollment for details.</p>}
    </div>;
  }

  if (!isFree) return <Link className={`${primaryButton} w-full`} href={checkoutHref(slug)}>Enroll Now →</Link>;

  return <div className="space-y-2">
    <button type="button" className={`${primaryButton} w-full`} disabled={busy} onClick={enroll}>
      {busy ? "Enrolling…" : "Enroll for Free →"}
    </button>
    {message && <Message type="error">{message}</Message>}
  </div>;
}
