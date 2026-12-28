# Blog Analytics — Phase 6

Uses the existing GA4 integration, measurement ID and optional analytics consent.
No new dependencies, environment variables, migrations or backend changes.
The consent key is bumped to v2 because event scope has expanded: previous
choices are not carried over and visitors are asked again.

## Events

| Event | When | Custom parameters |
| --- | --- | --- |
| page_view | Public route view; /blog and /blog/:slug now included | existing sanitized page location |
| blog_list_view | Navigation to the blog listing | none |
| blog_article_view | Successfully rendered published article (once per tracked visit) | blog_slug |
| blog_article_engaged | At least 30 seconds visible and 75% of article body reached (once per tracked visit) | blog_slug |
| blog_course_click | Click a recommended course link | blog_slug, course_slug |
| blog_course_purchase | Verified positive-value online purchase of the referred course, reported on a later public page | blog_slug, course_slug |

Engagement is an estimate, not proof that someone read the article. Generic
page views may include an unavailable URL during client navigation; use
blog_article_view for published-article views. Search text, filter query strings,
hashes and student/payment identifiers are excluded. Custom slug parameters
are limited to 100 characters; page location still identifies longer article slugs.

## Purchase attribution

A consented same-tab click on a recommended course saves the last article/course
pair with a 30-minute eligibility window. A backend-verified paid order with
active access, positive price and the same course is queued in browser session
storage. Verification/reconciliation only: no gateway callback alone, free
enrollment, admin enrollment, refund or existing access is counted. Local
order UUIDs are used only for duplicate suppression; they never go to GA.

Checkout and account pages remain outside the analytics allowlist. The queued
event is sent only on the next eligible public page in the same tab within 30
minutes of verification, if consent is still accepted. Repeated verification
or page refresh is suppressed, and consent withdrawal clears queued data.
Attribution is best-effort: students who never return to a public page during
the window, use another tab/device, decline tracking, block storage, or leave
before the verified response will not be counted. Expired storage becomes
ineligible and is pruned on later writes; it can remain until the tab closes.
This is a custom **conversion count**, not GA ecommerce revenue or a replacement
for backend payment records. No payment totals, coupon codes or IDs are sent.

## Google Analytics configuration

Keep Enhanced measurement disabled for this stream, as previously configured.
After deploying to an approved production domain:

1. Accept analytics and visit /blog, an article, scroll and stay visible at
   least 30 seconds, then click a recommended course.
2. In GA → Reports → Realtime, locate the event names above. Use DebugView
   with Google Tag Assistant if necessary.
3. Admin → Data display → Custom definitions → Create custom dimension:
   - Name: Blog slug; Scope: Event; Event parameter: blog_slug.
   - Name: Course slug; Scope: Event; Event parameter: course_slug.
4. Admin → Data display → Events, mark blog_course_purchase as a key event
   when present. Do not duplicate or convert it into the built-in GA purchase
   event. GA standard reporting can take time to update.
5. Use an Events/Explorations report grouped by Blog slug with Event name
   filtered to views, engagement, clicks, or conversions. Compare counts
   rather than interpreting them as total verified revenue or unique visitors.

## Verification

    node --test scripts/test-analytics.mjs scripts/test-blog-public.mjs
    npm run lint
    npm run build

Localhost does not send live analytics by design. Tests mock the tag and
browser storage. Production test only with a legitimate, consented purchase;
do not use real payments solely for analytics testing. Confirm the updated
privacy-policy wording before deploying.
