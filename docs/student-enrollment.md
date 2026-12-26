# Phase 7 — Student enrollment and checkout

## Run locally

Apply to the Next.js frontend (not the Angular admin or Express backend).
The backend must include enrollment phases 1–5, and its migrations must already
be applied. No new frontend packages or database migrations are needed.

Keep the existing frontend configuration:

```dotenv
API_BASE_URL=http://localhost:5000
```

Use the backend **origin**, not a URL ending in /api/v1. The existing
same-origin Next.js rewrite forwards the specific auth and student API paths.
The Razorpay public key is returned with the server-created order. Do not add
a Razorpay secret or webhook secret to the frontend environment.

In development the backend reads RAZORPAY_TEST_KEY_ID,
RAZORPAY_TEST_KEY_SECRET and RAZORPAY_TEST_WEBHOOK_SECRET. Production reads
RAZORPAY_LIVE_KEY_ID, RAZORPAY_LIVE_KEY_SECRET and RAZORPAY_LIVE_WEBHOOK_SECRET.
Use the test environment first; never mix gateway environments.

```sh
npm install
npm run dev
node --experimental-strip-types --test scripts/test-student-checkout.mjs
npm run build
```

## Manual acceptance tests (test database / Razorpay test keys only)

| Scenario | Expected outcome |
| --- | --- |
| Guest opens a course | Login CTA; no protected request or order creation until sign-in |
| Free course | Click Enroll for Free; one enrollment; My Courses shows active access |
| Paid course | Continue locks the server price, then an explicit Pay button opens Razorpay |
| Coupon | Apply valid/invalid coupon; edit or remove before locking the order |
| 100% coupon | Backend confirms a zero-payable enrollment; no Razorpay popup |
| Close checkout or failed attempt | Check status; resume same order, never create another payment order |
| Captured payment | Verified backend status paid and active; only then show active access |
| Authorized but not captured | Awaiting confirmation; no additional Pay action |
| Callback or network failure | Reconcile the existing order; do not assume payment failed |
| Refresh/revisit | Pending online enrollment resumes through My Courses |
| Admin installment enrollment | See agreed amount, paid, remaining, installment due dates and access status; no online installment payment |
| Revoked or expired enrollment | Display status and support link; do not offer new checkout |
| Switch accounts | No previous student's enrollment data should appear |

The payment SDK is loaded only when the user clicks Pay, from
https://checkout.razorpay.com/v1/checkout.js. The frontend never sends a
price, student ID or access status to the purchase API. It sends the
server-issued order's Razorpay callback to the verification endpoint.
The backend/webhook is authoritative. My Courses is an enrollment and
payment dashboard; student lesson delivery and test-taking screens are
separate features.
