# Blog SEO — Phase 5

Deploy the backend HEAD enhancement first, then this frontend patch. No new
packages, environment variables or database migrations. Keep existing
`API_BASE_URL` and `NEXT_PUBLIC_SITE_URL` (canonical production origin
`https://www.avartacademy.in`).

- Article metadata uses admin SEO title/description, with article title/excerpt
  as fallback. Open Graph/Twitter use the actual ImageKit cover and author.
- BlogPosting and BreadcrumbList JSON-LD use actual visible article values;
  the academy is the publisher. Academy author names are organizations; other
  names are treated as people.
- Sitemap includes the blog landing page and published articles, traverses
  public API pagination (100 per page) and uses actual updated timestamps.
  Combined sitemap retains existing pages and courses. The blog sitemap result
  revalidates every five minutes, so archived articles may remain in it until
  background refresh. The article itself is checked on every direct request.
- Search and category URL variants are noindex. Clean, valid paginated listings
  have their own canonical. Out-of-range pages are noindex.
- Direct article GET/HEAD requests use a lightweight backend HEAD check to return
  real 404 for unavailable articles and 503 for backend errors. This adds one
  check per direct article request. In-app navigation uses the regular React
  boundary; a status change between the HEAD check and article fetch can still
  produce a streamed not-found response. No content is exposed by either path.

## Test locally

```powershell
node --test scripts/test-blog-public.mjs
npm run lint
npm run build
npm run dev
curl.exe -I http://localhost:3000/blog/your-published-slug
curl.exe -I http://localhost:3000/blog/nonexistent-article
curl.exe http://localhost:3000/sitemap.xml
```

Expect 200 for a published article and 404 for a nonexistent/archived one.
Check source of the published article for the canonical, OG image and JSON-LD.
Archive a test article and verify its URL immediately returns 404. Allow the
sitemap to revalidate, or restart the local server to recheck from a cold cache.

## After deployment

1. Visit the production sitemap at `https://www.avartacademy.in/sitemap.xml`.
2. Validate a published article using Google's Rich Results Test.
3. In Search Console > Sitemaps, submit `sitemap.xml` (if already submitted,
   Google can discover new entries on its next crawl).
4. Inspect the article URL, run a live test, and request indexing if desired.
   Indexing and rich results are not guaranteed.

If publishing more than 50,000 total sitemap URLs, split the sitemap before
expanding. No partial sitemap is returned on API errors.
