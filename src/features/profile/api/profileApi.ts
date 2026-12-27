import { apiRequest } from "@/src/lib/api/client";
import type { EmailChangeRequest, StudentProfile } from "../types";

export const profileApi = {
  get(signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "GET", url: "/me/profile", requiresAuth: true, signal });
  },
  updateName(name: string, signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "PATCH", url: "/me/profile", requiresAuth: true, data: { name }, signal });
  },
  updateMobile(mobile: string | null, signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "PATCH", url: "/me/profile", requiresAuth: true, data: { mobile }, signal });
  },
  uploadPicture(file: File, signal?: AbortSignal) {
    // The API accepts the raw image, not multipart form data.
    return apiRequest<StudentProfile>({
      method: "PUT", url: "/me/profile/picture", requiresAuth: true, data: file,
      headers: { "Content-Type": file.type }, timeout: 90000, signal,
    });
  },
  removePicture(signal?: AbortSignal) {
    return apiRequest<StudentProfile>({ method: "DELETE", url: "/me/profile/picture", requiresAuth: true, signal });
  },
  requestEmailChange(newEmail: string, password: string, signal?: AbortSignal) {
    return apiRequest<EmailChangeRequest>({ method: "POST", url: "/me/profile/email/request", requiresAuth: true, data: { newEmail, password }, signal });
  },
  verifyEmailChange(requestId: string, otp: string, signal?: AbortSignal) {
    return apiRequest<{ email: string }>({ method: "POST", url: "/me/profile/email/verify", requiresAuth: true, data: { requestId, otp }, signal });
  },
};
