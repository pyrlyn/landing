// Turns a project Markdown body into the structured pieces the page template renders.
import { codeBlock } from "@pyrlyn/brand/landing/lib/code-block.ts";
import { Marked, type Tokens } from "marked";
import { esc, safeHref, safeHtml } from "./html.ts";
import { normalizeMdInline, normalizeToken } from "./names.ts";

const md = new Marked({ gfm: true });
md.use({
  walkTokens: normalizeToken,
  renderer: {
    code({ text, lang }: Tokens.Code) {
      return codeBlock(text, lang === "powershell" ? "powershell" : lang || "bash");
    },
    link({ href, tokens }: Tokens.Link) {
      const text = this.parser.parseInline(tokens);
      const out = safeHref(href);
      const ext = /^https?:/.test(out);
      return `<a href="${esc(out)}"${ext ? ' rel="noopener"' : ""}>${text}</a>`;
    },
    image({ href, text }: Tokens.Image) {
      return `<img src="${esc(safeHref(href))}" alt="${esc(text)}" loading="lazy" decoding="async">`;
    },
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return safeHtml(text);
    },
  },
});

export const renderMd = (src: string) => md.parse(src, { async: false }) as string;
export const renderInline = (src: string) => md.parseInline(src, { async: false }) as string;

/** Split the body on H2 headings. Keys are lowercased heading text. */
export function splitSections(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  const clean = body.replace(/<!--[\s\S]*?-->/g, "");
  const parts = clean.split(/^##\s+/m);
  for (const part of parts.slice(1)) {
    const nl = part.indexOf("\n");
    out[part.slice(0, nl).trim().toLowerCase()] = part.slice(nl + 1).trim();
  }
  return out;
}

export interface Feature { name: string; html: string }

/** `- **Name.** description` bullets → cards. */
export function parseFeatures(src = ""): Feature[] {
  const items = src.split(/^\s*-\s+/m).map((s) => s.trim()).filter(Boolean);
  return items.map((item) => {
    const text = item.replace(/\s*\n\s*/g, " ");
    const m = text.match(/^\*\*(.+?)\*\*\s*[—–-]?\s*(.*)$/);
    const name = (m ? m[1] : text.split(".")[0]).replace(/[.:]\s*$/, "");
    return { name: normalizeMdInline(name), html: renderInline(m ? m[2] : text) };
  });
}

export interface UsageGroup { caption: string; code: string; lang: string }

/** Paragraph followed by a code fence → captioned usage card. */
export function parseUsage(src = ""): UsageGroup[] {
  const groups: UsageGroup[] = [];
  let caption = "";
  for (const t of md.lexer(src)) {
    if (t.type === "paragraph") caption = renderInline((t as Tokens.Paragraph).text.replace(/\s*\n\s*/g, " "));
    if (t.type === "code") {
      groups.push({ caption, code: (t as Tokens.Code).text, lang: (t as Tokens.Code).lang || "bash" });
      caption = "";
    }
  }
  return groups;
}

export interface LinkItem { label: string; href: string }

/** Links bullets `Label: <url>`; the License bullet is dropped (the site renders one shared license block). */
export function parseLinks(src = ""): LinkItem[] {
  return src
    .split(/^\s*-\s+/m)
    .map((s) => s.trim().replace(/\s*\n\s*/g, " "))
    .filter((s) => s && !/^licen[cs]e/i.test(s))
    .map((s) => {
      const m = s.match(/^(.+?):\s*<?(https?:\/\/[^\s>]+)>?/) ?? s.match(/^\[(.+?)\]\((https?:\/\/[^)]+)\)/);
      return m ? { label: normalizeMdInline(m[1].trim()), href: m[2] } : null;
    })
    .filter((x): x is LinkItem => !!x);
}
