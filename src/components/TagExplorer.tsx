"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { withBase } from "@/lib/site";
import { useContent } from "./ContentProvider";
import Pagination from "./Pagination";

const PAGE_SIZE = 5;

export default function TagExplorer() {
  const { posts, remoteChecked } = useContent();
  const [active, setActive] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const cloudRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  // Read ?tag= after mount so this page is fully prerendered into static HTML.
  useEffect(() => {
    const read = () => {
      setActive(new URLSearchParams(window.location.search).get("tag"));
      setPage(1);
    };
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const counts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const post of posts) {
      for (const tag of post.tags) map[tag] = (map[tag] || 0) + 1;
    }
    return map;
  }, [posts]);

  const allTags = useMemo(
    () =>
      Object.keys(counts).sort(
        (a, b) => counts[b] - counts[a] || a.localeCompare(b, "zh-Hans-CN"),
      ),
    [counts],
  );

  const activeTag = active && counts[active] ? active : null;

  const setTag = useCallback(
    (tag: string | null) => {
      const next = tag && counts[tag] ? tag : null;
      setActive(next);
      setPage(1);
      try {
        window.history.replaceState(
          null,
          "",
          next ? withBase(`/tags/?tag=${encodeURIComponent(next)}`) : withBase("/tags/"),
        );
      } catch {
        /* URL sync is optional metadata; filtering still works */
      }
      window.requestAnimationFrame(() => {
        const buttons = cloudRef.current?.querySelectorAll<HTMLButtonElement>("button.tag");
        buttons?.forEach((btn) => {
          if ((btn.dataset.tag || null) === next) btn.focus({ preventScroll: true });
        });
      });
    },
    [counts],
  );

  const visible = posts.filter((post) => activeTag === null || post.tags.includes(activeTag));
  const listKey = activeTag ?? "__all__";
  const checking = posts.length === 0 && !remoteChecked;
  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedVisible = visible.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), totalPages);
      if (clamped === safePage) return;
      setPage(clamped);
      window.requestAnimationFrame(() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        resultsRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      });
    },
    [safePage, totalPages],
  );

  return (
    <>
      <header className="page-head">
        <p className="page-kicker">Index · 标题目录</p>
        <h1 className="page-title">标签</h1>
        <p className="page-lead">像翻检旧书目录一样，挑一个词，看看它牵出了哪些篇章。</p>
      </header>

      <section aria-labelledby="cloud-title">
        <h2 className="section-title" id="cloud-title">
          全部标签
        </h2>
        <div className="tag-cloud" id="tag-cloud" role="group" aria-label="标签筛选" ref={cloudRef}>
          <button
            type="button"
            className="tag"
            data-tag=""
            aria-pressed={activeTag === null}
            onClick={() => setTag(null)}
          >
            全部
            <span className="count">{posts.length}</span>
          </button>
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag"
              data-tag={tag}
              aria-pressed={activeTag === tag}
              onClick={() => setTag(tag)}
            >
              {tag}
              <span className="count">{counts[tag]}</span>
            </button>
          ))}
        </div>
        <p className="tag-summary" id="tag-summary" aria-live="polite">
          <strong>{activeTag === null ? "全部文章" : `标签「${activeTag}」`}</strong>
          <span key={`${listKey}-${safePage}`} className="tag-summary-count">
            {" "}
            · 共 {visible.length} 篇{totalPages > 1 ? ` · 第 ${safePage} / ${totalPages} 页` : ""}
          </span>
        </p>
      </section>

      <section aria-label="文章结果" ref={resultsRef} className="tag-results">
        {checking ? (
          <div className="empty-state auth-state" role="status" aria-live="polite">
            <span className="ink-spinner is-dark auth-spinner" aria-hidden="true" />
            <p>正在读取最新文章目录…</p>
          </div>
        ) : visible.length > 0 ? (
          <div className="filtered-list" id="tag-list" key={`${listKey}-${safePage}`}>
            {pagedVisible.map((post, index) => (
              <article
                key={post.slug}
                className="filtered-item"
                style={{ "--i": Math.min(index, 6) } as CSSProperties}
              >
                <h3>
                  <Link href={`/posts/?slug=${encodeURIComponent(post.slug)}`}>{post.title}</Link>
                </h3>
                <p className="filtered-meta">
                  {post.author} · 发布于 {post.date}
                </p>
                <p>{post.excerpt}</p>
                <div className="post-tags">
                  {post.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`tag${activeTag === tag ? " is-active" : ""}`}
                      aria-pressed={activeTag === tag}
                      onClick={() => setTag(tag)}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state" id="tag-empty">
            <p>这个标签下暂时没有文章。</p>
            <button className="btn btn-ghost" type="button" onClick={() => setTag(null)}>
              查看全部文章
            </button>
          </div>
        )}
        {!checking ? <Pagination page={safePage} totalPages={totalPages} onChange={goToPage} /> : null}
      </section>
    </>
  );
}
