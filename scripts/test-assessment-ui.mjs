import test from "node:test";
import assert from "node:assert/strict";
import { assessmentState, selectArtwork, remainingLabel, uploadName, MAX_ARTWORK_BYTES } from "../src/features/learning/assessments/model.ts";
const now = Date.parse("2026-12-30T10:00:00Z");
const future = new Date(now + 60000).toISOString();
const past = new Date(now - 60000).toISOString();
const assignment = (extra = {}) => ({
  assignment: "a", title: "Drawing", category: "Still life", instructions: "Draw a cup",
  marks: 60, attempts: 1, minutes: 10, due_at: future, files: [], criteria: [], history: [], ...extra,
});
const attempt = (status, extra = {}) => ({
  id: "s", status, attempt: 1, deadline: future, note: "", files: [], ...extra,
});
const file = (name, type = "image/jpeg", bytes = 10) => new File([new Uint8Array(bytes)], name, { type, lastModified: 1 });
test("available assignments and open drafts, respecting both deadlines", () => {
  assert.equal(assessmentState(assignment(), now).canStart, true);
  const open = assessmentState(assignment({ history: [attempt("draft")] }), now);
  assert.equal(open.draft, true);
  assert.equal(open.filter, "draft");
  assert.equal(open.deadline, now + 60000);
  assert.equal(assessmentState(assignment({ due_at: past, history: [attempt("draft")] }), now).draft, false);
  assert.equal(assessmentState(assignment({ history: [attempt("draft", { deadline: past })] }), now).canStart, false);
});
test("revision exception and evaluated attempts remain visible after deadline", () => {
  const revision = assignment({ history: [attempt("revision")] });
  assert.equal(assessmentState(revision, now).canStart, true);
  assert.equal(assessmentState({ ...revision, due_at: past }, now).canStart, false);
  const evaluated = assignment({ due_at: past, history: [attempt("evaluated")] });
  assert.equal(assessmentState(evaluated, now).filter, "evaluated");
  assert.equal(assessmentState(evaluated, now).canStart, false);
});
test("unlimited or remaining attempts permit retry, submitted cannot retry", () => {
  const expired = attempt("draft", { deadline: past });
  assert.equal(assessmentState(assignment({ attempts: 2, history: [expired] }), now).canStart, true);
  assert.equal(assessmentState(assignment({ attempts: null, history: [attempt("evaluated")] }), now).canStart, true);
  assert.equal(assessmentState(assignment({ attempts: null, history: [attempt("submitted")] }), now).canStart, false);
  assert.equal(assessmentState(assignment({ history: [attempt("reviewing")] }), now).filter, "review");
});
test("JPEG, PNG, WebP and PDF; no unsupported or empty files", () => {
  const result = selectArtwork([
    file("drawing.jpg"), file("drawing.png", "image/png"), file("art.webp", "image/webp"),
    file("page.pdf", "application/pdf"), file("photo.heic", "image/heic"),
    file("empty.jpg", "image/jpeg", 0),
  ], [], 0);
  assert.equal(result.files.length, 4);
  assert.equal(result.errors.length, 2);
});
test("per-file byte limit, duplicates and remaining slots", () => {
  const a = file("art.jpg");
  const result = selectArtwork([a, file("too-big.jpg", "image/jpeg", MAX_ARTWORK_BYTES + 1),
    file("other.png", "image/png"), file("overflow.jpg")], [a], 3);
  assert.equal(result.files.length, 2);
  assert.equal(result.errors.length, 3);
  assert.equal(selectArtwork([file("limit.jpg", "image/jpeg", MAX_ARTWORK_BYTES)], [], 0).files.length, 1);
  assert.equal(selectArtwork([a], [], 5).files.length, 0);
});
test("timer clamps to zero; server attachment extension preserved", () => {
  assert.equal(remainingLabel(now + 3661000, now), "1:01:01");
  assert.equal(remainingLabel(Date.parse(past), now), "0:00");
  assert.equal(uploadName(file("drawing.jpeg")), "attachment.jpg");
  assert.equal(uploadName(file("notes.pdf", "application/pdf")), "attachment.pdf");
});
