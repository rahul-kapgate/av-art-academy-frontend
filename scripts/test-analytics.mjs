import { test } from "node:test";
import assert from "node:assert/strict";

process.env.NEXT_PUBLIC_GA_ID = "G-TEST123";
const { analyticsEnabled, publicPage, trackPublicPage, stopTracking } =
  await import("../src/features/analytics/analytics.ts");

test("production domains and valid measurement ID only", () => {
  assert.equal(analyticsEnabled("www.avartacademy.in"), true);
  assert.equal(analyticsEnabled("avartacademy.in"), true);
  for (const host of ["localhost", "preview.vercel.app", "admin.avartacademy.in"]) {
    assert.equal(analyticsEnabled(host), false);
  }
  assert.equal(analyticsEnabled("www.avartacademy.in", ""), false);
});

test("only public pages are eligible", () => {
  for (const path of ["/", "/courses", "/courses/mah-aac-cet", "/about", "/privacy-policy"]) {
    assert.equal(publicPage(path), path);
  }
  for (const path of ["", "/my-account", "/profile", "/my-courses/example", "/courses/example/checkout", "/courses/example?email=a", "/courses/example#token", "/api/v1/auth"]) {
    assert.equal(publicPage(path), null);
  }
  assert.equal(publicPage("/courses/"), "/courses");
});

test("one script, manual views, duplicate suppression and opt-out", () => {
  const scripts = [];
  globalThis.window = {
    location: { hostname: "www.avartacademy.in", origin: "https://www.avartacademy.in" },
  };
  globalThis.document = {
    referrer: "https://www.google.com/search?q=private",
    createElement: () => ({}),
    head: { appendChild: script => scripts.push(script) },
  };
  trackPublicPage("/");
  trackPublicPage("/");
  trackPublicPage("/courses");
  trackPublicPage("/my-account");
  assert.equal(scripts.length, 1);
  assert.equal(window.dataLayer.filter(args => args[0] === "event").length, 2);
  const config = window.dataLayer.find(args => args[0] === "config")[2];
  assert.equal(config.send_page_view, false);
  assert.equal(config.page_referrer, "https://www.google.com");
  stopTracking();
  assert.equal(window["ga-disable-G-TEST123"], true);
  trackPublicPage("/courses");
  assert.equal(window["ga-disable-G-TEST123"], false);
  assert.equal(window.dataLayer.filter(args => args[0] === "event").length, 3);
});
