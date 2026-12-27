import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { liveAction, countdown, scheduleNow, until, safeMeetingUrl } from "../src/features/learning/live-tests/schedule.ts";
import { anchorClock, remainingSeconds } from "../src/features/learning/mock-tests/clock.ts";

test("countdown is anchored to server time, not local clock offset", () => {
  const anchor = { serverMs: 100000, monotonic: 200, wall: 900000 };
  assert.equal(scheduleNow(anchor, 2200, 902000), 102000);
  assert.equal(scheduleNow(anchor, 2200, 1000), 102000);
  assert.equal(until(new Date(105500).toISOString(), 102000), 4);
  assert.equal(until(new Date(105500).toISOString(), 110000), 0);
  assert.equal(countdown(90061), "1d 01:01:01");
});

test("only server-confirmed status unlocks start, resume and results", () => {
  const item = (state, attempt = null) => ({ state, attempt });
  assert.equal(liveAction(item("upcoming")), "upcoming");
  assert.equal(liveAction(item("live")), "start");
  assert.equal(liveAction(item("live", { status: "in_progress" })), "resume");
  assert.equal(liveAction(item("live", { status: "submitted", resultAvailable: false })), "waiting");
  assert.equal(liveAction(item("live", { status: "submitted", resultAvailable: true })), "waiting");
  assert.equal(liveAction(item("ended", { status: "expired", resultAvailable: false })), "waiting");
  assert.equal(liveAction(item("ended", { status: "expired", resultAvailable: true })), "result");
  assert.equal(liveAction(item("ended")), "missed");
  assert.equal(liveAction(item("cancelled", { status: "submitted", resultAvailable: true })), "cancelled");
});

test("late start uses the shared deadline and refresh cannot reset it", () => {
  const deadlineAt = "2026-12-27T05:30:00Z";
  const a = anchorClock({ deadlineAt, serverNow: "2026-12-27T05:10:00Z", remainingSeconds: 1200 }, 1, 100);
  assert.equal(remainingSeconds(a, 1, 100), 1200);
  assert.equal(remainingSeconds(a, 600001, 600100), 600);
  const b = anchorClock({ deadlineAt, serverNow: "2026-12-27T05:29:58Z", remainingSeconds: 2 }, 1, 100);
  assert.equal(remainingSeconds(b, 2001, 2100), 0);
});

test("analysis link is HTTPS without embedded credentials", () => {
  assert.equal(safeMeetingUrl("javascript:alert(1)"), null);
  assert.equal(safeMeetingUrl("http://example.com/class"), null);
  assert.equal(safeMeetingUrl("https://user:pass@example.com/class"), null);
  assert.equal(safeMeetingUrl("https://meet.google.com/abc"), "https://meet.google.com/abc");
});

test("live API uses test IDs and the protected API client for all exam operations", async () => {
  // Transpile the TypeScript adapter into a test-only module with the API
  // transport stubbed; no external requests or student data are used.
  const source = readFileSync(new URL("../src/features/learning/live-tests/api.ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const calls = [];
  const attempt = { id: "attempt-id", liveTestId: "test-id", startedAt: "2026-12-27T05:10:00Z", deadlineAt: "2026-12-27T05:30:00Z" };
  const schedule = { durationMinutes: 60, title: "Live Exam", totalQuestions: 40, marksPerCorrect: 1 };
  const apiRequest = async config => { calls.push(config); return { attempt, test: schedule, questions: [], question: { id: "q" } }; };
  const exports = {};
  new Function("require", "exports", js)(() => ({ apiRequest }), exports);
  const api = exports.liveTestApi;
  await api.list("course", 2);
  const started = await api.start("course", "test-id");
  await api.resume("course", "test-id");
  await api.save("course", "test-id", "q", { selectedOptionId: null });
  await api.submit("course", "test-id");
  await api.result("course", "test-id");
  await api.image("course", "test-id", "q");
  await api.analysis("course", "test-id");
  assert.equal(started.attempt.id, "attempt-id");
  assert.equal(started.attempt.durationMinutes, 60);
  assert.equal(started.attempt.totalMarks, 40);
  const base = "/me/courses/course/live-tests";
  assert.deepEqual(calls.map(c => [c.method, c.url]), [
    ["GET", base], ["POST", base + "/test-id/attempt"], ["GET", base + "/test-id/attempt"],
    ["PATCH", base + "/test-id/attempt/questions/q"], ["POST", base + "/test-id/attempt/submit"],
    ["GET", base + "/test-id/attempt/result"], ["GET", base + "/test-id/attempt/questions/q/image"],
    ["GET", base + "/test-id/analysis"],
  ]);
  assert.ok(calls.every(c => c.requiresAuth));
  assert.deepEqual(calls[3].data, { selectedOptionId: null });
});
