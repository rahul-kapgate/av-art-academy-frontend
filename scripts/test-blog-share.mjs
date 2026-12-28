import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import ts from "typescript";

const temp = mkdtempSync(join(tmpdir(), "av-blog-share-"));
after(() => rmSync(temp, { recursive: true, force: true }));
const source = readFileSync(new URL("../src/features/blog/share.ts", import.meta.url), "utf8");
writeFileSync(join(temp, "share.cjs"), ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText);
const require = createRequire(join(temp, "test.cjs"));
const { nativeShare, copyShareUrl, whatsAppShareUrl } = require("./share.cjs");
const data = { title: "Art & Design — रंग", url: "https://www.avartacademy.in/blog/colour-theory" };

test("WhatsApp receives encoded title and canonical URL", () => {
  const url = new URL(whatsAppShareUrl(data.title, data.url));
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.searchParams.get("text"), data.title + "\n" + data.url);
});
test("native share forwards the exact canonical data", async () => {
  let calls = 0;
  assert.equal(await nativeShare({canShare: value => value === data, share: async value => {
    calls++;
    assert.equal(value, data);
  }}, data), "shared");
  assert.equal(calls, 1);
});
test("native share unsupported, blocked or rejected returns fallback", async () => {
  assert.equal(await nativeShare({}, data), "fallback");
  assert.equal(await nativeShare({canShare: () => false, share: async () => assert.fail()}, data), "fallback");
  assert.equal(await nativeShare({share: async () => { throw new Error("Blocked"); }}, data), "fallback");
});
test("user cancellation does not reopen a fallback", async () => {
  assert.equal(await nativeShare({share: async () => { throw new DOMException("Cancelled", "AbortError"); }}, data), "cancelled");
});
test("copy reports success only after actual clipboard write; failures use manual fallback", async () => {
  let copied;
  assert.equal(await copyShareUrl({clipboard: {writeText: async url => { copied = url; }}}, data.url), true);
  assert.equal(copied, data.url);
  assert.equal(await copyShareUrl({}, data.url), false);
  assert.equal(await copyShareUrl({clipboard: {writeText: async () => { throw new Error("Denied"); }}}, data.url), false);
});
