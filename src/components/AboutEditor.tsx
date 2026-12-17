"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { prepareImage, uploadImage } from "@/lib/image-client";
import { lockBodyScroll } from "@/lib/scroll-lock";
import type { AboutData, ContactIcon } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { CloseIcon, ImageIcon, PlusIcon, TrashIcon } from "./Icons";

const ICON_OPTIONS: { value: ContactIcon; label: string }[] = [
  { value: "mail", label: "邮件" },
  { value: "github", label: "GitHub" },
  { value: "steam", label: "Steam" },
  { value: "x", label: "X" },
  { value: "link", label: "普通链接" },
];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

interface AboutEditorProps {
  open: boolean;
  data: AboutData;
  onClose: () => void;
  onSave: (draft: AboutData) => Promise<AboutData>;
}

export default function AboutEditor({ open, data, onClose, onSave }: AboutEditorProps) {
  const { token } = useAuth();
  const [draft, setDraft] = useState<AboutData>(() => clone(data));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [avatarError, setAvatarError] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(false);
  busyRef.current = saving || uploading;
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    setDraft(clone(data));
    setSaving(false);
    setError("");
    setUploading(false);
    setUploadProgress(0);
    setAvatarError("");
    const unlockScroll = lockBodyScroll();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busyRef.current) {
        onCloseRef.current();
        return;
      }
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
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLInputElement>("input, textarea")?.focus({ preventScroll: true });
    }, 280);
    return () => {
      unlockScroll();
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
    };
  }, [open, data]);

  const patchProfile = (patch: Partial<AboutData["profile"]>) =>
    setDraft((d) => ({ ...d, profile: { ...d.profile, ...patch } }));

  const patchContact = (patch: Partial<AboutData["contact"]>) =>
    setDraft((d) => ({ ...d, contact: { ...d.contact, ...patch } }));

  const updateSection = (index: number, patch: Partial<AboutData["sections"][number]>) =>
    setDraft((d) => ({
      ...d,
      sections: d.sections.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    }));

  const addSection = () =>
    setDraft((d) => ({ ...d, sections: [...d.sections, { title: "", paragraphs: [""], bullets: [] }] }));

  const removeSection = (index: number) =>
    setDraft((d) => ({ ...d, sections: d.sections.filter((_, i) => i !== index) }));

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file || uploading || saving) return;
    setAvatarError("");
    if (!token) {
      setAvatarError("登录状态已失效，请重新登录作者账号后再上传头像。");
      return;
    }
    if (!/^image\/(jpeg|png|webp|gif|avif)$/i.test(file.type)) {
      setAvatarError("仅支持 JPG、PNG、WebP、GIF、AVIF 图片。");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setAvatarError("原图超过 25MB，请先压缩后再上传。");
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const prepared = await prepareImage(file, { maxWidth: 512, maxHeight: 512, quality: 0.88, square: true });
      const result = await uploadImage(prepared.blob, "avatar", {
        token,
        onProgress: setUploadProgress,
      });
      setDraft((d) => ({ ...d, profile: { ...d.profile, avatar: result.url } }));
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : "头像上传失败，请稍后重试。");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const save = async () => {
    if (saving || uploading) return;
    if (!draft.profile.monogram.trim()) {
      setError("印章单字不能为空。");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(draft);
    } catch (err) {
      setSaving(false);
      setError(err instanceof Error && err.message ? err.message : "保存失败，请稍后重试。");
    }
  };

  const close = () => {
    if (!busyRef.current) onClose();
  };

  return (
    <div
      className={`editor-overlay${open ? " is-open" : ""}`}
      aria-hidden={!open}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <aside
        className="editor-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-editor-title"
        ref={panelRef}
        inert={!open}
      >
        <header className="editor-head">
          <div>
            <p className="composer-kicker">Edit · 编辑关于页</p>
            <h2 id="about-editor-title">编辑关于页</h2>
            <p className="editor-sub">
              保存后写入 GitHub 仓库的 <code>content/about.json</code>，页面立即更新。
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={close} aria-label="关闭编辑面板">
            <CloseIcon />
          </button>
        </header>

        <div className="editor-body">
          <section className="editor-group">
            <h3>基本介绍</h3>
            <div className="editor-avatar-row">
              <div className={`editor-avatar-preview${draft.profile.avatar ? " has-avatar" : ""}`}>
                {draft.profile.avatar ? (
                  <img src={draft.profile.avatar} alt="头像预览" decoding="async" />
                ) : (
                  <span aria-hidden="true">{draft.profile.monogram || "墨"}</span>
                )}
              </div>
              <div className="editor-avatar-actions">
                <p className="editor-avatar-title">本人头像</p>
                <p className="editor-avatar-hint">
                  上传前会自动居中裁成方形并压缩到 512px；不传则显示左侧印章字。
                </p>
                <div className="editor-avatar-buttons">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => avatarInputRef.current?.click()}
                    disabled={uploading || saving}
                  >
                    {uploading ? (
                      <>
                        <span className="ink-spinner is-dark" aria-hidden="true" />
                        <span>上传中 {uploadProgress}%</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon />
                        <span>{draft.profile.avatar ? "更换头像" : "上传头像"}</span>
                      </>
                    )}
                  </button>
                  {draft.profile.avatar ? (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setDraft((d) => ({ ...d, profile: { ...d.profile, avatar: "" } }))}
                      disabled={uploading || saving}
                    >
                      <TrashIcon />
                      <span>移除头像</span>
                    </button>
                  ) : null}
                  <input
                    ref={avatarInputRef}
                    className="file-input-hidden"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    onChange={handleAvatarFile}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                </div>
                {avatarError ? (
                  <p className="error" role="alert">
                    {avatarError}
                  </p>
                ) : null}
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="ab-monogram">印章单字</label>
                <input
                  id="ab-monogram"
                  value={draft.profile.monogram}
                  maxLength={2}
                  onChange={(e) => patchProfile({ monogram: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="ab-monogram-sub">印章小字</label>
                <input
                  id="ab-monogram-sub"
                  value={draft.profile.monogramSub}
                  maxLength={20}
                  onChange={(e) => patchProfile({ monogramSub: e.target.value })}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ab-greeting">问候语 / 标题</label>
              <input
                id="ab-greeting"
                value={draft.profile.greeting}
                maxLength={48}
                onChange={(e) => patchProfile({ greeting: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ab-role">身份标签</label>
              <input
                id="ab-role"
                value={draft.profile.role}
                maxLength={96}
                onChange={(e) => patchProfile({ role: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ab-tagline">
                侧栏标语<span className="opt">每行一句，最多 4 行；换不换行由你决定</span>
              </label>
              <textarea
                id="ab-tagline"
                name="tagline"
                rows={2}
                value={(draft.profile.tagline ?? []).join("\n")}
                onChange={(e) => patchProfile({ tagline: e.target.value.split("\n") })}
                placeholder={"重新发现\n文字之美"}
              />
            </div>
            <div className="field">
              <label htmlFor="ab-intro">
                介绍段落<span className="opt">每行一段</span>
              </label>
              <textarea
                id="ab-intro"
                rows={4}
                value={draft.profile.intro.join("\n")}
                onChange={(e) => patchProfile({ intro: e.target.value.split("\n") })}
              />
            </div>
          </section>

          <section className="editor-group">
            <div className="editor-group-head">
              <h3>正文小节</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={addSection}>
                <PlusIcon />
                <span>添加小节</span>
              </button>
            </div>
            {draft.sections.length === 0 ? <p className="editor-empty">还没有小节，点「添加小节」写一段吧。</p> : null}
            {draft.sections.map((section, index) => (
              <div className="editor-item" key={index}>
                <div className="editor-item-head">
                  <span className="editor-item-num">{String(index + 1).padStart(2, "0")}</span>
                  <button
                    type="button"
                    className="icon-btn icon-btn-sm"
                    onClick={() => removeSection(index)}
                    aria-label={`删除小节 ${index + 1}`}
                  >
                    <TrashIcon />
                  </button>
                </div>
                <div className="field">
                  <label htmlFor={`ab-sec-title-${index}`}>小节标题</label>
                  <input
                    id={`ab-sec-title-${index}`}
                    value={section.title}
                    maxLength={40}
                    placeholder="例如：关于本站"
                    onChange={(e) => updateSection(index, { title: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`ab-sec-para-${index}`}>
                    段落<span className="opt">每行一段</span>
                  </label>
                  <textarea
                    id={`ab-sec-para-${index}`}
                    rows={3}
                    value={section.paragraphs.join("\n")}
                    onChange={(e) => updateSection(index, { paragraphs: e.target.value.split("\n") })}
                  />
                </div>
                <div className="field">
                  <label htmlFor={`ab-sec-bullets-${index}`}>
                    要点列表<span className="opt">每行一条，可选；用「 —— 」分隔粗体小标题与说明</span>
                  </label>
                  <textarea
                    id={`ab-sec-bullets-${index}`}
                    rows={3}
                    value={section.bullets.join("\n")}
                    onChange={(e) => updateSection(index, { bullets: e.target.value.split("\n") })}
                  />
                </div>
              </div>
            ))}
          </section>

          <section className="editor-group">
            <div className="editor-group-head">
              <h3>一些事实</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setDraft((d) => ({ ...d, facts: [...d.facts, { label: "", value: "" }] }))}
              >
                <PlusIcon />
                <span>添加事实</span>
              </button>
            </div>
            {draft.facts.map((fact, index) => (
              <div className="editor-row" key={index}>
                <input
                  name={`fact-${index}-label`}
                  aria-label={`事实 ${index + 1} 标签`}
                  value={fact.label}
                  maxLength={24}
                  placeholder="标签，如：常驻"
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      facts: d.facts.map((f, i) => (i === index ? { ...f, label: e.target.value } : f)),
                    }))
                  }
                />
                <input
                  name={`fact-${index}-value`}
                  aria-label={`事实 ${index + 1} 内容`}
                  value={fact.value}
                  maxLength={80}
                  placeholder="内容，如：杭州 · 河坊街附近"
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      facts: d.facts.map((f, i) => (i === index ? { ...f, value: e.target.value } : f)),
                    }))
                  }
                />
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  aria-label={`删除事实 ${index + 1}`}
                  onClick={() => setDraft((d) => ({ ...d, facts: d.facts.filter((_, i) => i !== index) }))}
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </section>

          <section className="editor-group">
            <div className="editor-group-head">
              <h3>博客迁移记录</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    migration: { ...d.migration, records: [...d.migration.records, { year: "", text: "" }] },
                  }))
                }
              >
                <PlusIcon />
                <span>添加一条</span>
              </button>
            </div>
            <div className="field">
              <label htmlFor="ab-migration-start">
                计时器启动时间<span className="opt">用于首页关于页的「本站至今已运行」计时</span>
              </label>
              <input
                id="ab-migration-start"
                name="migration-start"
                type="date"
                value={draft.migration.startDate}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, migration: { ...d.migration, startDate: e.target.value } }))
                }
              />
            </div>
            {draft.migration.records.map((item, index) => (
              <div className="editor-row editor-row-year" key={index}>
                <input
                  name={`migration-${index}-year`}
                  aria-label={`迁移记录 ${index + 1} 年份`}
                  value={item.year}
                  maxLength={12}
                  placeholder="年份"
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      migration: {
                        ...d.migration,
                        records: d.migration.records.map((t, i) =>
                          i === index ? { ...t, year: e.target.value } : t,
                        ),
                      },
                    }))
                  }
                />
                <input
                  name={`migration-${index}-text`}
                  aria-label={`迁移记录 ${index + 1} 内容`}
                  value={item.text}
                  maxLength={300}
                  placeholder="这一年博客搬到了哪里"
                  onChange={(e) =>
                    setDraft((d) => ({
                      ...d,
                      migration: {
                        ...d.migration,
                        records: d.migration.records.map((t, i) =>
                          i === index ? { ...t, text: e.target.value } : t,
                        ),
                      },
                    }))
                  }
                />
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  aria-label={`删除迁移记录 ${index + 1}`}
                  onClick={() =>
                    setDraft((d) => ({
                      ...d,
                      migration: { ...d.migration, records: d.migration.records.filter((_, i) => i !== index) },
                    }))
                  }
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </section>

          <section className="editor-group">
            <h3>联系方式</h3>
            <div className="field">
              <label htmlFor="ab-contact-title">分区标题</label>
              <input
                id="ab-contact-title"
                value={draft.contact.title}
                maxLength={32}
                onChange={(e) => patchContact({ title: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="ab-contact-intro">引导语</label>
              <textarea
                id="ab-contact-intro"
                rows={3}
                value={draft.contact.intro}
                maxLength={600}
                onChange={(e) => patchContact({ intro: e.target.value })}
              />
            </div>
            <div className="editor-group-head editor-group-head-sub">
              <h4>链接</h4>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() =>
                  patchContact({ links: [...draft.contact.links, { label: "", href: "", icon: "link" }] })
                }
              >
                <PlusIcon />
                <span>添加链接</span>
              </button>
            </div>
            {draft.contact.links.map((link, index) => (
              <div className="editor-row editor-row-link" key={index}>
                <input
                  name={`link-${index}-label`}
                  aria-label={`链接 ${index + 1} 名称`}
                  value={link.label}
                  maxLength={60}
                  placeholder="显示文字，如：GitHub"
                  onChange={(e) =>
                    patchContact({
                      links: draft.contact.links.map((l, i) => (i === index ? { ...l, label: e.target.value } : l)),
                    })
                  }
                />
                <input
                  name={`link-${index}-href`}
                  aria-label={`链接 ${index + 1} 地址`}
                  value={link.href}
                  maxLength={400}
                  placeholder="https://… 或 mailto:…"
                  onChange={(e) =>
                    patchContact({
                      links: draft.contact.links.map((l, i) => (i === index ? { ...l, href: e.target.value } : l)),
                    })
                  }
                />
                <select
                  name={`link-${index}-icon`}
                  aria-label={`链接 ${index + 1} 图标`}
                  value={link.icon}
                  onChange={(e) =>
                    patchContact({
                      links: draft.contact.links.map((l, i) =>
                        i === index ? { ...l, icon: e.target.value as ContactIcon } : l,
                      ),
                    })
                  }
                >
                  {ICON_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="icon-btn icon-btn-sm"
                  aria-label={`删除链接 ${index + 1}`}
                  onClick={() => patchContact({ links: draft.contact.links.filter((_, i) => i !== index) })}
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </section>

          {error ? (
            <div className="form-status is-err" role="alert">
              {error}
            </div>
          ) : null}
        </div>

        <footer className="editor-foot">
          <p className="editor-foot-note">保存后写入 GitHub 仓库的 content/about.json，页面立即更新。</p>
          <div className="editor-foot-actions">
            <button type="button" className="btn btn-ghost" onClick={close} disabled={saving || uploading}>
              取消
            </button>
            <button type="button" className="btn btn-publish" onClick={save} disabled={saving || uploading}>
              {saving ? "保存中…" : uploading ? "头像上传中…" : "保存修改"}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  );
}
