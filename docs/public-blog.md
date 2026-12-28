# Public Blog — Phase 4

Apply after the backend blog migrations and public APIs (Phase 1–2), and use the
Angular Blog Management screen (Phase 3) to create and publish posts.

The Next.js frontend reads `API_BASE_URL` on the server using the existing
environment variable. No new public environment variables, browser proxy
rewrites, packages or database migrations are required.

- `/blog`: newest published articles, category filters, search and 12 per page.
- `/blog/[slug]`: article, cover, author, publication date, estimated reading
  time, contents for H2/H3 headings, assigned public courses and related posts.
- Backend is the authority for published status. No persistent blog cache:
  edits and unpublishing appear on subsequent server requests.
- Canonical metadata, Open Graph and Twitter metadata are present.
  Filter/search pages are noindex. Phase 5 adds sitemap entries and BlogPosting
  and breadcrumb structured data.

## Writing posts

Use the same safe Markdown subset as the editor preview: paragraphs, headings,
flat unordered/ordered lists, strong/emphasis, inline code, fenced code, quotes,
horizontal rules, links and standalone ImageKit images. Raw HTML renders as
text, not markup. External links must use HTTPS; relative links starting with a
single slash are permitted. Only HTTPS ImageKit images are rendered. Nested
Markdown, tables, complex link syntax and arbitrary embedded HTML are not
supported. Reading time is an estimate at 200 whitespace-delimited words/minute.

## Verify

```powershell
node --test scripts/test-blog-public.mjs
npm run lint
npm run build
npm run dev
```

1. Publish an article with a category, cover, excerpt and content. Assign a
   published public course if desired.
2. Open http://localhost:3000/blog from the website navigation or footer.
3. Search and filter articles, open an article, try its contents links and check
   recommended courses. Check a mobile viewport and an empty search.
4. Archive a test article in the admin and request its public URL again; it
   should become unavailable. If the API is down, the route shows a retry error
   instead of presenting it as an empty blog.
