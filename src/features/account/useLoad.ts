"use client";

import { useEffect, useState } from "react";
import { getApiErrorMessage } from "@/src/lib/api/apiError";

type State<T> = { request: string; data?: T; error?: string; previous?: T };

// Loads data for `id` and ignores responses for an older id or retry.
// `load` must be a stable function defined outside the component.
// `previous` is the last successful data, for showing while a filter changes.
export function useLoad<T, I extends string | number>(load: (id: I, signal: AbortSignal) => Promise<T>, id: I) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<State<T> | null>(null);
  const request = `${id}:${revision}`;
  useEffect(() => {
    const controller = new AbortController();
    load(id, controller.signal).then(
      data => { if (!controller.signal.aborted) setState({ request, data, previous: data }); },
      error => { if (!controller.signal.aborted) setState(last => ({ request, error: getApiErrorMessage(error), previous: last?.previous })); },
    );
    return () => controller.abort();
  }, [load, id, request]);
  const current = state?.request === request ? state : null;
  return { loading: !current, data: current?.data, error: current?.error, previous: state?.previous, retry: () => setRevision(value => value + 1) };
}
