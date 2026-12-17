/** Lightweight plain-text helpers shared by lists, search and reading stats. */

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
