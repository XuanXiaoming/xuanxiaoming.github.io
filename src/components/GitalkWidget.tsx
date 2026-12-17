"use client";

import { useEffect, useRef, useState } from "react";
import "gitalk/dist/gitalk.css";
import type { GitalkRuntimeConfig } from "@/lib/types";

interface GitalkWidgetProps {
  slug: string;
  title: string;
  config: GitalkRuntimeConfig;
}

/**
 * The actual Gitalk instance. Kept in its own lazily-loaded chunk (along with
 * Gitalk's CSS) so the heavy library only downloads when the comment section
 * is about to enter the viewport.
 */
export default function GitalkWidget({ slug, title, config }: GitalkWidgetProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");

  const owner = config.owner;
  const repo = config.repo;
  const clientID = config.clientID;
  const clientSecret = config.clientSecret;
  const proxy = config.proxy;
  const adminKey = config.admin.join(",");

  useEffect(() => {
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
  }, [slug, title, owner, repo, clientID, clientSecret, adminKey, proxy]);

  return (
    <div className="gitalk-runtime" data-status={status}>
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
