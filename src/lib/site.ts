/**
 * Build-time public configuration for the static (GitHub Pages) build.
 * Every value is inlined by Next.js at build time; nothing here is secret
 * except the OAuth client secret, which Gitalk already requires in-browser.
 */

export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

function splitList(value: string | undefined): string[] {
  return (value || "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

const owner = (process.env.NEXT_PUBLIC_GITHUB_OWNER || "").trim();
const repo = (process.env.NEXT_PUBLIC_GITHUB_REPO || "").trim();

export const SITE = {
  owner,
  repo,
  branch: (process.env.NEXT_PUBLIC_GITHUB_BRANCH || "main").trim() || "main",
  admins: splitList(process.env.NEXT_PUBLIC_GITHUB_ADMINS || owner),
  clientId: (process.env.NEXT_PUBLIC_GITHUB_CLIENT_ID || "").trim(),
  clientSecret: (process.env.NEXT_PUBLIC_GITHUB_CLIENT_SECRET || "").trim(),
  /**
   * Optional own exchange endpoint (e.g. a Cloudflare Worker, see worker/README.md)
   * that swaps the OAuth code for a token server-side. Preferred over the public proxy.
   */
  oauthExchangeUrl: (process.env.NEXT_PUBLIC_OAUTH_EXCHANGE_URL || "").trim(),
  /** CORS proxy used to exchange the GitHub OAuth code for a token (Gitalk's default). */
  oauthProxy:
    (process.env.NEXT_PUBLIC_GITALK_PROXY || "").trim() ||
    "https://cors-anywhere.azm.workers.dev/https://github.com/login/oauth/access_token",
  basePath: BASE_PATH,
};

export const REPO_READY = Boolean(SITE.owner && SITE.repo);
export const AUTH_CONFIGURED = Boolean(
  REPO_READY && SITE.clientId && (SITE.clientSecret || SITE.oauthExchangeUrl) && SITE.admins.length > 0,
);
export const CONTENT_REPO = `${SITE.owner}/${SITE.repo}`;

const RAW_BASE = REPO_READY
  ? `https://raw.githubusercontent.com/${encodeURIComponent(SITE.owner)}/${encodeURIComponent(SITE.repo)}/${SITE.branch.split("/").map(encodeURIComponent).join("/")}`
  : "";

/** Prefix an app-internal path with the configured basePath (for plain <a>, fetch, CSS, etc.). */
export function withBase(path: string): string {
  if (!path) return BASE_PATH || "/";
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(path)) return path;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${BASE_PATH}${normalized}`;
}

export function stripBase(pathname: string): string {
  if (!BASE_PATH || !pathname.startsWith(BASE_PATH)) return pathname || "/";
  const rest = pathname.slice(BASE_PATH.length);
  return rest || "/";
}

/** Raw GitHub URL with optional cache-busting query. */
export function rawUrl(path: string, cacheBust = false): string {
  if (!RAW_BASE) return withBase(`/${path}`);
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${RAW_BASE}/${encoded}${cacheBust ? `?t=${Date.now()}` : ""}`;
}

export function isAdminLogin(login: string | null | undefined): boolean {
  if (!login) return false;
  return SITE.admins.includes(login.toLowerCase());
}
