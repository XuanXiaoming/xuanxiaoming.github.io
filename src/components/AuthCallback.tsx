"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  GITHUB_TOKEN_KEY,
  OAUTH_NEXT_KEY,
  exchangeOAuthCode,
} from "./AuthProvider";
import { fetchGitHubViewer } from "@/lib/github-client";
import { AUTH_CONFIGURED, isAdminLogin, withBase } from "@/lib/site";

const OAUTH_STATE_KEY = "lp_oauth_state";

function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return "/";
  return raw;
}

/**
 * Static OAuth landing page: exchanges the GitHub `code` for a token through
 * the configured CORS proxy, verifies the account is the blog owner, stores
 * the token (shared with Gitalk) and returns to the previous page.
 */
export default function AuthCallback() {
  const searchParams = useSearchParams();
  const [phase, setPhase] = useState<"working" | "ok" | "error">("working");
  const [message, setMessage] = useState("正在向 GitHub 换取访问凭据，请稍候……");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const run = async () => {
      if (!AUTH_CONFIGURED) {
        setPhase("error");
        setMessage("尚未配置作者登录：请在构建环境填写 NEXT_PUBLIC_GITHUB_CLIENT_ID / CLIENT_SECRET 等变量后重新部署。");
        return;
      }
      const error = searchParams.get("error");
      const errorDescription = searchParams.get("error_description");
      const code = searchParams.get("code");
      const returnedState = searchParams.get("state");
      if (error) {
        setPhase("error");
        setMessage(errorDescription ? `${errorDescription}（${error}）` : `GitHub 返回了错误：${error}`);
        return;
      }
      if (!code || !returnedState) {
        setPhase("error");
        setMessage("缺少 GitHub 授权码，请重新点击「作者登录」。");
        return;
      }
      let savedState: string | null = null;
      let next = "/";
      try {
        savedState = window.sessionStorage.getItem(OAUTH_STATE_KEY);
        next = safeNext(window.sessionStorage.getItem(OAUTH_NEXT_KEY));
      } catch {
        /* storage unavailable: continue without state comparison */
      }
      if (savedState && savedState !== returnedState) {
        setPhase("error");
        setMessage("登录校验失败（state 不匹配），请重新点击「作者登录」。");
        return;
      }

      try {
        const token = await exchangeOAuthCode(code);
        const viewer = await fetchGitHubViewer(token);
        if (!isAdminLogin(viewer.login)) {
          setPhase("error");
          setMessage(`GitHub 账号 ${viewer.login} 不是本站作者，无法获得编辑权限。访客仍可正常阅读与评论。`);
          return;
        }
        try {
          window.localStorage.setItem(GITHUB_TOKEN_KEY, token);
          window.sessionStorage.removeItem(OAUTH_STATE_KEY);
          window.sessionStorage.removeItem(OAUTH_NEXT_KEY);
        } catch {
          /* ignore storage failures */
        }
        setPhase("ok");
        setMessage(`欢迎回来，${viewer.login}。正在返回刚才的页面……`);
        window.setTimeout(() => {
          window.location.replace(withBase(next));
        }, 420);
      } catch (err) {
        setPhase("error");
        setMessage(err instanceof Error ? err.message : "GitHub 登录失败，请稍后重试。");
      }
    };

    void run();
  }, [searchParams]);

  return (
    <>
      <header className="page-head">
        <p className="page-kicker">Author · 作者登录</p>
        <h1 className="page-title">
          {phase === "error" ? "登录未完成" : phase === "ok" ? "登录成功" : "正在核对 GitHub 身份"}
        </h1>
        <p className="page-lead">{message}</p>
      </header>
      <div className="empty-state auth-state" role="status" aria-live="polite">
        {phase === "working" ? <span className="ink-spinner is-dark auth-spinner" aria-hidden="true" /> : null}
        {phase === "ok" ? <p>编辑入口即将出现，请稍候。</p> : null}
        {phase === "error" ? (
          <>
            <p>只有作者本人的 GitHub 账号登录后才会显示编辑入口；未登录的访客看不到任何编辑按钮。</p>
            <Link className="btn" href="/">
              回到首页
            </Link>
          </>
        ) : null}
      </div>
    </>
  );
}
