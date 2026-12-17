"use client";

import { normalizeAbout } from "./about-utils";
import { parsePosts } from "./content-utils";
import { REPO_READY, SITE, rawUrl } from "./site";
import type { AboutData, Post } from "./types";

export const POSTS_PATH = "content/posts.json";
export const ABOUT_PATH = "content/about.json";

const API_ROOT =
  SITE.owner && SITE.repo
    ? `https://api.github.com/repos/${encodeURIComponent(SITE.owner)}/${encodeURIComponent(SITE.repo)}`
    : "";

export class GitHubError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 0, code = "github_error") {
    super(message);
    this.name = "GitHubError";
    this.status = status;
    this.code = code;
  }
}

function messageFor(status: number): string {
  if (status === 401) return "GitHub 登录已失效，请退出后重新登录作者账号。";
  if (status === 403) return "当前 GitHub 账号没有仓库写入权限，或 OAuth 授权范围不足（需要 public_repo）。";
  if (status === 404) return "找不到内容仓库或分支，请检查仓库配置与分支名。";
  if (status === 409) return "远端内容刚刚被修改，请刷新页面后再试。";
  if (status === 422) return "GitHub 拒绝了这次提交（可能是仓库为空或分支不存在）。";
  return "GitHub 请求失败，请稍后重试。";
}

function apiHeaders(token?: string, extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...extra,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function contentsUrl(filePath: string, query = ""): string {
  return `${API_ROOT}/contents/${filePath.split("/").map(encodeURIComponent).join("/")}${query}`;
}

export function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

async function fetchApiRaw(filePath: string, token?: string | null): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.raw+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(contentsUrl(filePath, `?ref=${encodeURIComponent(SITE.branch)}&t=${Date.now()}`), {
    headers,
    cache: "no-store",
  });
}

async function fetchRawCdn(filePath: string): Promise<Response> {
  // raw.githubusercontent.com is fast and unauthenticated, but caches for up to 5 minutes.
  return fetch(rawUrl(filePath, true), { cache: "no-store" });
}

const RATE_LIMIT_KEY = "lp-gh-rl-reset";

function apiRateLimitedUntil(): number {
  try {
    const raw = window.sessionStorage.getItem(RATE_LIMIT_KEY);
    return raw ? Number(raw) || 0 : 0;
  } catch {
    return 0;
  }
}

function rememberRateLimit(response: Response) {
  const remaining = response.headers.get("x-ratelimit-remaining");
  const reset = response.headers.get("x-ratelimit-reset");
  if (response.status === 403 && remaining === "0" && reset) {
    try {
      window.sessionStorage.setItem(RATE_LIMIT_KEY, String(Number(reset) * 1000 + 5000));
    } catch {
      /* ignore */
    }
  }
}

/**
 * Fetch a content JSON file, preferring the GitHub Contents API because it
 * always reflects the latest commit (raw.githubusercontent.com caches for up
 * to 5 minutes). When the unauthenticated API quota (60/h per IP) is used up,
 * fall back to the raw CDN and skip the API for the rest of that window in
 * this tab so visitors don't get repeated failed requests.
 */
async function fetchContentFile(filePath: string, token?: string | null): Promise<Response> {
  if (!REPO_READY) throw new GitHubError("尚未配置内容仓库。", 0, "not_configured");
  let response: Response | null = null;
  let status = 0;

  const skipApi = !token && Date.now() < apiRateLimitedUntil();
  if (!skipApi) {
    try {
      response = await fetchApiRaw(filePath, token);
      status = response.status;
      if (response.ok) return response;
      if (!token) rememberRateLimit(response);
    } catch {
      response = null;
    }
  }

  try {
    response = await fetchRawCdn(filePath);
    status = response.status;
    if (response.ok) return response;
  } catch {
    response = null;
  }

  throw new GitHubError(`读取远端内容失败（${status || "网络错误"}）`, status, "read_failed");
}

export async function fetchRemotePosts(token?: string | null): Promise<Post[]> {
  const response = await fetchContentFile(POSTS_PATH, token);
  const data: unknown = await response.json();
  return parsePosts(data);
}

export async function fetchRemoteAbout(token?: string | null): Promise<AboutData> {
  const response = await fetchContentFile(ABOUT_PATH, token);
  const data: unknown = await response.json();
  return normalizeAbout(data);
}

/* ------------------------------------------------------------------ */
/* GitHub user                                                         */
/* ------------------------------------------------------------------ */

export interface GitHubViewer {
  login: string;
  avatarUrl: string;
  name: string | null;
}

