import { apiRequest } from "@/src/lib/api/client";
import type { FinishedTestPage, PerformanceOverview } from "../types";

// `filter` is a query string such as "type=mock&courseId=…" so it can identify a request.
export const performanceApi = {
  overview(filter: string, signal?: AbortSignal) {
    return apiRequest<PerformanceOverview>({ method: "GET", url: `/me/performance?${filter}`, requiresAuth: true, signal });
  },
  tests(filter: string, signal?: AbortSignal) {
    return apiRequest<FinishedTestPage>({ method: "GET", url: `/me/performance/tests?${filter}`, requiresAuth: true, signal });
  },
};
