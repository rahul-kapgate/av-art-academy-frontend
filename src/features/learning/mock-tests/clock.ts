import type { Attempt } from "./api";

export type ClockAnchor = { remainingMs: number; monotonic: number; wall: number };

export function anchorClock(attempt: Attempt, monotonic = performance.now(), wall = Date.now()): ClockAnchor {
  const remainingMs = Date.parse(attempt.deadlineAt) - Date.parse(attempt.serverNow);
  return { remainingMs: Math.max(0, Number.isFinite(remainingMs) ? remainingMs : attempt.remainingSeconds * 1000), monotonic, wall };
}

export function remainingSeconds(anchor: ClockAnchor, monotonic = performance.now(), wall = Date.now()) {
  return Math.max(0, Math.ceil((anchor.remainingMs - Math.max(0, monotonic - anchor.monotonic, wall - anchor.wall)) / 1000));
}

export function formatTimer(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
