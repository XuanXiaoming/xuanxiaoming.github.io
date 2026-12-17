/**
 * Small, dependency-light Markdown renderer for blog posts.
 *
 * Everything is HTML-escaped before any formatting is applied (highlight.js
 * escapes code itself), so post bodies can never inject markup. Supported
 * syntax mirrors the letterpress prose styles: paragraphs, #…#### headings,
 * > quotes, - / 1. lists, 4-space indented and ``` fenced code blocks (with
 * syntax highlighting), --- rules, plus inline **bold**, *italic*,
 * `code`, [links](https://…) and ![images](url "optional caption").
 */

import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import go from "highlight.js/lib/languages/go";
import ini from "highlight.js/lib/languages/ini";
import java from "highlight.js/lib/languages/java";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import nginx from "highlight.js/lib/languages/nginx";
import plaintext from "highlight.js/lib/languages/plaintext";
import python from "highlight.js/lib/languages/python";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("dockerfile", dockerfile);
hljs.registerLanguage("go", go);
hljs.registerLanguage("ini", ini);
hljs.registerLanguage("java", java);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("nginx", nginx);
hljs.registerLanguage("plaintext", plaintext);
hljs.registerLanguage("python", python);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("yaml", yaml);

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

const LANGUAGE_ALIASES: Record<string, string> = {
  sh: "bash",
  shell: "bash",
  zsh: "bash",
  console: "bash",
  yml: "yaml",
  js: "javascript",
  ts: "typescript",
  py: "python",
  text: "plaintext",
  "plain text": "plaintext",
  txt: "plaintext",
  log: "plaintext",
  html: "xml",
  svg: "xml",
  properties: "ini",
  conf: "ini",
};

function detectLanguage(code: string): string {
  if (/^\s*</m.test(code)) return "xml";
  if (/\b(public|private|protected)\s+(static\s+)?(final\s+)?(class|interface|enum|void)\b/.test(code)) return "java";
  if (/^\s*(server|http|location|upstream|events)\s*\{/m.test(code)) return "nginx";
  if (/^\s*(server|http)\s*\{/m.test(code)) return "nginx";
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE\s+TABLE|ALTER\s+TABLE)\b/im.test(code)) return "sql";
  if (/^\s*[\[#][^\n]*$/m.test(code) && /=/.test(code)) return "ini";
  return "plaintext";
}

function resolveLanguage(rawInfo: string, code: string): string {
  const raw = rawInfo.trim().toLowerCase();
  if (raw) {
    const alias = LANGUAGE_ALIASES[raw] || raw;
    if (hljs.getLanguage(alias)) return alias;
    return "plaintext";
  }
  return detectLanguage(code);
}

function renderCodeBlock(code: string, rawInfo: string): string {
  const language = resolveLanguage(rawInfo, code);
  const label = (rawInfo.trim() || language).toLowerCase();
  let highlighted: string;
  if (language === "plaintext") {
    highlighted = escapeHtml(code);
  } else {
    try {
      highlighted = hljs.highlight(code, { language, ignoreIllegals: true }).value;
    } catch {
      highlighted = escapeHtml(code);
    }
  }
  const lineCount = Math.max(1, code.split("\n").length);
  const gutter = Array.from({ length: lineCount }, (_, i) => String(i + 1)).join("\n");
  return (
    `<div class="code-block" data-lang="${escapeHtml(label)}">` +
    `<div class="code-head"><span class="code-lang">${escapeHtml(label)}</span>` +
    `<button type="button" class="code-copy" data-code-copy aria-label="复制代码">复制</button></div>` +
    `<div class="code-body">` +
    `<pre class="code-gutter" aria-hidden="true">${gutter}</pre>` +
    `<pre class="code-content"><code class="hljs language-${language}">${highlighted}</code></pre>` +
    `</div></div>`
  );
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
  // Optional title: ![alt](url "caption") renders a <figcaption>.
  const imgSlots: string[] = [];
  s = s.replace(/!\[([^\]\n]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*?)&quot;)?\)/g, (match, alt: string, url: string, caption?: string) => {
    const href = safeHref(url);
    if (!href) return match;
    const wMatch = url.match(/[#&](?:amp;)?w=(\d{1,5})/);
    const hMatch = url.match(/[#&](?:amp;)?h=(\d{1,5})/);
    const w = wMatch ? Number(wMatch[1]) : 0;
    const h = hMatch ? Number(hMatch[1]) : 0;
    const hasVariants = /[#&](?:amp;)?v=1/.test(url);
    const cap = caption ? `<figcaption>${caption}</figcaption>` : "";
    let srcset = "";
    if (hasVariants && w >= 16) {
      const hashIndex = url.indexOf("#");
      const baseUrl = hashIndex === -1 ? url : url.slice(0, hashIndex);
      const dot = baseUrl.lastIndexOf(".");
      const stem = dot > 0 ? baseUrl.slice(0, dot) : baseUrl;
      const ext = dot > 0 ? baseUrl.slice(dot) : "";
      const candidates: string[] = [];
      if (w > 480) candidates.push(`${stem}-480${ext} 480w`);
      if (w > 960) candidates.push(`${stem}-960${ext} 960w`);
      candidates.push(`${baseUrl} ${w}w`);
      srcset = ` srcset="${candidates.join(", ")}" sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 1180px) calc(100vw - 360px), 720px"`;
    }
    let tag: string;
    if (w >= 16 && h >= 16 && w <= 20000 && h <= 20000) {
      tag =
        `<figure class="prose-figure"><span class="prose-img-frame" style="aspect-ratio:${w} / ${h}">` +
        `<img src="${href}"${srcset} alt="${alt}" width="${w}" height="${h}" loading="lazy" decoding="async" referrerpolicy="no-referrer">` +
        `</span>${cap}</figure>`;
    } else {
      tag = `<img class="prose-img" src="${href}"${srcset} alt="${alt}" loading="lazy" decoding="async" referrerpolicy="no-referrer">${cap}`;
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

const RE_FENCE = /^\s*```(.*)$/;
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

    const fence = line.match(RE_FENCE);
    if (fence) {
      flushAll();
      const info = fence[1].trim();
      const code: string[] = [];
      i++;
      while (i < lines.length && !RE_FENCE.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }
      out.push(renderCodeBlock(code.join("\n"), info));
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
      out.push(renderCodeBlock(code.join("\n").replace(/\s+$/, ""), ""));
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
  let section = 0;
  return renderBlocks(source).replace(/<h([2-4])>/g, (_match, level: string) => {
    section += 1;
    return `<h${level} id="sec-${section}">`;
  });
}
