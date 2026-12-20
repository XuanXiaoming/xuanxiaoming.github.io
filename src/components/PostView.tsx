"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { handleCodeCopyClick } from "@/lib/code-copy";
import { renderMarkdown } from "@/lib/markdown";
import type { Highlighter } from "@/lib/markdown";
import { countChars, readingMinutes } from "@/lib/text-utils";
import { AUTH_CONFIGURED, REPO_READY, SITE } from "@/lib/site";
import type { GitalkRuntimeConfig } from "@/lib/types";
import { useContent } from "./ContentProvider";
import GitalkComments from "./GitalkComments";
import { ChevronDownIcon } from "./Icons";
import PostOwnerActions from "./PostOwnerActions";

const GITALK_CONFIG: GitalkRuntimeConfig | null = AUTH_CONFIGURED
  ? {
      owner: SITE.owner,
      repo: SITE.repo,
      clientID: SITE.clientId,
      clientSecret: SITE.clientSecret,
      admin: SITE.admins,
      proxy: SITE.oauthProxy,
    }
  : null;

export default function PostView() {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug") || "";
  const { posts, drafts, remoteChecked, refresh, about } = useContent();
  const siteTitle = about.profile.siteTitle || "晓明的博客";
  const [tocOpen, setTocOpen] = useState(true);
  const [highlighter, setHighlighter] = useState<Highlighter | null>(null);
  // Only the verified owner receives drafts; visitors fall through to 404.
  const post = slug ? posts.find((p) => p.slug === slug) || drafts.find((p) => p.slug === slug) || null : null;
  const isDraft = Boolean(post?.draft);

  // highlight.js is split into its own chunk and loaded after first paint.
  useEffect(() => {
    let alive = true;
    import("@/lib/highlight")
      .then((mod) => {
        if (alive) setHighlighter(() => mod.highlightCodeToHtml);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const html = useMemo(
    () => (post?.body ? renderMarkdown(post.body, highlighter ?? undefined) : ""),
    [post?.body, highlighter],
  );

  useEffect(() => {
    if (post) document.title = `${isDraft ? "【草稿】" : ""}${post.title} · ${siteTitle}`;
    return () => {
      document.title = siteTitle;
    };
  }, [post, isDraft, siteTitle]);

  // Esc closes an enlarged image.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        document.querySelectorAll(".prose-figure.is-zoomed").forEach((el) => el.classList.remove("is-zoomed"));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // If the post arrived via a #comments link (possibly after the remote refresh), scroll to it.
  useEffect(() => {
    if (!post || window.location.hash !== "#comments") return;
    const timer = window.setTimeout(() => {
      document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 140);
    return () => window.clearTimeout(timer);
  }, [post]);

  if (!post) {
    const checking = REPO_READY && !remoteChecked && Boolean(slug);
    return (
      <>
        <header className="page-head">
          <p className="page-kicker">{checking ? "Loading · 正在取稿" : "404 · Missing Plate"}</p>
          <h1 className="page-title">{checking ? "正在翻找这篇文稿" : "这一版，没有排上字"}</h1>
          <p className="page-lead">
            {checking
              ? "正在从内容仓库读取最新文章，稍等片刻。"
              : "你要找的文章可能已经撤下，或者链接里的 slug 不对。回到首页，重新翻一翻吧。"}
          </p>
        </header>
        <div className="empty-state auth-state" role="status" aria-live="polite">
          {checking ? (
            <span className="ink-spinner is-dark auth-spinner" aria-hidden="true" />
          ) : (
            <Link className="btn" href="/">
              回到首页
            </Link>
          )}
        </div>
      </>
    );
  }

  if (!post.body && !isDraft) {
    return (
      <>
        <header className="article-head">
          <h1 className="article-title">{post.title}</h1>
          <p className="article-meta">
            <span>作者：{post.author}</span>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>发布于 {post.date}</span>
          </p>
        </header>
        <div className="empty-state auth-state" role="status" aria-live="polite">
          {!remoteChecked ? (
            <>
              <span className="ink-spinner is-dark auth-spinner" aria-hidden="true" />
              <p>正在展开正文……</p>
            </>
          ) : (
            <>
              <p>正文没能从 GitHub 读取出来，请检查网络后重试。</p>
              <button type="button" className="btn btn-ghost" onClick={() => void refresh()}>
                重新加载
              </button>
            </>
          )}
        </div>
      </>
    );
  }

  const closeZoom = () => {
    document.querySelectorAll(".prose-figure.is-zoomed").forEach((el) => el.classList.remove("is-zoomed"));
  };
  const handleProseClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as Element | null;
    if (target?.closest("[data-code-copy]")) {
      void handleCodeCopyClick(target);
      return;
    }
    const figure = target instanceof Element ? target.closest<HTMLElement>(".prose-figure") : null;
    if (!figure) return;
    const willZoom = !figure.classList.contains("is-zoomed");
    closeZoom();
    if (willZoom) figure.classList.add("is-zoomed");
  };

  const index = isDraft ? -1 : posts.findIndex((p) => p.slug === post.slug);
  const prev = index > 0 ? posts[index - 1] : null;
  const next = index >= 0 && index < posts.length - 1 ? posts[index + 1] : null;
  const revisedDate =
    post.updatedAt && post.updatedAt.slice(0, 10) !== post.date ? post.updatedAt.slice(0, 10) : null;
  const minutes = readingMinutes(post.body);
  const chars = countChars(post.body);
  const toc = [...html.matchAll(/<h([23]) id="(sec-\d+)">([\s\S]*?)<\/h\1>/g)].map((m) => ({
    level: m[1],
    id: m[2],
    text: m[3]
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'"),
  }));
  const tocTree: { id: string; text: string; children: { id: string; text: string }[] }[] = [];
  for (const item of toc) {
    if (item.level === "2" || tocTree.length === 0) {
      tocTree.push({ id: item.id, text: item.text, children: [] });
    } else {
      tocTree[tocTree.length - 1].children.push({ id: item.id, text: item.text });
    }
  }

  return (
    <>
      <article>
        {isDraft ? (
          <p className="draft-banner" role="note">
            <span className="draft-pill">草稿</span>
            仅作者可见，访客看不到；这是预览页，不会创建评论区。
          </p>
        ) : null}
        <header className="article-head">
          <h1 className="article-title">{post.title}</h1>
          <p className="article-meta">
            <span>作者：{post.author}</span>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>{isDraft ? "写于" : "发布于"} {post.date}</span>
            {revisedDate ? (
              <>
                <span className="dot" aria-hidden="true">
                  ·
                </span>
                <span>修订于 {revisedDate}</span>
              </>
            ) : null}
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>约 {minutes} 分钟读完</span>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>{chars} 字</span>
          </p>
        </header>

        {tocTree.length >= 1 && toc.length >= 3 ? (
          <nav className={`post-toc${tocOpen ? " is-open" : " is-collapsed"}`} aria-label="文章目录">
            <button
              type="button"
              className="post-toc-toggle"
              onClick={() => setTocOpen((open) => !open)}
              aria-expanded={tocOpen}
              aria-controls="post-toc-body"
            >
              <span className="post-toc-title">目录</span>
              {tocOpen ? <span className="post-toc-count">{toc.length} 节</span> : null}
              <ChevronDownIcon />
            </button>
            <div className="post-toc-body" id="post-toc-body" inert={!tocOpen}>
              <div className="post-toc-inner">
                <ol className="post-toc-list">
                  {tocTree.map((node) => (
                    <li key={node.id} className="post-toc-node">
                      <a href={`#${node.id}`}>{node.text}</a>
                      {node.children.length > 0 ? (
                        <ol className="post-toc-children">
                          {node.children.map((child) => (
                            <li key={child.id}>
                              <a href={`#${child.id}`}>{child.text}</a>
                            </li>
                          ))}
                        </ol>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </nav>
        ) : null}

        {isDraft && !post.body ? (
          <div className="empty-state draft-empty">
            <p>这篇草稿还没有正文，点下方「编校」继续写；写完刊印发布后访客才能看到。</p>
          </div>
        ) : (
          <div
            className="prose"
            onClick={handleProseClick}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}

        <footer className="article-footer">
          <div className="od-cluster" aria-label="文章标签">
            <span className="label">标签</span>
            <div className="post-tags">
              {post.tags.map((tag) => (
                <Link key={tag} className="tag" href={`/tags/?tag=${encodeURIComponent(tag)}`}>
                  {tag}
                </Link>
              ))}
            </div>
          </div>
          <PostOwnerActions post={post} />
        </footer>
      </article>

      {isDraft ? null : (
      <nav className="post-nav" aria-label="相邻文章">
        {prev ? (
          <Link className="prev" href={`/posts/?slug=${encodeURIComponent(prev.slug)}`}>
            <span className="dir">上一篇</span>
            <span className="name">{prev.title}</span>
          </Link>
        ) : (
          <a className="prev disabled" aria-disabled="true" tabIndex={-1}>
            <span className="dir">上一篇</span>
            <span className="name">没有更多了</span>
          </a>
        )}
        {next ? (
          <Link className="next" href={`/posts/?slug=${encodeURIComponent(next.slug)}`}>
            <span className="dir">下一篇</span>
            <span className="name">{next.title}</span>
          </Link>
        ) : (
          <a className="next disabled" aria-disabled="true" tabIndex={-1}>
            <span className="dir">下一篇</span>
            <span className="name">没有更多了</span>
          </a>
        )}
      </nav>
      )}

      {isDraft ? null : (
        <section className="comments" id="comments" aria-labelledby="comments-title">
          <h2 className="section-title" id="comments-title">
            评论
          </h2>
          <GitalkComments slug={post.slug} title={post.title} config={GITALK_CONFIG} />
        </section>
      )}
    </>
  );
}
