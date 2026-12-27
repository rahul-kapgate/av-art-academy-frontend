import { apiRequest } from "@/src/lib/api/client";
import type { StudentProfile } from "../types";

export const profileApi = {
  get(signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "GET", url: "/me/profile", requiresAuth: true, signal });
  },
  updateName(name: string, signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "PATCH", url: "/me/profile", requiresAuth: true, data: { name }, signal });
  },
};
