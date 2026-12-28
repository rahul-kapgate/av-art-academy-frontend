# Google Analytics 4

This integration uses Google's tag directly, without npm dependencies.
It is enabled only on the AV Art Academy production domains in a production
build with a valid measurement ID.

## Setup

1. In Google Analytics, open Admin → Data streams → AV Art Academy Website.
   Turn off Enhanced measurement for this stream (including history-based
   page changes, form interactions and site search). The website sends
   sanitized public page views itself; automatic measurement can duplicate
   them or collect URLs outside the intended scope. Disable Google Signals
   and advertising personalization if enabled in the property.
2. In Vercel project settings → Environment Variables, add
   `NEXT_PUBLIC_GA_ID=G-D177JGNTCB` for Production only.
3. Redeploy. Next.js inlines public environment variables at build time.
4. Open the deployed site, accept analytics, navigate Home → Courses →
   a course detail. Check Reports → Realtime for page_view events.
5. Decline analytics in a fresh browser profile: the Google tag must not load.
   From Privacy Policy → Cookies & Local Storage, disable analytics and check
   that further analytics requests stop. Previously created GA cookies may
   remain until they expire or are cleared in browser settings.

## Scope

Manual public page views and optional blog events (see [Blog Analytics](blog-analytics.md)).
No page views or tag activity are intentionally sent on checkout, My Courses,
account or exam routes. A confirmed blog-referred paid enrollment can queue a
limited conversion event on a later public visit, without order/payment
identifiers or amounts. Query strings and
fragments are excluded. Referrers are limited to the external origin on first entry or previously
tracked public pages in the same browser session. Campaign query parameters
are not included, reducing campaign attribution detail. GA may block tracking through a browser extension.
Localhost and Vercel preview hostnames do not send analytics.

Changing the analytics preference does not affect login or enrollment.
Do not add student emails, names, phone numbers, tokens, answers or payment
credentials to tracking events. Confirm the updated privacy-policy wording
before deploying. Full ecommerce revenue reporting and signup event tracking are separate future work.
