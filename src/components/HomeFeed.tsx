"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { flushSync } from "react-dom";
import { buildPost, sortPosts } from "@/lib/content-utils";
import { withBase } from "@/lib/site";
import { countChars } from "@/lib/text-utils";
import type { ValidPostInput } from "@/lib/content-utils";
import { savePosts } from "@/lib/github-client";
import type { Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { ChevronDownIcon, CloseIcon, CommentIcon, PenIcon, PlusIcon, SearchIcon } from "./Icons";
import Pagination from "./Pagination";
import PostDeleteButton from "./PostDeleteButton";
import { showToast } from "./ToastHost";

// The composer is only needed for the owner; keep it out of the visitor bundle.
const PostComposer = dynamic(() => import("./PostComposer"), { ssr: false });

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const PAGE_SIZE = 5;

interface SearchHit {
  slug: string;
  title: string;
  date: string;
  excerpt: string;
}

let pagefindLoader: Promise<{ search: (query: string) => Promise<{ results: { data: () => Promise<Record<string, unknown>> }[] }>; init?: () => Promise<void> }> | null = null;

/** Load the generated /pagefind/pagefind.js at runtime without bundling it. */
function loadPagefind() {
  if (!pagefindLoader) {
    const url = withBase("/pagefind/pagefind.js");
    const dynamicImport = new Function("u", "return import(u)") as (u: string) => Promise<{
      search: (query: string) => Promise<{ results: { data: () => Promise<Record<string, unknown>> }[] }>;
      init?: () => Promise<void>;
    }>;
    pagefindLoader = dynamicImport(url)
      .then(async (pf) => {
        if (typeof pf.init === "function") await pf.init();
        return pf;
      })
      .catch((error) => {
        pagefindLoader = null;
        throw error;
      });
  }
  return pagefindLoader;
}

export default function HomeFeed() {
  const { session, token } = useAuth();
  const { posts, drafts, setPosts } = useContent();
  const canEdit = session.canEdit;

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Post | null>(null);
  const [freshSlug, setFreshSlug] = useState<string | null>(null);
  const [draftsOpen, setDraftsOpen] = useState(true);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searchState, setSearchState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [searchPage, setSearchPage] = useState(1);
  const searchSeq = useRef(0);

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
    const fresh = posts.find((p) => p.slug === editing.slug) || drafts.find((p) => p.slug === editing.slug);
    if (fresh && fresh.body && fresh.body !== editing.body) setEditing(fresh);
  }, [posts, drafts, editing]);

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
        const target = posts.find((p) => p.slug === edit) || drafts.find((p) => p.slug === edit);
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
  }, [canEdit, posts, drafts, scrollToDesk]);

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
    (post: Post, mode: "create" | "edit", rawNext: Post[], publishedNext: Post[]) => {
      const list = listRef.current;
      const before = new Map<string, number>();
      if (list) {
        list.querySelectorAll<HTMLElement>("[data-post-slug]").forEach((el) => {
          before.set(el.dataset.postSlug || "", el.getBoundingClientRect().top);
        });
      }

      const targetPage =
        mode === "create"
          ? 1
          : Math.min(
              Math.max(1, Math.ceil(publishedNext.length / PAGE_SIZE)),
              Math.floor(
                Math.max(0, publishedNext.findIndex((p) => p.slug === post.slug)) / PAGE_SIZE,
              ) + 1,
            );

      flushSync(() => {
        setPosts(rawNext);
        setOpen(false);
        setEditing(null);
        setFreshSlug(post.slug);
        setPage(targetPage);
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
      const raw = [...posts, ...drafts];
      const exists = raw.some((p) => p.slug === post.slug);
      const next = sortPosts(exists ? raw.map((p) => (p.slug === post.slug ? post : p)) : [...raw, post]);
      await savePosts(next, token);
      if (post.draft) {
        // Drafts stay out of the public feed, search and tags.
        flushSync(() => {
          setPosts(next);
          setOpen(false);
          setEditing(null);
        });
        const wasPublished = Boolean(editingPost && !editingPost.draft);
        showToast({
          message: wasPublished
            ? `《${post.title}》已转为草稿，访客暂时看不到。`
            : `《${post.title}》已保存为草稿，访客暂时看不到。`,
          tone: "ok",
        });
        return post;
      }
      commitPublished(post, editingPost ? "edit" : "create", next, next.filter((p) => !p.draft));
      return post;
    },
    [token, posts, drafts, setPosts, commitPublished],
  );

  const openDraft = useCallback(
    (draft: Post) => {
      setEditing(draft);
      setOpen(true);
      scrollToDesk();
    },
    [scrollToDesk],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setSubmittedQuery(query.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const q = submittedQuery;
    const seq = ++searchSeq.current;
    setSearchPage(1);
    if (!q) {
      setSearchHits([]);
      setSearchState("idle");
      return;
    }
    setSearchState("loading");
    let cancelled = false;
    (async () => {
      try {
        const pf = await loadPagefind();
        const search = await pf.search(q);
        const top = search.results.slice(0, 100);
        const records = await Promise.all(top.map((r) => r.data()));
        if (cancelled || seq !== searchSeq.current) return;
        const hits: SearchHit[] = records
          .map((data) => {
            const meta = (data.meta || {}) as Record<string, string>;
            return {
              slug: meta.slug || "",
              title: meta.title || "",
              date: meta.date || "",
              excerpt: (typeof data.excerpt === "string" && data.excerpt) || meta.excerpt || "",
            };
          })
          .filter((hit) => hit.slug);
        setSearchHits(hits);
        setSearchState("done");
      } catch {
        if (!cancelled && seq === searchSeq.current) {
          setSearchHits([]);
          setSearchState("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [submittedQuery]);

  const totalPages = Math.max(1, Math.ceil(posts.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedPosts = posts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const isSearching = submittedQuery.length > 0;
  const searchTotalPages = Math.max(1, Math.ceil(searchHits.length / PAGE_SIZE));
  const safeSearchPage = Math.min(Math.max(1, searchPage), searchTotalPages);
  const pagedSearchHits = searchHits.slice((safeSearchPage - 1) * PAGE_SIZE, safeSearchPage * PAGE_SIZE);
  const clearSearch = () => {
    setQuery("");
    setSubmittedQuery("");
    setSearchPage(1);
  };
  const goToSearchPage = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), searchTotalPages);
      if (clamped === safeSearchPage) return;
      setSearchPage(clamped);
      window.requestAnimationFrame(() => {
        listRef.current?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      });
    },
    [safeSearchPage, searchTotalPages],
  );

  const goToPage = useCallback(
    (target: number) => {
      const clamped = Math.min(Math.max(1, target), totalPages);
      if (clamped === safePage) return;
      setPage(clamped);
      window.requestAnimationFrame(() => {
        listRef.current?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "start",
        });
      });
    },
    [safePage, totalPages],
  );

  return (
    <>
      <header className="page-head">
        <p className="page-kicker">Ming&apos;s Blog · 技术笔记与生活记录</p>
        <h1 className="page-title">晓明的博客</h1>
        <p className="page-lead">
          平时做运维开发，顺手把工作里踩过的坑、查过的资料记在这里。也有几篇是 2014 年以来攒下的老文章，写得一般，但都是真的。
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

      {canEdit && drafts.length > 0 ? (
        <section className={`draft-box${draftsOpen ? " is-open" : " is-collapsed"}`} aria-label="草稿">
          <button
            type="button"
            className="draft-box-head"
            onClick={() => setDraftsOpen((value) => !value)}
            aria-expanded={draftsOpen}
            aria-controls="draft-list-body"
          >
            <span className="draft-mark" aria-hidden="true">
              草稿
            </span>
            <span className="draft-box-copy">
              <strong>草稿 · {drafts.length} 篇</strong>
              <span className="draft-box-note">仅自己可见，访客看不到；预览不会创建评论区。</span>
            </span>
            <span className="draft-toggle" aria-hidden="true">
              <span>{draftsOpen ? "收起" : "展开"}</span>
              <ChevronDownIcon />
            </span>
          </button>
          <div className="draft-body" id="draft-list-body" inert={!draftsOpen}>
            <div className="draft-body-inner">
          <ul className="draft-list">
            {drafts.map((draft) => (
              <li key={draft.slug} className="draft-item">
                <div className="draft-item-main">
                  <Link
                    className="draft-title"
                    href={`/posts/?slug=${encodeURIComponent(draft.slug)}`}
                  >
                    {draft.title}
                  </Link>
                  <span className="draft-meta">
                    更新于 {draft.updatedAt.slice(0, 10) || draft.date} ·{" "}
                    {draft.body.trim() ? `${countChars(draft.body)} 字` : "暂无正文"}
                  </span>
                </div>
                <div className="draft-item-actions">
                  <Link
                    className="text-action"
                    href={`/posts/?slug=${encodeURIComponent(draft.slug)}`}
                  >
                    预览
                  </Link>
                  <button type="button" className="text-action" onClick={() => openDraft(draft)}>
                    <PenIcon />
                    <span>继续编辑</span>
                  </button>
                  <PostDeleteButton slug={draft.slug} title={draft.title} />
                </div>
              </li>
            ))}
          </ul>
            </div>
          </div>
        </section>
      ) : null}

      <div className="search-bar" role="search">
        <SearchIcon />
        <input
          id="site-search"
          name="q"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索标题、标签或正文…"
          aria-label="搜索文章"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
        />
        {query ? (
          <button type="button" className="search-clear" onClick={clearSearch} aria-label="清空搜索">
            <CloseIcon />
          </button>
        ) : null}
      </div>

      <section className="post-list" aria-label="文章列表" ref={listRef}>
        {isSearching ? (
          searchState === "loading" ? (
            <div className="empty-state auth-state" role="status" aria-live="polite">
              <span className="ink-spinner is-dark auth-spinner" aria-hidden="true" />
              <p>正在搜索「{submittedQuery}」……</p>
            </div>
          ) : searchState === "error" ? (
            <div className="empty-state">
              <p>搜索索引没能加载出来，请刷新页面后再试。</p>
            </div>
          ) : searchHits.length === 0 ? (
            <div className="empty-state search-empty">
              <p>没有找到与「{submittedQuery}」相关的文章。</p>
              <button type="button" className="btn btn-ghost" onClick={clearSearch}>
                清空搜索
              </button>
            </div>
          ) : (
            <div className="post-page search-results" key={`${submittedQuery}-${safeSearchPage}`}>
              <p className="search-summary" aria-live="polite">
                找到 <strong>{searchHits.length}</strong> 篇与「{submittedQuery}」相关的文章
                {searchTotalPages > 1 ? ` · 第 ${safeSearchPage} / ${searchTotalPages} 页` : ""}
              </p>
              {pagedSearchHits.map((hit, index) => {
                const full = posts.find((post) => post.slug === hit.slug);
                const tags = full?.tags ?? [];
                return (
                  <article
                    key={hit.slug}
                    className="post-item search-result"
                    style={{ "--i": Math.min(index, 6) } as CSSProperties}
                  >
                    <h2 className="post-title">
                      <Link href={`/posts/?slug=${encodeURIComponent(hit.slug)}`}>{full?.title || hit.title}</Link>
                    </h2>
                    <p className="post-meta">
                      <span>发布于 {full?.date || hit.date}</span>
                    </p>
                    <p
                      className="post-excerpt search-excerpt"
                      dangerouslySetInnerHTML={{ __html: hit.excerpt || full?.excerpt || "" }}
                    />
                    {tags.length > 0 ? (
                      <div className="post-tags">
                        {tags.map((tag) => (
                          <Link key={tag} className="tag" href={`/tags/?tag=${encodeURIComponent(tag)}`}>
                            {tag}
                          </Link>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )
        ) : posts.length === 0 ? (
          <div className="empty-state">
            <p>{canEdit ? "还没有文章，点上面的「新排一篇」开始吧。" : "还没有文章，敬请期待。"}</p>
          </div>
        ) : (
          <div className="post-page" key={safePage}>
            {pagedPosts.map((post, index) => (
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
          </div>
        )}
      </section>

      {!isSearching ? (
        <Pagination page={safePage} totalPages={totalPages} onChange={goToPage} />
      ) : searchState === "done" && searchHits.length > 0 ? (
        <Pagination
          page={safeSearchPage}
          totalPages={searchTotalPages}
          onChange={goToSearchPage}
          label="搜索结果分页"
        />
      ) : null}
    </>
  );
}
