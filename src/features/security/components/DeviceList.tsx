"use client";

import { LogOut, Monitor, Smartphone } from "lucide-react";
import type { ReactNode } from "react";
import { panelClass, secondaryButton } from "@/src/features/enrollment/components/EnrollmentUI";
import type { DeviceSession } from "../types";

interface Props {
  sessions: DeviceSession[];
  busy: string;
  message: ReactNode;
  onLogout: (device: DeviceSession) => void;
  onLogoutOthers: () => void;
  onLogoutAll: () => void;
}
const formatTime = (value: string) => new Intl.DateTimeFormat("en-IN", {
  day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata",
}).format(new Date(value));
const isMobile = (device: DeviceSession) => device.platform === "android" || device.platform === "ios" || /Android|iPhone|iPad/.test(device.label);

export default function DeviceList({ sessions, busy, message, onLogout, onLogoutOthers, onLogoutAll }: Props) {
  return <section className={`${panelClass} space-y-4`}>
    <div className="space-y-1">
      <h2 className="text-xl font-semibold">Signed-in devices</h2>
      <p className="text-sm text-slate-400">If you do not recognise a device, log it out and change your password.</p>
    </div>
    {message}
    <ul className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#080D1D]">
      {sessions.map(device => {
        const Icon = isMobile(device) ? Smartphone : Monitor;
        return <li key={device.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
          <Icon aria-hidden="true" className="size-5 shrink-0 text-cyan-300" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="flex flex-wrap items-center gap-2 font-medium [overflow-wrap:anywhere]">{device.label}
              {device.isCurrent && <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">This device</span>}</p>
            <p className="text-xs leading-5 text-slate-400">Last active {formatTime(device.lastActiveAt)}<br />Signed in {formatTime(device.signedInAt)}</p>
          </div>
          {!device.isCurrent && <button type="button" aria-label={`Log out ${device.label}`} className={secondaryButton} disabled={Boolean(busy)} onClick={() => onLogout(device)}>
            {busy === device.id ? "Logging out…" : "Log out"}
          </button>}
        </li>;
      })}
    </ul>
    <div className="flex flex-wrap gap-2">
      {sessions.some(device => !device.isCurrent) && <button type="button" className={secondaryButton} disabled={Boolean(busy)} onClick={onLogoutOthers}>
        {busy === "others" ? "Logging out…" : "Log out other devices"}
      </button>}
      <button type="button" disabled={Boolean(busy)} onClick={onLogoutAll} className={`${secondaryButton} gap-2 text-red-300`}>
        <LogOut aria-hidden="true" className="size-4" /> {busy === "all" ? "Logging out…" : "Log out all devices"}
      </button>
    </div>
  </section>;
}