export async function fetchGitHubViewer(token: string): Promise<GitHubViewer> {
  if (!token) throw new GitHubError("缺少 GitHub 登录凭据。", 401, "no_token");
  let response: Response;
  try {
    response = await fetch("https://api.github.com/user", {
      headers: apiHeaders(token),
      cache: "no-store",
    });
  } catch {
    throw new GitHubError("无法连接 GitHub，请检查网络后重试。", 0, "network");
  }
  if (!response.ok) throw new GitHubError(messageFor(response.status), response.status, "user_failed");
  const data = (await response.json()) as { login?: unknown; avatar_url?: unknown; name?: unknown };
  if (typeof data.login !== "string" || !data.login) {
    throw new GitHubError("GitHub 返回了无法识别的用户信息。", 502, "bad_user");
  }
  return {
    login: data.login,
    avatarUrl: typeof data.avatar_url === "string" ? data.avatar_url : "",
    name: typeof data.name === "string" ? data.name : null,
  };
}

/* ------------------------------------------------------------------ */
/* Writes (owner token required)                                       */
/* ------------------------------------------------------------------ */

async function getFileSha(filePath: string, token: string): Promise<string | null> {
  const response = await fetch(contentsUrl(filePath, `?ref=${encodeURIComponent(SITE.branch)}&t=${Date.now()}`), {
    headers: apiHeaders(token),
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new GitHubError(messageFor(response.status), response.status, "sha_failed");
  const data = (await response.json()) as { sha?: unknown };
  return typeof data.sha === "string" ? data.sha : null;
}

async function putTextFile(filePath: string, text: string, message: string, token: string, retry = true): Promise<void> {
  if (!REPO_READY) throw new GitHubError("尚未配置内容仓库。", 0, "not_configured");
  if (!token) throw new GitHubError(messageFor(401), 401, "no_token");

  const sha = await getFileSha(filePath, token);
  const body: Record<string, unknown> = {
    message,
    content: textToBase64(text),
    branch: SITE.branch,
  };
  if (sha) body.sha = sha;

  let response: Response;
  try {
    response = await fetch(contentsUrl(filePath), {
      method: "PUT",
      headers: apiHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new GitHubError("网络异常，内容未能提交到 GitHub。", 0, "network");
  }

  if (response.ok) return;
  if (response.status === 409 && retry) {
    // Someone (or a previous request) updated the file: refetch sha once and retry.
    await putTextFile(filePath, text, message, token, false);
    return;
  }
  throw new GitHubError(messageFor(response.status), response.status, "write_failed");
}

export async function savePosts(posts: Post[], token: string): Promise<void> {
  await putTextFile(POSTS_PATH, JSON.stringify(posts, null, 2) + "\n", "content: update posts.json", token);
}

export async function saveAboutData(about: AboutData, token: string): Promise<void> {
  await putTextFile(ABOUT_PATH, JSON.stringify(about, null, 2) + "\n", "content: update about.json", token);
}

/* ------------------------------------------------------------------ */
/* Image uploads                                                       */
/* ------------------------------------------------------------------ */

function putBinaryWithProgress(
  filePath: string,
  base64: string,
  message: string,
  token: string,
  onProgress?: (percent: number) => void,
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", contentsUrl(filePath));
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.setRequestHeader("Accept", "application/vnd.github+json");
    xhr.setRequestHeader("X-GitHub-Api-Version", "2022-11-28");
    xhr.setRequestHeader("Content-Type", "application/json");
    xhr.timeout = 30000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.min(97, Math.round((event.loaded / event.total) * 97)));
      }
    };
    xhr.onload = () => resolve({ status: xhr.status, body: xhr.responseText || "" });
    xhr.onerror = () => reject(new GitHubError("网络异常，图片未能上传。", 0, "network"));
    xhr.ontimeout = () => reject(new GitHubError("上传超时，请重试。", 0, "timeout"));
    xhr.send(JSON.stringify({ message, content: base64, branch: SITE.branch }));
  });
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function contentHash16(blob: Blob): Promise<string> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
    return Array.from(new Uint8Array(digest).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
}

function extForMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/gif") return "gif";
  if (mime === "image/webp") return "webp";
  if (mime === "image/avif") return "avif";
  return "jpg";
}

function todayPartsCN(): [string, string] {
  const [year, month] = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Shanghai" }).format(new Date()).split("-");
  return [year, month];
}

export interface RepoUploadResult {
  url: string;
  path: string;
  provider: "github";
  type: string;
  bytes: number;
}

