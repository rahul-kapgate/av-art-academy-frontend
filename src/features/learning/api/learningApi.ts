import { apiBlobRequest, apiRequest } from "@/src/lib/api/client";
import type { LearningCourse, LearningResource, ResourceAccess } from "../types";

const path = (courseId: string) => `/me/courses/${encodeURIComponent(courseId)}`;
export const learningApi = {
  getCourse(slug: string, signal?: AbortSignal) {
    return apiRequest<LearningCourse>({
      method: "GET", url: `/me/courses/by-slug/${encodeURIComponent(slug)}`, requiresAuth: true, signal,
    });
  },
  listResources(courseId: string, signal?: AbortSignal) {
    return apiRequest<{ resources: LearningResource[] }>({
      method: "GET", url: `${path(courseId)}/resources`, requiresAuth: true, signal,
    });
  },
  file(courseId: string, resourceId: string, signal?: AbortSignal) {
    return apiBlobRequest({
      method: "GET", url: `${path(courseId)}/resources/${encodeURIComponent(resourceId)}/file`,
      timeout: 65000, signal,
    });
  },
  access(courseId: string, resourceId: string, mode: "view" | "download", signal?: AbortSignal) {
    return apiRequest<ResourceAccess>({
      method: "GET", url: `${path(courseId)}/resources/${encodeURIComponent(resourceId)}/access`,
      params: { mode }, requiresAuth: true, signal,
    });
  },
};
