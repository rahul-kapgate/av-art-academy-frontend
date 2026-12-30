"use client";

import { useEffect, useState } from "react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
import { LoadingState, Message, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import { getTestApi, type TestKind } from "./api";

export default function QuestionImage({ courseId, attemptId, questionId, kind = "mock" }: { courseId: string; attemptId: string; questionId: string; kind?: TestKind }) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{ revision: number; url?: string; error?: string }>();
  useEffect(() => {
    const controller = new AbortController();
    getTestApi(kind).image(courseId, attemptId, questionId, controller.signal).then(
      ({ url }) => { if (!controller.signal.aborted) setState({ revision, url }); },
      error => { if (!controller.signal.aborted) setState({ revision, error: getApiErrorMessage(error) }); },
    );
    return () => controller.abort();
  }, [courseId, attemptId, questionId, revision, kind]);
  if (state?.revision !== revision) return <LoadingState kind="image">Loading question image…</LoadingState>;
  if (state.error || !state.url) return <div className="space-y-2"><Message type="error">{state.error || "Image unavailable."}</Message><button type="button" className={secondaryButton} onClick={() => setRevision(v => v + 1)}>Reload image</button></div>;
  // Signed, short-lived URL must not pass through Next's public image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={state.url} alt="Illustration for this question" referrerPolicy="no-referrer" className="max-h-80 max-w-full rounded-xl border border-white/10 object-contain" onError={() => setState({ revision, error: "Could not load the question image." })} />;
}
