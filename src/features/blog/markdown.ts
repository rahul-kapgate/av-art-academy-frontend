import { safeLink, safeImage } from "./model";

export type Block =
  | { kind: "heading"; level: number; text: string; id: string }
  | { kind: "paragraph" | "quote" | "code"; text: string }
  | { kind: "list"; ordered: boolean; items: string[]; start: number }
  | { kind: "rule" }
  | { kind: "image"; alt: string; url: string };

export type Inline =
  | { kind: "text" | "bold" | "italic" | "code"; text: string }
  | { kind: "link"; text: string; href: string };

// Deliberately small Markdown subset. All text is rendered as React text nodes.
export function parseInline(text: string): Inline[] {
  const pattern = /\[([^\]\n]+)\]\(([^)\s]+)\)|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|`([^`\n]+)`/g;
  const parts: Inline[] = [];
  let end = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index!;
    if (index > end) parts.push({ kind: "text", text: text.slice(end, index) });
    const [, label, target, bold, italic, code] = match;
    if (label !== undefined) {
      const href = safeLink(target);
      parts.push(href ? { kind: "link", text: label, href } : { kind: "text", text: label });
    } else if (bold !== undefined) parts.push({ kind: "bold", text: bold });
    else if (italic !== undefined) parts.push({ kind: "italic", text: italic });
    else parts.push({ kind: "code", text: code });
    end = index + match[0].length;
  }
  if (end < text.length) parts.push({ kind: "text", text: text.slice(end) });
  return parts;
}

const heading = /^(#{1,6})\s+(.+)$/;
const list = /^(?:([-+*])|(\d{1,6})\.)\s+(.+)$/;
const rule = /^(?:-{3,}|\*{3,}|_{3,})$/;
const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  const ids = new Set<string>();
  let i = 0;
  const boundary = (line: string) => !line || heading.test(line) || list.test(line) ||
    rule.test(line) || line.startsWith(">") || line.startsWith("```") || image.test(line);
  while (i < lines.length) {
    const line = lines[i++].trim();
    if (!line) continue;
    const h = heading.exec(line);
    if (h) {
      const base = "section-" + (h[2].normalize("NFKC").toLowerCase().replace(new RegExp("[^\\p{L}\\p{N}\\p{M}]+", "gu"), "-").replace(/^-|-$/g, "") || "heading");
      let id = base;
      let suffix = 2;
      while (ids.has(id)) id = `${base}-${suffix++}`;
      ids.add(id);
      blocks.push({ kind: "heading", level: Math.max(2, h[1].length), text: h[2], id });
    } else if (line.startsWith("```")) {
      const code: string[] = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push({ kind: "code", text: code.join("\n") });
    } else if (rule.test(line)) blocks.push({ kind: "rule" });
    else if (line.startsWith(">")) {
      const quote = [line.replace(/^>\s?/, "")];
      while (i < lines.length && lines[i].trim().startsWith(">")) quote.push(lines[i++].trim().replace(/^>\s?/, ""));
      blocks.push({ kind: "quote", text: quote.join(" ") });
    } else {
      const img = image.exec(line);
      if (img) {
        const url = safeImage(img[2]);
        blocks.push(url ? { kind: "image", alt: img[1], url } : { kind: "paragraph", text: img[1] });
        continue;
      }
      const item = list.exec(line);
      if (item) {
        const ordered = Boolean(item[2]);
        const items = [item[3]];
        while (i < lines.length) {
          const next = list.exec(lines[i].trim());
          if (!next || Boolean(next[2]) !== ordered) break;
          items.push(next[3]); i++;
        }
        blocks.push({ kind: "list", ordered, items, start: ordered ? Number(item[2]) : 1 });
      } else {
        const paragraph = [line];
        while (i < lines.length && !boundary(lines[i].trim())) paragraph.push(lines[i++].trim());
        blocks.push({ kind: "paragraph", text: paragraph.join(" ") });
      }
    }
  }
  return blocks;
}
export function readingMinutes(source: string) {
  const words = source.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}
