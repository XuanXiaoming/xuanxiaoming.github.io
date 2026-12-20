"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cleanupPostImages, savePosts } from "@/lib/github-client";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { TrashIcon } from "./Icons";
import { showToast } from "./ToastHost";

interface PostDeleteButtonProps {
  slug: string;
  title: string;
}

export default function PostDeleteButton({ slug, title }: PostDeleteButtonProps) {
  const router = useRouter();
  const { token } = useAuth();
  const { allPosts, setPosts } = useContent();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const confirmRef = useRef<HTMLButtonElement>(null);
  const leaveTimer = useRef(0);

  const close = () => {
    if (pending) return;
    setLeaving(true);
    window.clearTimeout(leaveTimer.current);
    leaveTimer.current = window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
      setError("");
    }, 200);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    const unlockScroll = lockBodyScroll();
    const focusTimer = window.setTimeout(() => confirmRef.current?.focus(), 120);
    return () => {
      unlockScroll();
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
      window.clearTimeout(leaveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pending]);

  const confirmDelete = async () => {
    if (pending) return;
    if (!token) {
      setError("登录状态已失效，请重新登录作者账号。");
      return;
    }
    setPending(true);
    setError("");
    try {
      const removing = allPosts.find((post) => post.slug === slug);
      const next = allPosts.filter((post) => post.slug !== slug);
      await savePosts(next, token);
      setPosts(next);

      // Remove images that no remaining post references (main file + variants).
      let cleanup = { deleted: 0, failed: 0 };
      if (removing) {
        try {
          cleanup = await cleanupPostImages(removing.body, next, token);
        } catch {
          cleanup = { deleted: 0, failed: 1 };
        }
      }

      setPending(false);
      setLeaving(true);
      window.setTimeout(() => {
        setOpen(false);
        setLeaving(false);
      }, 200);
      const imageNote = cleanup.deleted > 0 ? `，并清理了 ${cleanup.deleted} 张图片` : "";
      const failNote = cleanup.failed > 0 ? "（部分图片未能清理，可稍后在仓库中手动处理）" : "";
      showToast({
        message: `《${title}》已撤下${imageNote}${failNote}。`,
        tone: cleanup.failed > 0 ? "err" : "ok",
      });
      router.push("/");
    } catch (err) {
      setPending(false);
      setError(err instanceof Error && err.message ? err.message : "撤下失败，请稍后重试。");
    }
  };

  return (
    <>
      <button type="button" className="text-action is-danger" onClick={() => setOpen(true)}>
        <TrashIcon />
        <span>撤下</span>
      </button>

      {open ? (
        <div
          className={`modal-layer${leaving ? " is-leaving" : ""}`}
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-desc">
            <span className="modal-seal" aria-hidden="true">
              撤
            </span>
            <h2 id="delete-title">撤下《{title}》？</h2>
            <p id="delete-desc">
              这篇博文会从首页与标签页移除，GitHub 仓库里的 <code>content/posts.json</code> 会同步更新；只属于这篇文章的图片（含多尺寸变体）也会一并从仓库删除，其他文章仍在使用的图片（含草稿）会保留。评论仍留在 GitHub Issue 中，此操作无法撤销。
            </p>
            {error ? (
              <div className="form-status is-err" role="alert">
                {error}
              </div>
            ) : null}
            <div className="modal-actions">
              <button type="button" className="btn btn-ghost" onClick={close} disabled={pending}>
                先留着
              </button>
              <button ref={confirmRef} type="button" className="btn btn-danger" onClick={confirmDelete} disabled={pending}>
                {pending ? "正在撤下…" : "确认撤下"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
