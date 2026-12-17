"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { handleCodeCopyClick } from "@/lib/code-copy";
import { renderMarkdown } from "@/lib/markdown";
import { countChars, readingMinutes } from "@/lib/text-utils";
import { AUTH_CONFIGURED, REPO_READY, SITE } from "@/lib/site";
import type { GitalkRuntimeConfig } from "@/lib/types";
import { useContent } from "./ContentProvider";
import GitalkComments from "./GitalkComments";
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
  const { posts, remoteChecked, refresh, about } = useContent();
  const siteTitle = about.profile.siteTitle || "晓明的博客";
  const post = slug ? posts.find((p) => p.slug === slug) || null : null;

  useEffect(() => {
    if (post) document.title = `${post.title} · ${siteTitle}`;
    return () => {
      document.title = siteTitle;
    };
  }, [post, siteTitle]);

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

  if (!post.body) {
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

  const figureFrom = (target: EventTarget | null): HTMLElement | null =>
    target instanceof Element ? target.closest<HTMLElement>(".prose-figure") : null;
  const handleProseOver = (event: ReactMouseEvent<HTMLDivElement>) => {
    const figure = figureFrom(event.target);
    if (!figure) return;
    const related = event.relatedTarget as Node | null;
    if (related && figure.contains(related)) return;
    figure.classList.add("is-zoomed");
  };
  const handleProseOut = (event: ReactMouseEvent<HTMLDivElement>) => {
    const figure = figureFrom(event.target);
    if (!figure) return;
    const related = event.relatedTarget as Node | null;
    if (related && figure.contains(related)) return;
    figure.classList.remove("is-zoomed");
  };

  const index = posts.findIndex((p) => p.slug === post.slug);
  const prev = index > 0 ? posts[index - 1] : null;
  const next = index >= 0 && index < posts.length - 1 ? posts[index + 1] : null;
  const html = renderMarkdown(post.body);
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

  return (
    <>
      <article>
        <header className="article-head">
          <h1 className="article-title">{post.title}</h1>
          <p className="article-meta">
            <span>作者：{post.author}</span>
            <span className="dot" aria-hidden="true">
              ·
            </span>
            <span>发布于 {post.date}</span>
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

        {toc.length >= 3 ? (
          <nav className="post-toc" aria-label="文章目录">
            <p className="post-toc-title">目录</p>
            <ol className="post-toc-list">
              {toc.map((item) => (
                <li key={item.id} className={`post-toc-item level-${item.level}`}>
                  <a href={`#${item.id}`}>{item.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div
          className="prose"
          onClick={(event) => void handleCodeCopyClick(event.target)}
          onMouseOver={handleProseOver}
          onMouseOut={handleProseOut}
          dangerouslySetInnerHTML={{ __html: html }}
        />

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

      <section className="comments" id="comments" aria-labelledby="comments-title">
        <h2 className="section-title" id="comments-title">
          评论
        </h2>
        <GitalkComments slug={post.slug} title={post.title} config={GITALK_CONFIG} />
      </section>
    </>
  );
}
