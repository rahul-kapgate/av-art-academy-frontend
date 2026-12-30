"use client";

import { useCallback, useEffect, useState } from "react";
import { enrollmentApi } from "../api/enrollmentApi";
import type { Enrollment } from "../types";

type Result =
  | { status: "loading" }
  | { status: "success"; enrollment: Enrollment | null }
  | { status: "error"; error: unknown };

// Mount this hook inside a component keyed by the authenticated user and course.
// It never stores student data in a public cache.
export function useCourseEnrollment(courseId: string,mc=false) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ revision: number; value: Result }>({
    revision: -1, value: { status: "loading" },
  });

  const reload = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    enrollmentApi.getCourse(courseId, controller.signal,mc).then(
      enrollment => {
        if (!controller.signal.aborted) setResult({ revision, value: { status: "success", enrollment } });
      },
      error => {
        if (!controller.signal.aborted) setResult({ revision, value: { status: "error", error } });
      },
    );
    return () => controller.abort();
  }, [courseId, revision,mc]);

  const value: Result = result.revision === revision ? result.value : { status: "loading" };
  return { result: value, reload };
}
