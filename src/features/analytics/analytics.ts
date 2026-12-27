// The measurement ID is public configuration, not a secret.
export const MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_ID?.trim() ?? "";
export const CONSENT_KEY = "av-analytics-consent-v1";
export const CONSENT_EVENT = "av-analytics-consent-changed";

export function analyticsEnabled(hostname: string, id = MEASUREMENT_ID) {
  return /^G-[A-Z0-9]+$/.test(id) &&
    ["www.avartacademy.in", "avartacademy.in"].includes(hostname);
}

// Only public marketing pages; never checkout, accounts or learning routes.
export function publicPage(pathname: string): string | null {
  if (!pathname.startsWith("/")) return null;
  const path = pathname.replace(/\/+$/, "") || "/";
  if (["/", "/courses", "/about", "/contact", "/privacy-policy", "/terms", "/refund-policy"].includes(path)) {
    return path;
  }
  return /^\/courses\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) ? path : null;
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

export function stopTracking() {
  setTrackingDisabled(true);
  lastPage = null;
}

export function trackPublicPage(path: string) {
  if (!analyticsEnabled(window.location.hostname) || !publicPage(path)) return;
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
}
