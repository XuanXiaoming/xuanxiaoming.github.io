import { makeExcerpt } from "./text-utils";
import type { Post } from "./types";

export const DEFAULT_AUTHOR = "晓明";
export const MAX_TAGS = 6;

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function charLen(value: string): number {
  return Array.from(value).length;
}

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug);
}

export function todayCN(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date());
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function normalizeTags(raw: unknown): string[] {
  let parts: string[] = [];
  if (Array.isArray(raw)) {
    parts = raw.map((item) => str(item));
  } else if (typeof raw === "string") {
    parts = raw.split(/[,，、;；]+/);
  }
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of parts) {
    const tag = part.replace(/\s+/g, " ").trim().replace(/^#+/, "");
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

/** Coerce a raw JSON object into a Post, or null when unusable. */
export function coercePost(raw: unknown, fallbackSlug = ""): Post | null {
  if (!isRecord(raw)) return null;
  const title = str(raw.title).trim();
  const body = str(raw.body).replace(/\r\n?/g, "\n").trim();
  const draft = raw.draft === true;
  // Published posts need a body; drafts may be saved with just a title.
  if (!title || (!body && !draft)) return null;
  const slug = str(raw.slug).trim() || fallbackSlug;
  if (!isValidSlug(slug)) return null;
  const date = DATE_RE.test(str(raw.date)) ? str(raw.date) : todayCN();
  const now = new Date().toISOString();
  return {
    slug,
    title,
    author: str(raw.author).trim().slice(0, 24) || DEFAULT_AUTHOR,
    date,
    tags: normalizeTags(raw.tags).slice(0, MAX_TAGS),
    excerpt: str(raw.excerpt).trim() || makeExcerpt(body),
    body,
    createdAt: str(raw.createdAt) || now,
    updatedAt: str(raw.updatedAt) || str(raw.createdAt) || now,
    ...(draft ? { draft: true } : {}),
  };
}

export function parsePosts(raw: unknown): Post[] {
  if (!Array.isArray(raw)) return [];
  const posts: Post[] = [];
  for (const item of raw) {
    const post = coercePost(item);
    if (post) posts.push(post);
  }
  return sortPosts(posts);
}

export function sortPosts(posts: Post[]): Post[] {
  return [...posts].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
  );
}

export type PostFieldErrors = Partial<Record<"title" | "author" | "tags" | "body" | "excerpt" | "date", string>>;

export interface ValidPostInput {
  title: string;
  author: string;
  tags: string[];
  body: string;
  excerpt?: string;
  date?: string;
  draft?: boolean;
}

export type ValidationResult =
  | { ok: true; value: ValidPostInput }
  | { ok: false; errors: PostFieldErrors };

export function validatePostInput(raw: unknown): ValidationResult {
  const errors: PostFieldErrors = {};
  if (!isRecord(raw)) return { ok: false, errors: { title: "请求内容格式不正确。" } };

  const title = str(raw.title).trim();
  const author = str(raw.author).trim() || DEFAULT_AUTHOR;
  const body = str(raw.body).replace(/\r\n?/g, "\n").trim();
  const excerpt = str(raw.excerpt).trim();
  const date = str(raw.date).trim();
  const tags = normalizeTags(raw.tags);
  const draft = raw.draft === true;

  if (!title) errors.title = "请填写文章标题。";
  else if (charLen(title) > 80) errors.title = "标题请控制在 80 字以内。";
  if (charLen(author) > 24) errors.author = "作者名请控制在 24 字以内。";
  if (tags.length > MAX_TAGS) errors.tags = `标签最多 ${MAX_TAGS} 个。`;
  else if (tags.some((tag) => charLen(tag) > 16)) errors.tags = "单个标签请控制在 16 字以内。";
  if (!body && !draft) errors.body = "正文不能为空，写点什么吧。";
  else if (body.length > 60000) errors.body = "正文过长，请控制在 60000 个字符以内。";
  if (charLen(excerpt) > 150) errors.excerpt = "摘要请控制在 150 字以内。";
  if (date && !DATE_RE.test(date)) errors.date = "日期格式应为 YYYY-MM-DD。";

  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      author,
      tags,
      body,
      excerpt: excerpt || undefined,
      date: date || undefined,
      draft: draft || undefined,
    },
  };
}

function randomSlugSuffix(): string {
  const bytes = new Uint8Array(3);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Build the next Post object for a create/edit operation (pure, client-safe). */
export function buildPost(input: ValidPostInput, existing?: Post | null): Post {
  const now = new Date().toISOString();
  const date = input.date || existing?.date || todayCN();
  const slug = existing?.slug || `${date.replace(/-/g, "")}-${randomSlugSuffix()}`;
  return {
    slug,
    title: input.title,
    author: input.author,
    date,
    tags: input.tags,
    excerpt: input.excerpt || makeExcerpt(input.body),
    body: input.body,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    ...(input.draft === true ? { draft: true as const } : {}),
  };
}
