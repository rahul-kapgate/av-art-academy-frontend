export interface StudentProfile {
  id: string;
  name: string;
  email: string;
  mobile: string | null;
  profilePicture: string | null;
  authProvider: "email" | "google" | "both";
  createdAt: string;
  updatedAt: string;
}
