import type { ProgressChange } from "./api";

// Serialize writes; keep only the latest pending change for each field.
// A later playback sample cannot undo an explicit completion change.
export function createProgressQueue(save: (change: ProgressChange) => Promise<void>, onStatus: (status: "idle" | "saving" | "error", error?: unknown) => void) {
  let pending: ProgressChange | null = null;
  let running: Promise<void> | null = null;
  let failed = false;
  let stopped = false;

  function drain() {
    if (stopped || failed || running || !pending) return;
    // Defer execution so running is assigned before callbacks execute.
    running = Promise.resolve().then(async () => {
      if (stopped) return;
      onStatus("saving");
      while (pending && !stopped && !failed) {
        const change = pending;
        pending = null;
        try {
          await save(change);
        } catch (error) {
          if (!stopped) {
            pending = { ...change, ...(pending ?? {}) };
            failed = true;
            onStatus("error", error);
          }
        }
      }
    }).finally(() => {
      running = null;
      if (!stopped && !failed) {
        if (pending) drain();
        else onStatus("idle");
      }
    });
  }

  return {
    enqueue(change: ProgressChange) {
      if (stopped || Object.keys(change).length === 0) return;
      pending = { ...(pending ?? {}), ...change };
      drain();
    },
    async flush() {
      drain();
      while (running) await running;
      return !failed && !pending && !stopped;
    },
    retry() { if (!stopped) { failed = false; drain(); } },
    isDirty() { return Boolean(running || pending); },
    stop() { stopped = true; pending = null; },
  };
}

export function formatVideoTime(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const tail = String(whole % 60).padStart(2, "0");
  return mins >= 60 ? `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, "0")}:${tail}` : `${mins}:${tail}`;
}

export function resumePosition(position: number, duration: number | null, completed: boolean) {
  return completed && duration !== null && position >= duration - 2 ? 0 : Math.max(0, position);
}