export async function uploadBlobToRepo(
  blob: Blob,
  kind: "post" | "avatar",
  token: string,
  options: { onProgress?: (percent: number) => void; baseName?: string } = {},
): Promise<RepoUploadResult> {
  if (!REPO_READY) throw new GitHubError("尚未配置 GitHub 仓库，无法上传图片。", 0, "not_configured");
  if (!token) throw new GitHubError(messageFor(401), 401, "no_token");

  const type = blob.type || "image/webp";
  const ext = extForMime(type);
  const hash = options.baseName && /^[a-z0-9-]{1,64}$/.test(options.baseName) ? options.baseName : await contentHash16(blob);
  let filePath: string;
  if (kind === "avatar") {
    filePath = `public/uploads/avatars/${hash}.${ext}`;
  } else {
    const [year, month] = todayPartsCN();
    filePath = `public/uploads/${year}/${month}/${hash}.${ext}`;
  }

  const base64 = await blobToBase64(blob);
  options.onProgress?.(5);
  const result = await putBinaryWithProgress(
    filePath,
    base64,
    `chore(upload): add ${filePath}`,
    token,
    options.onProgress,
  );

  if (result.status >= 200 && result.status < 300) {
    options.onProgress?.(100);
    return { url: rawUrl(filePath), path: filePath, provider: "github", type, bytes: blob.size };
  }
  // 422 "sha wasn't supplied" means this content-addressed file already exists.
  if (result.status === 422 && /sha/i.test(result.body)) {
    options.onProgress?.(100);
    return { url: rawUrl(filePath), path: filePath, provider: "github", type, bytes: blob.size };
  }

  let code = "upload_failed";
  try {
    const parsed = JSON.parse(result.body) as { message?: string };
    if (parsed.message) code = parsed.message;
  } catch {
    /* keep generic code */
  }
  if (result.status === 401) throw new GitHubError(messageFor(401), 401, "github_auth");
  if (result.status === 403) throw new GitHubError("GitHub 授权不足（需要 public_repo）或没有仓库写权限，请重新登录作者账号。", 403, "github_forbidden");
  if (result.status === 404) throw new GitHubError("找不到图片仓库或分支，请检查仓库名与分支配置。", 404, "github_repo_not_found");
  if (result.status === 422) throw new GitHubError("仓库为空或分支不存在，请先在仓库里创建初始提交（README）。", 422, "github_branch_missing");
  throw new GitHubError(`图片上传失败（${result.status}）：${code}`, result.status, "upload_failed");
}

/* ------------------------------------------------------------------ */
/* Image cleanup when deleting a post                                  */
/* ------------------------------------------------------------------ */

const UPLOAD_IMAGE_RE = /public\/uploads\/(?!avatars\/)[A-Za-z0-9/_\-.]+?\.(?:webp|jpe?g|png|gif|avif)/gi;

/** Extract canonical base image paths (without -480/-960 variant suffix) referenced in Markdown. */
function collectUploadImageKeys(text: string): Set<string> {
  const keys = new Set<string>();
  const matches = text.match(UPLOAD_IMAGE_RE) || [];
  for (const match of matches) {
    const dot = match.lastIndexOf(".");
    if (dot <= 0) continue;
    const ext = match.slice(dot).toLowerCase();
    const stem = match.slice(0, dot).replace(/-(?:480|960)$/, "");
    keys.add(`${stem}${ext}`);
  }
  return keys;
}

async function deleteRepoFile(filePath: string, token: string): Promise<boolean> {
  const sha = await getFileSha(filePath, token);
  if (!sha) return false;
  let response: Response;
  try {
    response = await fetch(contentsUrl(filePath), {
      method: "DELETE",
      headers: apiHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({
        message: `chore(upload): remove ${filePath}`,
        sha,
        branch: SITE.branch,
      }),
      cache: "no-store",
    });
  } catch {
    throw new GitHubError("网络异常，图片未能删除。", 0, "network");
  }
  if (response.ok) return true;
  if (response.status === 404) return false;
  throw new GitHubError(messageFor(response.status), response.status, "delete_failed");
}

/**
 * Remove images that only belonged to a deleted post (main file + -480/-960
 * variants). Images still referenced by any remaining post are kept, and
 * avatars under public/uploads/avatars are never touched.
 */
export async function cleanupPostImages(
  deletedBody: string,
  remainingPosts: Post[],
  token: string,
): Promise<{ deleted: number; failed: number }> {
  if (!token) return { deleted: 0, failed: 0 };
  const remainingKeys = new Set<string>();
  for (const post of remainingPosts) {
    for (const key of collectUploadImageKeys(post.body || "")) remainingKeys.add(key);
  }

  const targets: string[] = [];
  const seen = new Set<string>();
  for (const key of collectUploadImageKeys(deletedBody)) {
    if (remainingKeys.has(key)) continue;
    const dot = key.lastIndexOf(".");
    const stem = key.slice(0, dot);
    const ext = key.slice(dot);
    for (const candidate of [key, `${stem}-480${ext}`, `${stem}-960${ext}`]) {
      if (!seen.has(candidate)) {
        seen.add(candidate);
        targets.push(candidate);
      }
    }
  }

  let deleted = 0;
  let failed = 0;
  const BATCH = 4;
  for (let i = 0; i < targets.length; i += BATCH) {
    await Promise.all(
      targets.slice(i, i + BATCH).map(async (filePath) => {
        try {
          const removed = await deleteRepoFile(filePath, token);
          if (removed) deleted += 1;
        } catch (error) {
          console.warn("[cleanup] failed to delete", filePath, (error as Error).message);
          failed += 1;
        }
      }),
    );
  }
  return { deleted, failed };
}
