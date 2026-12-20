"use client";

import { useEffect, useRef, useState } from "react";
import { normalizeAbout } from "@/lib/about-utils";
import { saveAboutData, savePosts } from "@/lib/github-client";
import { lockBodyScroll } from "@/lib/scroll-lock";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { downloadAllPostsZip } from "@/lib/export-utils";
import { CloseIcon, DownloadIcon } from "./Icons";
import ThemeToggle from "./ThemeToggle";
import { showToast } from "./ToastHost";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const { token } = useAuth();
  const { about, setAbout, posts, allPosts, setPosts } = useContent();

  const [penName, setPenName] = useState("");
  const [siteTitle, setSiteTitle] = useState("");
  const [siteSubtitle, setSiteSubtitle] = useState("");
  const [tagline, setTagline] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedOnce, setSavedOnce] = useState(false);
  const [exporting, setExporting] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const busyRef = useRef(false);
  const onCloseRef = useRef(onClose);
  busyRef.current = saving;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setPenName(about.profile.penName || "晓明");
    setSiteTitle(about.profile.siteTitle || "晓明的博客");
    setSiteSubtitle(about.profile.siteSubtitle || "Ming's Blog");
    setTagline((about.profile.tagline?.length ? about.profile.tagline : ["重新发现", "文字之美"]).join("\n"));
    setError("");
    setSaving(false);
    setSavedOnce(false);

    const unlock = lockBodyScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) onCloseRef.current();
      if (event.key === "Tab") {
        const panel = panelRef.current;
        if (!panel) return;
        const focusables = panel.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href]',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>("input")?.focus({ preventScroll: true });
    }, 280);
    return () => {
      unlock();
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
    // Reset the draft each time the drawer opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const close = () => {
    if (!busyRef.current) onClose();
  };

  const handleExportAll = async () => {
    if (exporting) return;
    setExporting(true);
    setError("");
    try {
      await downloadAllPostsZip(posts, about);
      showToast({ message: `已导出全部 ${posts.length} 篇 Markdown。`, tone: "ok" });
    } catch {
      setError("导出失败，请稍后重试。");
    } finally {
      setExporting(false);
    }
  };

  const save = async () => {
    if (saving) return;
    if (!token) {
      setError("登录状态已失效，请重新登录作者账号。");
      return;
    }
    const title = siteTitle.trim();
    const subtitle = siteSubtitle.trim();
    if (!title) {
      setError("站点标题不能为空。");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const normalized = normalizeAbout({
        ...about,
        profile: {
          ...about.profile,
          penName: penName.trim() || about.profile.penName,
          siteTitle: title,
          siteSubtitle: subtitle || about.profile.siteSubtitle,
          tagline: tagline.split("\n").map((line) => line.trim()),
        },
      });
      const authorName = normalized.profile.penName;
      const nextPosts = allPosts.map((post) => (post.author === authorName ? post : { ...post, author: authorName }));
      const postsChanged = nextPosts.some((post, index) => post !== allPosts[index]);

      await saveAboutData(normalized, token);
      if (postsChanged) await savePosts(nextPosts, token);

      setAbout(normalized);
      if (postsChanged) setPosts(nextPosts);
      setSavedOnce(true);
      showToast({ message: "设置已保存。", tone: "ok" });
      window.setTimeout(() => onCloseRef.current(), 220);
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error && err.message ? err.message : "保存失败，请稍后重试。");
    }
  };

  return (
    <div
      className={`editor-overlay settings-overlay${open ? " is-open" : ""}`}
      aria-hidden={!open}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <aside
        className="editor-panel settings-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        ref={panelRef}
        inert={!open}
      >
        <header className="editor-head">
          <div>
            <p className="composer-kicker">Settings · 站点设置</p>
            <h2 id="settings-title">设置</h2>
            <p className="editor-sub">
              这里的外观与身份设置对所有访客生效，保存后写入仓库的 <code>content/about.json</code>
              {penName.trim() !== (posts[0]?.author ?? "") ? " 与 content/posts.json" : ""}。
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={close} aria-label="关闭设置">
            <CloseIcon />
          </button>
        </header>

        <div className="editor-body">
          <section className="editor-group">
            <h3>外观主题</h3>
            <ThemeToggle variant="panel" />
          </section>

          <section className="editor-group">
            <h3>作者与站点</h3>
            <div className="field">
              <label htmlFor="set-pen-name">
                作者笔名<span className="opt">所有文章与首页列表的作者统一显示为这个名字</span>
              </label>
              <input
                id="set-pen-name"
                name="penName"
                type="text"
                value={penName}
                maxLength={24}
                placeholder="晓明"
                onChange={(e) => setPenName(e.target.value)}
              />
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="set-site-title">站点标题（中文）</label>
                <input
                  id="set-site-title"
                  name="siteTitle"
                  type="text"
                  value={siteTitle}
                  maxLength={24}
                  placeholder="晓明的博客"
                  onChange={(e) => setSiteTitle(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-site-subtitle">印章英文副标</label>
                <input
                  id="set-site-subtitle"
                  name="siteSubtitle"
                  type="text"
                  value={siteSubtitle}
                  maxLength={24}
                  placeholder="Ming's Blog"
                  onChange={(e) => setSiteSubtitle(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="set-tagline">
                侧栏标语<span className="opt">每行一句，最多 4 行；换不换行由你决定</span>
              </label>
              <textarea
                id="set-tagline"
                name="tagline"
                rows={3}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder={"重新发现\n文字之美"}
              />
            </div>
          </section>

          <section className="editor-group">
            <h3>数据与导出</h3>
            <div className="settings-export">
              <div>
                <p className="settings-export-title">导出全部博文</p>
                <p className="settings-export-hint">
                  把全部 {posts.length} 篇文章导出为 Markdown（含标题、日期、作者、标签等 front matter）并打包成 ZIP，同时附带 about.json 与站点设置，方便本地备份或迁移。
                </p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void handleExportAll()} disabled={exporting}>
                <DownloadIcon />
                <span>{exporting ? "正在打包…" : "导出全部 Markdown"}</span>
              </button>
            </div>
          </section>

          {error ? (
            <div className="form-status is-err" role="alert">
              {error}
            </div>
          ) : null}
        </div>

        <footer className="editor-foot">
          <p className="editor-foot-note">{savedOnce ? "已保存。" : "保存后立即生效，并同步更新仓库中的内容文件。"}</p>
          <div className="editor-foot-actions">
            <button type="button" className="btn btn-ghost" onClick={close} disabled={saving}>
              取消
            </button>
            <button type="button" className="btn btn-publish" onClick={save} disabled={saving}>
              {saving ? "保存中…" : "保存设置"}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  );
}
