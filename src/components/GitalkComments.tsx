"use client";

import { useEffect, useRef, useState } from "react";
import "gitalk/dist/gitalk.css";
import type { GitalkRuntimeConfig } from "@/lib/types";
import { GithubIcon } from "./Icons";

interface GitalkCommentsProps {
  slug: string;
  title: string;
  config: GitalkRuntimeConfig | null;
}

const ENV_KEYS = [
  "NEXT_PUBLIC_GITHUB_OWNER",
  "NEXT_PUBLIC_GITHUB_REPO",
  "NEXT_PUBLIC_GITHUB_CLIENT_ID",
  "NEXT_PUBLIC_GITHUB_CLIENT_SECRET",
  "NEXT_PUBLIC_GITHUB_ADMINS",
  "NEXT_PUBLIC_GITALK_PROXY",
];

function SetupNotice() {
  return (
    <div className="comment-setup">
      <div className="comment-setup-head">
        <span className="comment-setup-seal" aria-hidden="true">
          评
        </span>
        <div>
          <h3>评论区等待接线</h3>
          <p>本站评论由 Gitalk 驱动，每条博文的评论会存成 GitHub 仓库里对应的 Issue。</p>
        </div>
      </div>
      <ol className="comment-setup-steps">
        <li>
          确认 GitHub 仓库是公开仓库、开启了 Issues，并创建一个 OAuth App（Homepage 与 Authorization callback URL 都填站点根地址）。
        </li>
        <li>
          在本地 <code>.env.local</code> 或 GitHub 仓库的 Variables / Secrets 中填写下面这些构建变量，然后重新构建部署：
          <div className="comment-setup-env">
            {ENV_KEYS.map((key) => (
              <code key={key}>{key}</code>
            ))}
          </div>
        </li>
        <li>用仓库所有者账号点「作者登录」或在评论区登录 GitHub，首次打开任意博文时 Gitalk 会自动创建对应的 Issue。</li>
      </ol>
      <a className="comment-setup-link" href="https://github.com/gitalk/gitalk" target="_blank" rel="noopener noreferrer">
        <GithubIcon />
        <span>查看 Gitalk 配置说明</span>
      </a>
    </div>
  );
}

export default function GitalkComments({ slug, title, config }: GitalkCommentsProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  const owner = config?.owner ?? "";
  const repo = config?.repo ?? "";
  const clientID = config?.clientID ?? "";
  const clientSecret = config?.clientSecret ?? "";
  const proxy = config?.proxy ?? "";
  const adminKey = config?.admin?.join(",") ?? "";
  const configured = Boolean(config && owner && repo && clientID && clientSecret);

  useEffect(() => {
    if (!configured) return;
    const node = mountRef.current;
    if (!node) return;
    let cancelled = false;
    node.innerHTML = "";
    setStatus("loading");

    (async () => {
      try {
        const mod = (await import("gitalk")) as unknown as { default?: typeof import("gitalk").default };
        const Gitalk = (mod.default ?? (mod as unknown)) as typeof import("gitalk").default;
        if (cancelled) return;
        const admin = adminKey.split(",").map((s) => s.trim()).filter(Boolean);
        const instance = new Gitalk({
          clientID,
          clientSecret,
          repo,
          owner,
          admin: admin.length ? admin : [owner],
          id: slug,
          title,
          labels: ["gitalk"],
          language: "zh-CN",
          perPage: 10,
          pagerDirection: "last",
          createIssueManually: false,
          distractionFreeMode: false,
          enableHotKey: true,
          proxy: proxy || undefined,
        });
        instance.render(node);
        if (!cancelled) setStatus("ready");
      } catch (error) {
        console.error("[gitalk] 初始化失败", error);
        if (!cancelled) setStatus("failed");
      }
    })();

    return () => {
      cancelled = true;
      node.innerHTML = "";
    };
  }, [configured, slug, title, owner, repo, clientID, clientSecret, adminKey, proxy]);

  if (!configured) return <SetupNotice />;

  return (
    <div className="gitalk-wrap" data-status={status}>
      {status === "loading" ? (
        <div className="comment-skeleton" aria-hidden="true">
          <span className="comment-skeleton-bar" />
          <span className="comment-skeleton-line" />
          <span className="comment-skeleton-line is-short" />
        </div>
      ) : null}
      {status === "failed" ? (
        <div className="form-status is-err" role="alert">
          评论组件没能加载出来。请检查网络连接与 Gitalk 配置后刷新页面重试。
        </div>
      ) : null}
      <div id={`gitalk-container-${slug}`} ref={mountRef} className="gitalk-mount" />
    </div>
  );
}
