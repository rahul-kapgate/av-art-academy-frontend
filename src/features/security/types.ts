export interface DeviceSession {
  id: string;
  label: string;
  platform: "web" | "android" | "ios" | null;
  signedInAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}
export interface SecurityOverview {
  canChangePassword: boolean;
  passwordChangedAt: string | null;
  deletionRecoveryDays: number;
  sessions: DeviceSession[];
}
