import type { LiveTestItem } from "./api";

export type ScheduleClock = { serverMs: number; monotonic: number; wall: number };

export function scheduleNow(clock: ScheduleClock, monotonic: number, wall: number) {
  return clock.serverMs + Math.max(0, monotonic - clock.monotonic, wall - clock.wall);
}

export function until(date: string, now: number) {
  return Math.max(0, Math.ceil((Date.parse(date) - now) / 1000));
}

export function countdown(seconds: number) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor(seconds / 3600) % 24;
  const minutes = Math.floor(seconds / 60) % 60;
  const remainder = seconds % 60;
  return `${days ? `${days}d ` : ""}${[hours, minutes, remainder].map(n => String(n).padStart(2, "0")).join(":")}`;
}

// A countdown is informative only. Never unlock an action based on browser time.
export function liveAction(test: LiveTestItem): "start" | "resume" | "result" | "waiting" | "upcoming" | "missed" | "cancelled" {
  if (test.state === "cancelled") return "cancelled";
  if (test.attempt?.resultAvailable && test.state === "ended") return "result";
  if (test.attempt && test.attempt.status !== "in_progress") return "waiting";
  if (test.state === "upcoming") return "upcoming";
  if (test.state === "live") return test.attempt ? "resume" : "start";
  return test.attempt ? "waiting" : "missed";
}

export function safeMeetingUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}
