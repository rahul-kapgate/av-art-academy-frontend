import test from "node:test";
import assert from "node:assert/strict";
import { ACADEMY_WHATSAPP_NUMBER, landingWhatsAppHref } from "../src/lib/whatsapp.ts";

test("landing WhatsApp link targets the academy and carries the expected enquiry", () => {
  const url = new URL(landingWhatsAppHref("https://www.avartacademy.in"));
  assert.equal(url.origin, "https://wa.me");
  assert.equal(url.pathname, "/" + ACADEMY_WHATSAPP_NUMBER);
  assert.equal(ACADEMY_WHATSAPP_NUMBER, "919325217691");
  const message = url.searchParams.get("text");
  assert.match(message, /Hello AV Art Academy!/);
  assert.match(message, /MAH AAC CET coaching/);
  assert.match(message, /fees and admission process/);
  assert.match(message, /Website: https:\/\/www\.avartacademy\.in\//);
  assert.equal([...url.searchParams.keys()].join(","), "text");
});

test("only a canonical website reference is included, never path, query or hash", () => {
  const url = new URL(landingWhatsAppHref("https://www.avartacademy.in/path?token=test-token#private"));
  const message = url.searchParams.get("text");
  assert.match(message, /Website: https:\/\/www\.avartacademy\.in\//);
  assert.doesNotMatch(message, /test-token|#private|\/path/);
});
