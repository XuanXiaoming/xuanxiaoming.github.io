"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { GitHubError, fetchGitHubViewer } from "@/lib/github-client";
import { AUTH_CONFIGURED, SITE, isAdminLogin, stripBase, withBase } from "@/lib/site";
import type { SessionInfo } from "@/lib/types";
import { showToast } from "./ToastHost";

/** Shared with Gitalk: logging in here also logs into the comment box and vice versa. */
export const GITHUB_TOKEN_KEY = "GT_ACCESS_TOKEN";
const OAUTH_STATE_KEY = "lp_oauth_state";
export const OAUTH_NEXT_KEY = "lp_oauth_next";

interface AuthContextValue {
  session: SessionInfo;
  /** Owner's GitHub token, kept in memory only for GitHub API writes. */
  token: string | null;
  /** Redirect to GitHub OAuth (static-site friendly, no backend required). */
  login: () => void;
  logout: () => void;
}

const ANONYMOUS: SessionInfo = {
  canEdit: false,
  login: null,
  avatarUrl: null,
  authConfigured: AUTH_CONFIGURED,
};

const AuthContext = createContext<AuthContextValue>({
  session: ANONYMOUS,
  token: null,
  login: () => {},
  logout: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function readStoredToken(): string | null {
  try {
    return window.localStorage.getItem(GITHUB_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function buildOAuthCallbackUrl(): string {
  return `${window.location.origin}${withBase("/auth/callback/")}`;
}

function randomState(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

type ExchangeResponse = {
  access_token?: unknown;
  error?: unknown;
  error_description?: unknown;
} | null;

async function postExchange(url: string, body: Record<string, string>): Promise<ExchangeResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
    return (await response.json().catch(() => null)) as ExchangeResponse;
  } finally {
    window.clearTimeout(timer);
  }
}

function tokenFromExchange(data: ExchangeResponse, status?: number): string {
  if (data && typeof data.access_token === "string" && data.access_token) return data.access_token;
  const detail =
    (typeof data?.error_description === "string" && data.error_description) ||
    (typeof data?.error === "string" && data.error) ||
    (status ? `HTTP ${status}` : "响应格式异常");
  throw new Error(`GitHub 授权换取 token 失败：${detail}`);
}

/**
 * Exchange a GitHub OAuth code for an access token.
 * Prefers the configured own exchange endpoint (secret stays server-side); falls
 * back to the CORS proxy only when no exchange endpoint is configured.
 */
export async function exchangeOAuthCode(code: string): Promise<string> {
  const redirectUri = buildOAuthCallbackUrl();

  if (SITE.oauthExchangeUrl) {
    let data: ExchangeResponse;
    try {
      data = await postExchange(SITE.oauthExchangeUrl, { code, redirect_uri: redirectUri });
    } catch {
      throw new Error("无法连接 GitHub 授权服务，请检查网络或稍后重试；也可以使用下方的令牌登录。");
    }
    return tokenFromExchange(data);
  }

  if (!SITE.clientSecret) {
    throw new Error("尚未配置 OAuth Client secret 或授权交换端点，请使用下方的令牌登录。");
  }

  let data: ExchangeResponse;
  try {
    data = await postExchange(SITE.oauthProxy, {
      code,
      client_id: SITE.clientId,
      client_secret: SITE.clientSecret,
      redirect_uri: redirectUri,
    });
  } catch {
    throw new Error("无法连接 GitHub 授权代理（公共代理可能不可用或被网络拦截），可稍后重试，或使用下方的令牌登录。");
  }
  return tokenFromExchange(data);
}

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo>(ANONYMOUS);
  const [token, setToken] = useState<string | null>(null);
  const checkedToken = useRef<string | null>(null);
  const [handoffLogin, setHandoffLogin] = useState<string | null>(null);

  // Verify the stored token (written by our OAuth callback or by Gitalk) with GitHub.
  useEffect(() => {
    let cancelled = false;

    const verify = async () => {
      if (cancelled) return;
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(GITHUB_TOKEN_KEY);
      } catch {
        return;
      }
      if (!stored) {
        if (checkedToken.current !== null) {
          checkedToken.current = null;
          setToken(null);
          setSession({ ...ANONYMOUS, authConfigured: AUTH_CONFIGURED });
        }
        return;
      }
      if (!AUTH_CONFIGURED) {
        if (checkedToken.current !== stored) {
          checkedToken.current = stored;
          setToken(null);
          setSession({ canEdit: false, login: null, avatarUrl: null, authConfigured: false });
        }
        return;
      }
      if (checkedToken.current === stored) return;
      checkedToken.current = stored;

      try {
        const viewer = await fetchGitHubViewer(stored);
        if (cancelled) return;
        if (isAdminLogin(viewer.login)) {
          setToken(stored);
          setSession({ canEdit: true, login: viewer.login, avatarUrl: viewer.avatarUrl, authConfigured: true });
        } else {
          // Logged into Gitalk with a visitor's GitHub account: stay a visitor.
          setToken(null);
          setSession({ canEdit: false, login: null, avatarUrl: null, authConfigured: true });
          setHandoffLogin(viewer.login);
        }
      } catch (error) {
        if (cancelled) return;
        if (error instanceof GitHubError && error.status === 401) {
          try {
            window.localStorage.removeItem(GITHUB_TOKEN_KEY);
          } catch {
            /* ignore */
          }
          checkedToken.current = null;
        }
        setToken(null);
        setSession({ canEdit: false, login: null, avatarUrl: null, authConfigured: AUTH_CONFIGURED });
      }
    };

    void verify();
    // Gitalk writes its token asynchronously after its OAuth redirect returns.
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (attempts > 24) {
        window.clearInterval(timer);
        return;
      }
      void verify();
    }, 1500);
    const onFocus = () => void verify();
    const onStorage = (event: StorageEvent) => {
      if (event.key === GITHUB_TOKEN_KEY) void verify();
    };
    window.addEventListener("focus", onFocus);
    window.addEventListener("storage", onStorage);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const login = useCallback(() => {
    if (!AUTH_CONFIGURED) {
      showToast({
        tone: "err",
        message: "尚未配置作者登录：请在构建环境填写 NEXT_PUBLIC_GITHUB_* 变量后重新部署。",
        duration: 5600,
      });
      return;
    }
    const state = randomState();
    try {
      window.sessionStorage.setItem(OAUTH_STATE_KEY, state);
      window.sessionStorage.setItem(
        OAUTH_NEXT_KEY,
        stripBase(window.location.pathname) + window.location.search,
      );
    } catch {
      /* sessionStorage may be unavailable in privacy mode; state check degrades gracefully */
    }
    const authorize = new URL("https://github.com/login/oauth/authorize");
    authorize.searchParams.set("client_id", SITE.clientId);
    authorize.searchParams.set("redirect_uri", buildOAuthCallbackUrl());
    authorize.searchParams.set("scope", "public_repo");
    authorize.searchParams.set("state", state);
    window.location.assign(authorize.toString());
  }, []);

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(GITHUB_TOKEN_KEY);
    } catch {
      /* ignore */
    }
    checkedToken.current = null;
    setToken(null);
    setSession({ ...ANONYMOUS, authConfigured: AUTH_CONFIGURED });
    // Reload so Gitalk (which shares the token) also drops its logged-in state.
    window.location.reload();
  }, []);

  // Show a one-off hint when Gitalk is logged in with a non-owner account.
  useEffect(() => {
    if (!handoffLogin) return;
    showToast({
      tone: "err",
      message: `GitHub 账号 ${handoffLogin} 不是本站作者，已按访客身份浏览。`,
      duration: 5000,
    });
    const timer = window.setTimeout(() => setHandoffLogin(null), 500);
    return () => window.clearTimeout(timer);
  }, [handoffLogin]);

  const value = useMemo(() => ({ session, token, login, logout }), [session, token, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { OAUTH_STATE_KEY };
