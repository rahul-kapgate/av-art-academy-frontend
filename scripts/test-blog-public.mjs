import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";
import { after, test } from "node:test";
import ts from "typescript";

// Compile the dependency-free helpers using the project's TypeScript compiler.
const temp = mkdtempSync(join(tmpdir(), "av-blog-test-"));
after(() => rmSync(temp, { recursive: true, force: true }));
for (const name of ["model", "markdown", "seo"]) {
  const source = readFileSync(new URL(`../src/features/blog/${name}.ts`, import.meta.url), "utf8");
  writeFileSync(join(temp, `${name}.js`), ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText);
}
const require = createRequire(join(temp, "test.cjs"));
const { parseBlogQuery, blogHref, safeLink, safeImage, validSlug, formatBlogDate } = require("./model.js");
const { parseMarkdown, parseInline, readingMinutes } = require("./markdown.js");
const { isoDate, blogSitemapEntries, blogPosting } = require("./seo.js");

test("normalizes and constrains public filters; changes preserve other filters", () => {
  assert.deepEqual(parseBlogQuery({page:"2",search:" sketch ",category:"exam-tips"}), {page:2,search:"sketch",category:"exam-tips"});
  assert.deepEqual(parseBlogQuery({page:"1e8",search:["a","b"],category:"../admin"}), {page:1,search:"",category:""});
  assert.equal(parseBlogQuery({search:"a".repeat(300)}).search.length,180);
  assert.equal(blogHref({page:2,search:"art & design",category:"exam-tips"}),"/blog?page=2&category=exam-tips&search=art+%26+design");
  assert.equal(blogHref({page:1,search:"",category:""}),"/blog");
  assert.equal(validSlug("bad/slug"),false);
});
test("unsafe links and external images are blocked", () => {
  for (const url of ["javascript:alert(1)", "data:text/html,X", "//bad.example", "/\\evil", "https://a:b@evil.com", "/\n/evil"]) assert.equal(safeLink(url),null);
  assert.equal(safeLink("/courses/art"),"/courses/art");
  assert.equal(safeLink("https://example.com/"),"https://example.com/");
  assert.equal(safeImage("https://ik.imagekit.io.evil.example/a"),null);
  assert.equal(safeImage("https://example.com/a"),null);
  assert.equal(safeImage("https://ik.imagekit.io/avartacademy/a.webp"),"https://ik.imagekit.io/avartacademy/a.webp");
});
test("headings have unique ids, including repeated and non-English headings", () => {
  const blocks = parseMarkdown("# Draw\n## Draw\n## Draw-2\n## कला");
  assert.equal(new Set(blocks.map(block => block.id)).size,4);
  assert.equal(blocks[0].level,2);
  assert.match(blocks[3].id,/कला/);
});
test("renders supported block types with order and treats HTML as text", () => {
  const blocks = parseMarkdown("## Heading\n\nParagraph <script>alert(1)</script>\n\n- One\n- Two\n\n3. Three\n4. Four\n\n> Quote\n\n```js\nconst x = 1;\n```\n\n---\n\n![Art](https://ik.imagekit.io/avartacademy/a.webp)");
  assert.deepEqual(blocks.map(block => block.kind),["heading","paragraph","list","list","quote","code","rule","image"]);
  assert.equal(blocks[1].text,"Paragraph <script>alert(1)</script>");
  assert.equal(blocks[3].start,3);
  assert.equal(blocks[5].text,"const x = 1;");
  assert.deepEqual(parseMarkdown("![bad](https://evil.example/a)"), [{kind:"paragraph",text:"bad"}]);
});
test("inline formatting keeps text and does not output unsafe link tokens", () => {
  assert.deepEqual(parseInline("**bold** *italic* `code` [course](/courses) [unsafe](javascript:alert(1))").filter(part=>part.kind!=="text").map(part=>part.kind),["bold","italic","code","link"]);
  assert.equal(parseInline("<img src=x onerror=bad>").every(part=>part.kind==="text"),true);
});
test("date and estimated reading time", () => {
  assert.match(formatBlogDate("2026-12-27T20:00:00Z"),/28 Dec 2026/);
  assert.equal(formatBlogDate("invalid"),"");
  assert.equal(readingMinutes("word ".repeat(201)),2);
});

test("sitemap entries are canonical, deduplicated and use real modification dates", () => {
  const rows = [
    {slug:"drawing-tips",updatedAt:"2026-12-28T05:00:00Z"},
    {slug:"drawing-tips",updatedAt:"2026-12-28T06:00:00Z"},
    {slug:"second-article",updatedAt:"invalid"},
    {slug:"../admin",updatedAt:"2026-12-28T05:00:00Z"},
    {slug:"categories",updatedAt:"2026-12-28T05:00:00Z"},
  ];
  assert.deepEqual(blogSitemapEntries(rows, path => "https://www.avartacademy.in"+path), [
    {url:"https://www.avartacademy.in/blog/drawing-tips",lastModified:"2026-12-28T06:00:00.000Z"},
    {url:"https://www.avartacademy.in/blog/second-article"},
  ]);
  assert.equal(isoDate(null), undefined);
});
test("BlogPosting uses actual displayed article information and trusted images only", () => {
  const blog = {slug:"drawing-tips",title:"Drawing tips",excerpt:"Practice art",authorName:"AV Art Academy",
    publishedAt:"2026-12-28T05:00:00Z", updatedAt:"2026-12-28T06:00:00Z",
    coverUrl:"https://ik.imagekit.io/avartacademy/blog/cover.webp",category:{name:"Drawing"}};
  const data = blogPosting(blog,"https://www.avartacademy.in","AV Art Academy","/logo.jpeg");
  assert.equal(data["@type"],"BlogPosting");
  assert.equal(data.mainEntityOfPage["@id"],"https://www.avartacademy.in/blog/drawing-tips");
  assert.equal(data.headline,blog.title);
  assert.equal(data.author["@type"],"Organization");
  assert.equal(data.publisher.logo.url,"https://www.avartacademy.in/logo.jpeg");
  assert.equal(data.dateModified,"2026-12-28T06:00:00.000Z");
  assert.deepEqual(data.image,[blog.coverUrl]);
  const person = blogPosting({...blog,authorName:"Vickey Sir",coverUrl:"https://invalid.example/photo.webp"},"https://www.avartacademy.in","AV Art Academy","/logo.jpeg");
  assert.equal(person.author["@type"],"Person");
  assert.equal(Object.hasOwn(person,"image"),false);
});
