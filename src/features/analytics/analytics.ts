import {
  clearBlogAttribution, flushBlogPurchases, rememberBlogClick, rememberVerifiedPurchase,
  validAnalyticsSlug, type VerifiedCheckout,
} from "./blog-attribution";

// The measurement ID is public configuration, not a secret.
export const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
// Phase 6 expands tracking beyond page views: request fresh consent.
export const CONSENT_KEY = "av-analytics-consent-v2";
export const CONSENT_EVENT = "av-analytics-consent-changed";
const TRACKING_EVENT = "av-analytics-tracking-changed";

export function analyticsEnabled(hostname: string, id = MEASUREMENT_ID) {
  return /^G-[A-Z0-9]+$/.test(id) &&
    ["www.avartacademy.in", "avartacademy.in"].includes(hostname);
}

// Only public marketing and blog pages; never checkout, accounts or learning routes.
export function publicPage(pathname: string): string | null {
  if (!pathname.startsWith("/")) return null;
  const path = pathname.replace(/\/+$/, "") || "/";
  if (["/", "/courses", "/free-mock-test", "/blog", "/about", "/contact", "/privacy-policy", "/terms", "/refund-policy"].includes(path)) {
    return path;
  }
  return /^\/courses\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ||
    (path.startsWith("/blog/") && validAnalyticsSlug(path.slice(6)) && path !== "/blog/categories") ? path : null;
}

type GoogleWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

export function setTrackingDisabled(disabled: boolean, id = MEASUREMENT_ID) {
  if (id) Object.assign(window, { [`ga-disable-${id}`]: disabled });
}

function initialReferrer(): string {
  try {
    const referrer = new URL(document.referrer);
    if (referrer.origin !== window.location.origin &&
        ["http:", "https:"].includes(referrer.protocol)) {
      return referrer.origin;
    }
  } catch {
    // Direct traffic and missing referrers are valid.
  }
  return "";
}

let initialized = false;
let lastPage: string | null = null;
const sentOnPage = new Set<string>();

export function subscribeTracking(listener: () => void) {
  window.addEventListener(TRACKING_EVENT, listener);
  return () => window.removeEventListener(TRACKING_EVENT, listener);
}
export function trackingPage() { return lastPage; }
function notifyTracking() { window.dispatchEvent(new Event(TRACKING_EVENT)); }

function persistedConsent() {
  try { return window.localStorage.getItem(CONSENT_KEY) === "accepted"; }
  catch { return false; }
}
function allowAttribution() {
  return process.env.NODE_ENV === "production" && analyticsEnabled(window.location.hostname) && persistedConsent();
}
function clearUnconsentedAttribution() {
  if (!persistedConsent()) {
    try { clearBlogAttribution(window.sessionStorage); } catch { /* Storage may be blocked. */ }
  }
}
function sendBlogEvent(name: string, path: string, params: Record<string, string>) {
  if (lastPage !== path || publicPage(window.location.pathname) !== path ||
      !analyticsEnabled(window.location.hostname)) return false;
  const browser = window as GoogleWindow;
  if (!browser.gtag) return false;
  try {
    if (window.localStorage.getItem(CONSENT_KEY) === "declined") return false;
  } catch { /* The provider may have a valid page-session choice. */ }
  try {
    browser.gtag("event", name, {
      ...params, page_location: window.location.origin + path, send_to: MEASUREMENT_ID,
    });
    return true;
  } catch { return false; }
}

// Standard GA custom parameter values are capped; use published slugs only.
function slugParam(slug: string) { return slug.slice(0, 100); }

export function trackBlogArticleEvent(slug: string, event: "blog_article_view" | "blog_article_engaged") {
  if (!validAnalyticsSlug(slug)) return;
  const path = `/blog/${slug}`;
  if (sentOnPage.has(event)) return;
  if (sendBlogEvent(event, path, { blog_slug: slugParam(slug) })) sentOnPage.add(event);
}
export function trackBlogCourseClick(blogSlug: string, courseSlug: string, sameTab: boolean) {
  if (!validAnalyticsSlug(blogSlug) || !validAnalyticsSlug(courseSlug)) return;
  const sent = sendBlogEvent("blog_course_click", `/blog/${blogSlug}`, {
    blog_slug: slugParam(blogSlug), course_slug: slugParam(courseSlug),
  });
  if (sent && sameTab && allowAttribution()) {
    try { rememberBlogClick(window.sessionStorage, blogSlug, courseSlug, Date.now()); } catch { /* Storage may be blocked. */ }
  }
}
export function queueBlogPurchase(courseSlug: string, order: VerifiedCheckout) {
  // No Google tag activity on checkout. Only queue after the existing backend
  // verification/reconciliation has reported a paid order with active access.
  if (!allowAttribution()) return;
  try { rememberVerifiedPurchase(window.sessionStorage, courseSlug, order, Date.now()); } catch { /* Never affect checkout. */ }
}
function flushConversions(path: string) {
  if (!allowAttribution() || publicPage(window.location.pathname) !== path) return;
  try {
    flushBlogPurchases(window.sessionStorage, Date.now(), (blogSlug, courseSlug) => {
      sendBlogEvent("blog_course_purchase", path, { blog_slug: slugParam(blogSlug), course_slug: slugParam(courseSlug) });
    });
  } catch { /* Analytics is best-effort. */ }
}

export function stopTracking() {
  setTrackingDisabled(true);
  const changed = lastPage !== null;
  lastPage = null;
  sentOnPage.clear();
  clearUnconsentedAttribution();
  if (changed) notifyTracking();
}

export function trackPublicPage(path: string) {
  if (!analyticsEnabled(window.location.hostname) || publicPage(path) !== path) return;
  const browser = window as GoogleWindow;
  setTrackingDisabled(false);
  const location = window.location.origin + path;
  // Explicitly set a sanitized URL and title; never include search or hash.
  const title = path === "/" ? "Home" : path.slice(1).replaceAll("/", " / ").replaceAll("-", " ");
  const referrer = lastPage ? window.location.origin + lastPage : initialized ? "" : initialReferrer();

  if (!initialized) {
    browser.dataLayer = browser.dataLayer ?? [];
    browser.gtag = function () {
      // Google's queue consumes the original arguments object.
      // eslint-disable-next-line prefer-rest-params
      browser.dataLayer!.push(arguments);
    };
    browser.gtag("js", new Date());
    browser.gtag("config", MEASUREMENT_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location,
      page_title: title,
      page_referrer: referrer,
    });

    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(MEASUREMENT_ID);
    document.head.appendChild(script);
    initialized = true;
  }

  if (lastPage === path) return;
  sentOnPage.clear();
  browser.gtag?.("set", {
    page_location: location,
    page_title: title,
    page_referrer: referrer,
  });
  browser.gtag?.("event", "page_view", {
    page_location: location,
    page_title: title,
    page_referrer: referrer,
    send_to: MEASUREMENT_ID,
  });
  lastPage = path;
  if (path === "/blog") sendBlogEvent("blog_list_view", path, {});
  flushConversions(path);
  notifyTracking();
}


export function trackFreeMockClick() {
  // Public CTA only; never send exam answers, scores, account IDs or private URLs.
  if (allowAttribution()) sendBlogEvent("free_mock_cta_click", "/free-mock-test", {});
}
