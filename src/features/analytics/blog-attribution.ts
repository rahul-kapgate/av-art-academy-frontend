// Same-tab, last recommended-course click attribution. Session storage only;
// no identifiers or price data are included in the analytics event.
export const BLOG_ATTRIBUTION_KEY = "av-blog-attribution-v1";
const TTL = 30 * 60 * 1000;
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMIT = 20;

export type Referral = { blogSlug: string; courseSlug: string; clickedAt: number };
type Conversion = Referral & { orderId: string; recordedAt: number; sent: boolean };
type Attribution = { referral: Referral | null; conversions: Conversion[] };
export type VerifiedCheckout = {
  orderId: string; status: string; orderStatus: string; paymentStatus: string;
  accessStatus: string; finalAmountPaise: string; paidPaise: string;
};

export function validAnalyticsSlug(value: unknown): value is string {
  return typeof value === "string" && value.length <= 200 && SLUG.test(value);
}
function recent(value: unknown, now: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value <= now && now - value < TTL;
}
function isReferral(value: unknown, now: number): value is Referral {
  if (!value || typeof value !== "object") return false;
  const row = value as Partial<Referral>;
  return validAnalyticsSlug(row.blogSlug) && validAnalyticsSlug(row.courseSlug) && recent(row.clickedAt, now);
}
function read(storage: Storage, now: number): Attribution {
  try {
    const parsed = JSON.parse(storage.getItem(BLOG_ATTRIBUTION_KEY) || "null");
    const referral = isReferral(parsed?.referral, now) ? parsed.referral : null;
    const conversions = Array.isArray(parsed?.conversions) ? parsed.conversions.filter((row: unknown): row is Conversion => {
      if (!row || typeof row !== "object") return false;
      const item = row as Partial<Conversion>;
      return validAnalyticsSlug(item.blogSlug) && validAnalyticsSlug(item.courseSlug) &&
        typeof item.orderId === "string" && UUID.test(item.orderId) &&
        typeof item.clickedAt === "number" && recent(item.recordedAt, now) && typeof item.sent === "boolean";
    }).slice(-LIMIT) : [];
    return { referral, conversions };
  } catch { return { referral: null, conversions: [] }; }
}
function write(storage: Storage, state: Attribution) {
  try { storage.setItem(BLOG_ATTRIBUTION_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function clearBlogAttribution(storage: Storage) {
  try { storage.removeItem(BLOG_ATTRIBUTION_KEY); } catch { /* Storage unavailable. */ }
}
export function rememberBlogClick(storage: Storage, blogSlug: string, courseSlug: string, now: number) {
  if (!validAnalyticsSlug(blogSlug) || !validAnalyticsSlug(courseSlug)) return false;
  const state = read(storage, now);
  return write(storage, {...state, referral: { blogSlug, courseSlug, clickedAt: now }});
}
export function rememberVerifiedPurchase(storage: Storage, courseSlug: string, order: VerifiedCheckout, now: number) {
  if (!validAnalyticsSlug(courseSlug) || !UUID.test(order.orderId) ||
      order.status !== "paid" || order.orderStatus !== "confirmed" ||
      order.paymentStatus !== "paid" || order.accessStatus !== "active" ||
      !/^\d+$/.test(order.finalAmountPaise) || !/^\d+$/.test(order.paidPaise) ||
      (!Number.isSafeInteger(Number(order.finalAmountPaise)) || !Number.isSafeInteger(Number(order.paidPaise))) ||
      Number(order.finalAmountPaise) <= 0 || Number(order.paidPaise) < Number(order.finalAmountPaise)) return false;
  const state = read(storage, now);
  if (!state.referral || state.referral.courseSlug !== courseSlug ||
      state.conversions.some(row => row.orderId === order.orderId)) return false;
  // Consume attribution atomically with saving the queued event. The local
  // order ID is for suppression only and never passed to Google Analytics.
  const conversion = {...state.referral, orderId: order.orderId, recordedAt: now, sent:false};
  return write(storage, {referral: null, conversions: [...state.conversions, conversion].slice(-LIMIT)});
}
export function flushBlogPurchases(storage: Storage, now: number, send: (blogSlug: string, courseSlug: string) => void) {
  const state = read(storage, now);
  const unsent = state.conversions.filter(row => !row.sent);
  if (!unsent.length) return;
  // Persist sent status first: a refresh/repeated effect cannot queue twice.
  if (!write(storage, {...state, conversions: state.conversions.map(row => ({...row, sent:true}))})) return;
  for (const row of unsent) send(row.blogSlug, row.courseSlug);
}
