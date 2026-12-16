"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { flushSync } from "react-dom";
import { buildPost, sortPosts } from "@/lib/content-utils";
import { withBase } from "@/lib/site";
import type { ValidPostInput } from "@/lib/content-utils";
import { savePosts } from "@/lib/github-client";
import type { Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { CloseIcon, CommentIcon, PlusIcon } from "./Icons";
import PostComposer from "./PostComposer";
import { showToast } from "./ToastHost";

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function HomeFeed() {
  const { session, token } = useAuth();
  const { posts, setPosts } = useContent();
  const canEdit = session.canEdit;

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [freshSlug, setFreshSlug] = useState<string | null>(null);

  const listRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const freshTimer = useRef(0);

  useEffect(() => {
    return () => window.clearTimeout(freshTimer.current);
  }, []);

  const scrollToDesk = useCallback(() => {
    window.setTimeout(() => {
      barRef.current?.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "nearest",
      });
    }, 80);
  }, []);

  // The build-time snapshot carries list metadata only; once full bodies arrive
  // from GitHub, refresh the post being edited so the composer is prefilled.
  useEffect(() => {
    if (!editing) return;
    const fresh = posts.find((p) => p.slug === editing.slug);
    if (fresh && fresh.body && fresh.body !== editing.body) setEditing(fresh);
  }, [posts, editing]);

  // Editing is owner-only: a lost session immediately closes the desk.
  useEffect(() => {
    if (!canEdit) {
      setOpen(false);
      setEditing(null);
    }
  }, [canEdit]);

  // Read /?compose=1 and /?edit=<slug> from the URL after mount (or from the
  // "写文章" button on the same page). Reading location.search here instead of
  // useSearchParams lets the whole feed be prerendered into static HTML, so
  // first paint no longer waits for JavaScript / hydration.
  useEffect(() => {
    const applyQuery = () => {
      const params = new URLSearchParams(window.location.search);
      const compose = params.get("compose");
      const edit = params.get("edit");
      if (!canEdit) return;
      if (compose === "1") {
        setEditing(null);
        setOpen(true);
        window.history.replaceState(null, "", withBase("/"));
        scrollToDesk();
        return;
      }
      if (edit) {
        const target = posts.find((p) => p.slug === edit);
        if (!target) return;
        setEditing(target);
        setOpen(true);
        window.history.replaceState(null, "", withBase("/"));
        scrollToDesk();
      }
    };
    const onOpenComposer = () => {
      if (!canEdit) return;
      setEditing(null);
      setOpen(true);
      scrollToDesk();
    };
    applyQuery();
    window.addEventListener("lp-open-composer", onOpenComposer);
    window.addEventListener("popstate", applyQuery);
    return () => {
      window.removeEventListener("lp-open-composer", onOpenComposer);
      window.removeEventListener("popstate", applyQuery);
    };
  }, [canEdit, posts, scrollToDesk]);

  const openNew = useCallback(() => {
    setEditing(null);
    setOpen(true);
    scrollToDesk();
  }, [scrollToDesk]);

  const handleCancel = useCallback(() => {
    setOpen(false);
    setEditing(null);
  }, []);

  const commitPublished = useCallback(
    (post: Post, mode: "create" | "edit", next: Post[]) => {
      const list = listRef.current;
      const before = new Map<string, number>();
      if (list) {
        list.querySelectorAll<HTMLElement>("[data-post-slug]").forEach((el) => {
          before.set(el.dataset.postSlug || "", el.getBoundingClientRect().top);
        });
      }

      flushSync(() => {
        setPosts(next);
        setOpen(false);
        setEditing(null);
        setFreshSlug(post.slug);
      });

      if (list && !prefersReducedMotion()) {
        list.querySelectorAll<HTMLElement>("[data-post-slug]").forEach((el) => {
          const slug = el.dataset.postSlug || "";
          const oldTop = before.get(slug);
          if (oldTop === undefined) return;
          const delta = oldTop - el.getBoundingClientRect().top;
          if (Math.abs(delta) > 1) {
            el.animate(
              [{ transform: `translate3d(0, ${delta}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
              { duration: 620, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
            );
          }
        });
      }

      window.clearTimeout(freshTimer.current);
      freshTimer.current = window.setTimeout(() => setFreshSlug(null), 2600);

      showToast({
        message: mode === "edit" ? `《${post.title}》已重新刊印。` : `《${post.title}》已刊印发布。`,
        tone: "ok",
        action: { label: "阅读全文", href: `/posts/?slug=${encodeURIComponent(post.slug)}` },
      });
    },
    [setPosts],
  );

  /** Persist to the GitHub repo first, then glide the list with FLIP. */
  const handleSave = useCallback(
    async (input: ValidPostInput, editingPost: Post | null): Promise<Post> => {
      if (!token) throw new Error("登录状态已失效，请重新登录作者账号。");
      const post = buildPost(input, editingPost);
      const exists = posts.some((p) => p.slug === post.slug);
      const next = sortPosts(exists ? posts.map((p) => (p.slug === post.slug ? post : p)) : [...posts, post]);
      await savePosts(next, token);
      commitPublished(post, editingPost ? "edit" : "create", next);
      return post;
    },
    [token, posts, commitPublished],
  );

  return (
    <>
      <header className="page-head">
        <p className="page-kicker">Typography · Letterpress Journal</p>
        <h1 className="page-title">字里行间，重新发现文字之美</h1>
        <p className="page-lead">
          一方小小的活字，排出旧日文章的呼吸。这里收录名家短篇与读书笔记，慢一点读，字就有了分量。
        </p>
      </header>

      {canEdit ? (
        <>
          <div className="compose-bar" id="compose" ref={barRef}>
            <div className="compose-bar-copy">
              <span className="compose-mark" aria-hidden="true">
                新刊
              </span>
              <p>
                <strong>{editing ? `正在编校《${editing.title}》` : "有新想法？"}</strong>
                <span>{editing ? "改好后重新刊印，首页立即更新。" : "就在首页排字，写完即可刊印发布。"}</span>
              </p>
            </div>
            <button
              type="button"
              className={`btn compose-toggle${open ? " is-open" : ""}`}
              aria-expanded={open}
              aria-controls="compose-panel"
              onClick={open ? handleCancel : openNew}
            >
              {open ? (
                <>
                  <CloseIcon />
                  <span>收起排字台</span>
                </>
              ) : (
                <>
                  <PlusIcon />
                  <span>新排一篇</span>
                </>
              )}
            </button>
          </div>

          <PostComposer open={open} editing={editing} onCancel={handleCancel} onSave={handleSave} />
        </>
      ) : null}

      <section className="post-list" aria-label="文章列表" ref={listRef}>
        {posts.length === 0 ? (
          <div className="empty-state">
            <p>{canEdit ? "还没有文章，点上面的「新排一篇」开始吧。" : "还没有文章，敬请期待。"}</p>
          </div>
        ) : null}
        {posts.map((post, index) => (
          <article
            key={post.slug}
            className={`post-item${freshSlug === post.slug ? " is-fresh" : ""}`}
            data-post-slug={post.slug}
            style={{ "--i": Math.min(index, 6) } as CSSProperties}
          >
            <h2 className="post-title">
              <Link href={`/posts/?slug=${encodeURIComponent(post.slug)}`}>{post.title}</Link>
            </h2>
            <p className="post-meta">
              <span>发布于 {post.date}</span>
              <span className="dot" aria-hidden="true">
                ·
              </span>
              <Link className="comment-link" href={`/posts/?slug=${encodeURIComponent(post.slug)}#comments`}>
                <CommentIcon />
                参与评论
              </Link>
            </p>
            <p className="post-excerpt">
              <span className="lead">作者：{post.author}</span>
              {post.excerpt}
            </p>
            {post.tags.length > 0 ? (
              <div className="post-tags">
                {post.tags.map((tag) => (
                  <Link key={tag} className="tag" href={`/tags/?tag=${encodeURIComponent(tag)}`}>
                    {tag}
                  </Link>
                ))}
              </div>
            ) : null}
          </article>
        ))}
      </section>
    </>
  );
}
