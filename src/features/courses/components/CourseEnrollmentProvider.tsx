"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useAuth } from "@/src/features/auth/context/AuthProvider";
import { useCourseEnrollment } from "@/src/features/enrollment/hooks/useCourseEnrollment";
import type { Enrollment } from "@/src/features/enrollment/types";

type CourseEnrollmentState =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "success"; enrollment: Enrollment | null }
  | { status: "error"; error: unknown };

type Value = { result: CourseEnrollmentState; reload: () => void };
const Context = createContext<Value | null>(null);
const noop = () => {};

function SignedInProvider({ courseId, children }: { courseId: string; children: ReactNode }) {
  // One private request for the whole course page, reset on user/course change.
  const value = useCourseEnrollment(courseId);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function CourseEnrollmentProvider({ courseId, children }: { courseId: string; children: ReactNode }) {
  const { isInitializing, user } = useAuth();
  if (isInitializing) return <Context.Provider value={{ result: { status: "loading" }, reload: noop }}>{children}</Context.Provider>;
  if (!user?.id) return <Context.Provider value={{ result: { status: "guest" }, reload: noop }}>{children}</Context.Provider>;
  return <SignedInProvider key={`${user.id}:${courseId}`} courseId={courseId}>{children}</SignedInProvider>;
}

export function useCoursePageEnrollment() {
  const value = useContext(Context);
  if (!value) throw new Error("CourseEnrollmentProvider is required.");
  return value;
}
