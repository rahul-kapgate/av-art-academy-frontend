import Image from "next/image";
import Link from "next/link";
import { articleHref, formatBlogDate, safeImage, type BlogCard } from "./model";
import { parseInline, type Block } from "./markdown";

export function BlogCover({ url, alt, priority = false }: { url: string | null; alt: string; priority?: boolean }) {
  const src = safeImage(url);
  return <div className="relative aspect-video overflow-hidden bg-linear-to-br from-[#101d37] to-[#1a3062]">
    {src ? <Image src={src} alt={alt} fill unoptimized loading={priority ? "eager" : "lazy"} className="object-cover" />
      : <div className="grid h-full place-items-center text-slate-400"><span>AV Art Academy</span></div>}
  </div>;
}

export function BlogCardView({ blog }: { blog: BlogCard }) {
  return <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#101A34] transition-colors hover:border-cyan-400/50">
    <Link href={articleHref(blog.slug)} tabIndex={-1} aria-hidden="true">
      <BlogCover url={blog.coverUrl} alt="" />
    </Link>
    <div className="flex flex-1 flex-col p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
        <span className="font-semibold text-cyan-300">{blog.category.name}</span>
        <time dateTime={blog.publishedAt}>{formatBlogDate(blog.publishedAt)}</time>
      </div>
      <h2 className="mt-3 text-xl font-bold leading-snug text-white">
        <Link href={articleHref(blog.slug)} className="hover:text-cyan-300">{blog.title}</Link>
      </h2>
      <p className="mt-3 line-clamp-3 break-words text-sm leading-6 text-slate-300">{blog.excerpt}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-5">
        <span className="text-xs text-slate-400">{blog.authorName}</span>
        <Link href={articleHref(blog.slug)} className="text-sm font-semibold text-cyan-300 hover:text-white" aria-label={`Read ${blog.title}`}>Read article →</Link>
      </div>
    </div>
  </article>;
}

function InlineText({ text }: { text: string }) {
  return <>{parseInline(text).map((part, index) => {
    switch (part.kind) {
      case "bold": return <strong key={index} className="font-semibold text-white">{part.text}</strong>;
      case "italic": return <em key={index}>{part.text}</em>;
      case "code": return <code key={index} className="rounded bg-white/10 px-1 text-cyan-200">{part.text}</code>;
      case "link": return <a key={index} href={part.href} className="break-words text-cyan-300 underline underline-offset-4" {...(part.href.startsWith("https:") ? {target: "_blank", rel: "noopener noreferrer"} : {})}>{part.text}</a>;
      default: return <span key={index}>{part.text}</span>;
    }
  })}</>;
}
export function ArticleBody({ blocks }: { blocks: Block[] }) {
  return <div className="space-y-5 break-words text-base leading-8 text-slate-300 sm:text-lg">
    {blocks.map((block, index) => {
      switch (block.kind) {
        case "heading": {
          const Heading = (["h2", "h3", "h4", "h5", "h6"] as const)[block.level - 2];
          return <Heading key={index} id={block.id} className={`scroll-mt-28 pt-4 font-bold tracking-tight text-white ${block.level === 2 ? "text-2xl sm:text-3xl" : "text-xl"}`}><InlineText text={block.text} /></Heading>;
        }
        case "paragraph": return <p key={index}><InlineText text={block.text} /></p>;
        case "quote": return <blockquote key={index} className="rounded-r-xl border-l-4 border-cyan-400 bg-cyan-400/5 px-5 py-3 italic"><InlineText text={block.text} /></blockquote>;
        case "code": return <pre key={index} className="overflow-x-auto rounded-xl border border-white/10 bg-[#080D1D] p-4 text-sm"><code>{block.text}</code></pre>;
        case "rule": return <hr key={index} className="border-white/10" />;
        case "image": return <figure key={index} className="overflow-hidden rounded-xl"><BlogCover url={block.url} alt={block.alt} />{block.alt && <figcaption className="mt-2 text-center text-sm text-slate-400">{block.alt}</figcaption>}</figure>;
        case "list": {
          const List = block.ordered ? "ol" : "ul";
          return <List key={index} {...(block.ordered ? {start: block.start} : {})} className={`space-y-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"} marker:text-cyan-300`}>{block.items.map((item, i) => <li key={i}><InlineText text={item} /></li>)}</List>;
        }
      }
    })}
  </div>;
}
