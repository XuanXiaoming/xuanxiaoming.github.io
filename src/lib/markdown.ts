/**
 * Small, dependency-free Markdown renderer for blog posts.
 *
 * Everything is HTML-escaped before any formatting is applied, so post bodies
 * can never inject markup. Supported syntax mirrors the letterpress prose
 * styles: paragraphs, ### headings, > quotes, - / 1. lists, ``` code fences,
 * --- rules, plus inline **bold**, *italic*, `code` and [links](https://…).
 */

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHref(raw: string): string | null {
  const url = raw.trim();
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(url)) return url;
  return null;
}

function renderInline(raw: string): string {
  let s = escapeHtml(raw);

  // Inline code first so its contents are not touched by other rules.
  const codeSlots: string[] = [];
  s = s.replace(/`([^`\n]+)`/g, (_m, code: string) => {
    const token = `\u0000CODE${codeSlots.length}\u0000`;
    codeSlots.push(`<code>${code}</code>`);
    return token;
  });

  // Images before links. Uploaded images carry "#w=<n>&h=<n>" so the lazy
  // placeholder can reserve the exact aspect ratio and avoid layout shift.
  const imgSlots: string[] = [];
  s = s.replace(/!\[([^\]\n]*)\]\(([^)\s]+)\)/g, (match, alt: string, url: string) => {
    const href = safeHref(url);
    if (!href) return match;
    const wMatch = url.match(/[#&](?:amp;)?w=(\d{1,5})/);
    const hMatch = url.match(/[#&](?:amp;)?h=(\d{1,5})/);
    const w = wMatch ? Number(wMatch[1]) : 0;
    const h = hMatch ? Number(hMatch[1]) : 0;
    let tag: string;
    if (w >= 16 && h >= 16 && w <= 20000 && h <= 20000) {
      tag =
        `<figure class="prose-figure"><span class="prose-img-frame" style="aspect-ratio:${w} / ${h}">` +
        `<img src="${href}" alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` +
        `</span></figure>`;
    } else {
      tag = `<img class="prose-img" src="${href}" alt="${alt}" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
    }
    const token = `\u0000IMG${imgSlots.length}\u0000`;
    imgSlots.push(tag);
    return token;
  });

  // [text](url)
  s = s.replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (match, label: string, url: string) => {
    const href = safeHref(url);
    if (!href) return match;
    const external = /^https?:\/\//i.test(href);
    return `<a href="${href}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
  });

  s = s.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");
  s = s.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");

  s = s.replace(/\u0000IMG(\d+)\u0000/g, (_m, i: string) => imgSlots[Number(i)] ?? "");
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_m, i: string) => codeSlots[Number(i)] ?? "");
  return s;
}

const RE_FENCE = /^\s*```/;
const RE_HEADING = /^(#{1,4})\s+(.+?)\s*#*\s*$/;
const RE_HR = /^\s*([-*_])(\s*\1){2,}\s*$/;
const RE_UL = /^\s*[-*+]\s+(.*)$/;
const RE_OL = /^\s*\d+[.)]\s+(.*)$/;
const RE_QUOTE = /^\s*>\s?(.*)$/;

function renderBlocks(source: string): string {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: string[] = [];
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];

  const flushPara = () => {
    if (!para.length) return;
    out.push(`<p>${para.map(renderInline).join("<br>")}</p>`);
    para = [];
  };
  const flushList = () => {
    if (!list) return;
    out.push(`<${list.type}>${list.items.map((it) => `<li>${renderInline(it)}</li>`).join("")}</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (!quote.length) return;
    out.push(`<blockquote>${renderBlocks(quote.join("\n"))}</blockquote>`);
    quote = [];
  };
  const flushAll = () => {
    flushPara();
    flushList();
    flushQuote();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (RE_FENCE.test(line)) {
      flushAll();
      const code: string[] = [];
      i++;
      while (i < lines.length && !RE_FENCE.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      out.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
      continue;
    }

    const quoteMatch = line.match(RE_QUOTE);
    if (quoteMatch) {
      flushPara();
      flushList();
      quote.push(quoteMatch[1]);
      continue;
    }
    flushQuote();

    if (!line.trim()) {
      flushPara();
      flushList();
      continue;
    }

    // 4-space / tab indented code block (classic Markdown, common in migrated posts).
    if (!para.length && !list && !quote.length && /^( {4}|\t)/.test(line)) {
      const code: string[] = [];
      while (i < lines.length) {
        const current = lines[i];
        if (/^( {4}|\t)/.test(current)) {
          code.push(current.replace(/^( {4}|\t)/, ""));
          i++;
          continue;
        }
        if (!current.trim()) {
          let j = i + 1;
          while (j < lines.length && !lines[j].trim()) j++;
          if (j < lines.length && /^( {4}|\t)/.test(lines[j])) {
            code.push("");
            i++;
            continue;
          }
        }
        break;
      }
      i--;
      out.push(`<pre><code>${escapeHtml(code.join("\n").replace(/\s+$/, ""))}</code></pre>`);
      continue;
    }

    if (RE_HR.test(line)) {
      flushPara();
      flushList();
      out.push("<hr>");
      continue;
    }

    const heading = line.match(RE_HEADING);
    if (heading) {
      flushPara();
      flushList();
      // Post titles are the page h1; content headings start at h2.
      const level = Math.max(2, Math.min(4, heading[1].length));
      out.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      continue;
    }

    const ul = line.match(RE_UL);
    if (ul && !RE_HR.test(line)) {
      flushPara();
      if (list && list.type !== "ul") flushList();
      if (!list) list = { type: "ul", items: [] };
      list.items.push(ul[1]);
      continue;
    }

    const ol = line.match(RE_OL);
    if (ol) {
      flushPara();
      if (list && list.type !== "ol") flushList();
      if (!list) list = { type: "ol", items: [] };
      list.items.push(ol[1]);
      continue;
    }

    flushList();
    para.push(line.trim());
  }

  flushAll();
  return out.join("\n");
}

export function renderMarkdown(source: string): string {
  if (!source || !source.trim()) return "";
  return renderBlocks(source);
}

/** Strip Markdown syntax and return readable plain text. */
export function plainText(source: string): string {
  return source
    .replace(/\r\n?/g, "\n")
    .replace(/^\s*```[\s\S]*?^\s*```\s*$/gm, " ")
    .replace(/^\s{0,3}(#{1,4}|>)\s?/gm, "")
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_~`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function makeExcerpt(body: string, max = 118): string {
  const text = plainText(body);
  const chars = Array.from(text);
  if (chars.length <= max) return text;
  return chars.slice(0, max).join("").trimEnd() + "……";
}

export function countChars(source: string): number {
  return Array.from(plainText(source).replace(/\s/g, "")).length;
}

export function readingMinutes(source: string): number {
  return Math.max(1, Math.round(countChars(source) / 400));
}
