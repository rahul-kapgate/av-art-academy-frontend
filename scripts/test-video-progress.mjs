import { test } from "node:test";
import assert from "node:assert/strict";
import { createProgressQueue, resumePosition, formatVideoTime } from "../src/features/learning/video-lessons/progressQueue.ts";

test("serializes playback updates and keeps explicit completion", async () => {
  let release;
  const calls = [];
  const first = new Promise(resolve => { release = resolve; });
  const queue = createProgressQueue(async change => {
    calls.push(change);
    if (calls.length === 1) await first;
  }, () => {});
  queue.enqueue({ positionSeconds: 15 });
  await Promise.resolve();
  queue.enqueue({ positionSeconds: 30, completed: true });
  queue.enqueue({ positionSeconds: 45 });
  assert.equal(calls.length, 1);
  release();
  assert.equal(await queue.flush(), true);
  assert.deepEqual(calls, [{ positionSeconds: 15 }, { positionSeconds: 45, completed: true }]);
  assert.equal(queue.isDirty(), false);
});

test("failed write retains latest position and retries without dropping completion", async () => {
  const calls = [];
  const queue = createProgressQueue(async change => {
    calls.push(change);
    if (calls.length === 1) throw new Error("offline");
  }, () => {});
  queue.enqueue({ positionSeconds: 15, completed: true });
  assert.equal(await queue.flush(), false);
  queue.enqueue({ positionSeconds: 30, completed: false });
  queue.enqueue({ positionSeconds: 45 });
  assert.equal(calls.length, 1);
  queue.retry();
  assert.equal(await queue.flush(), true);
  assert.deepEqual(calls[1], { positionSeconds: 45, completed: false });
});

test("stopped queue discards pending work", async () => {
  let count = 0;
  const queue = createProgressQueue(async () => { count++; }, () => {});
  queue.enqueue({ positionSeconds: 15 });
  queue.stop();
  assert.equal(await queue.flush(), false);
  assert.equal(count, 0);
});

test("resume unfinished lessons and restart completed videos at end", () => {
  assert.equal(resumePosition(125, 200, false), 125);
  assert.equal(resumePosition(199, 200, true), 0);
  assert.equal(resumePosition(100, 200, true), 100);
  assert.equal(resumePosition(0, null, false), 0);
  assert.equal(formatVideoTime(65), "1:05");
  assert.equal(formatVideoTime(3661), "1:01:01");
});
