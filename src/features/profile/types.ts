export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  profilePicture: string | null;
  hasUploadedPicture: boolean;
  canChangeEmail: boolean;
  authProvider: "email" | "google" | "both";
  createdAt: string;
  updatedAt: string;
}

export interface EmailChangeRequest {
  requestId: string;
  newEmail: string;
  expiresAt: string;
  resendAfter: number;
}
