import { apiRequest } from "@/src/lib/api/client";
import type { SecurityOverview } from "../types";

export const securityApi = {
  get(signal?: AbortSignal) {
    return apiRequest<SecurityOverview>({ method: "GET", url: "/me/security", requiresAuth: true, signal });
  },
  changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }, signal?: AbortSignal) {
    return apiRequest<object>({ method: "POST", url: "/me/security/password", requiresAuth: true, data, signal });
  },
  logoutDevice(sessionId: string, signal?: AbortSignal) {
    return apiRequest<SecurityOverview>({ method: "DELETE", url: `/me/security/sessions/${encodeURIComponent(sessionId)}`, requiresAuth: true, signal });
  },
  logoutOthers(signal?: AbortSignal) {
    return apiRequest<SecurityOverview>({ method: "POST", url: "/me/security/sessions/revoke-others", requiresAuth: true, signal });
  },
  requestDeletion(signal?: AbortSignal) {
    return apiRequest<{ requestId: string; expiresAt: string }>({ method: "POST", url: "/auth/account-deletion/request", requiresAuth: true, signal });
  },
  verifyDeletion(requestId: string, otp: string, signal?: AbortSignal) {
    return apiRequest<{ deletionScheduledAt: string; recoveryDays: number }>({ method: "POST", url: "/auth/account-deletion/verify", requiresAuth: true, data: { requestId, otp }, signal });
  },
  logoutAll(signal?: AbortSignal) {
    return apiRequest<void>({ method: "POST", url: "/auth/logout/all", requiresAuth: true, signal }, true);
  },
};
