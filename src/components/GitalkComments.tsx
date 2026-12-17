"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { GitalkRuntimeConfig } from "@/lib/types";
import { GithubIcon } from "./Icons";

const GitalkWidget = dynamic(() => import("./GitalkWidget"), { ssr: false });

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

function CommentSkeleton() {
  return (
    <div className="comment-skeleton" aria-hidden="true">
      <span className="comment-skeleton-bar" />
      <span className="comment-skeleton-line" />
      <span className="comment-skeleton-line is-short" />
    </div>
  );
}

export default function GitalkComments({ slug, title, config }: GitalkCommentsProps) {
  const configured = Boolean(config && config.owner && config.repo && config.clientID && config.clientSecret);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  // Defer Gitalk (library + CSS) until the comment area is near the viewport.
  useEffect(() => {
    if (!configured || shouldLoad) return;
    const node = sentinelRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [configured, shouldLoad]);

  if (!config || !configured) return <SetupNotice />;

  return (
    <div className="gitalk-wrap" ref={sentinelRef}>
      {shouldLoad ? <GitalkWidget slug={slug} title={title} config={config} /> : <CommentSkeleton />}
    </div>
  );
}
