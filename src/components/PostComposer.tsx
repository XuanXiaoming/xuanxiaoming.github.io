"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import type { ValidPostInput } from "@/lib/content-utils";
import { uploadResponsivePostImage } from "@/lib/image-client";
import { handleCodeCopyClick } from "@/lib/code-copy";
import { renderMarkdown } from "@/lib/markdown";
import type { Highlighter } from "@/lib/markdown";
import { countChars, readingMinutes } from "@/lib/text-utils";
import type { Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { useContent } from "./ContentProvider";
import { CloseIcon, ImageIcon, StampIcon } from "./Icons";

const MAX_TAGS = 6;

export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of input.split(/[,，、;；]+/)) {
    const tag = part.replace(/\s+/g, " ").trim().replace(/^#+/, "");
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
  }
  return tags;
}

interface PostComposerProps {
  open: boolean;
  editing: Post | null;
  onCancel: () => void;
  onSave: (input: ValidPostInput, editingPost: Post | null) => Promise<Post>;
}

const BODY_PLACEHOLDER = `在这里开始写……

空一行分段；### 开头是小标题；> 开头是引用；- 开头是列表；**加粗**、*斜体*、\`行内代码\`；三个反引号包住代码块。`;

export default function PostComposer({ open, editing, onCancel, onSave }: PostComposerProps) {
  const { token } = useAuth();
  const { about } = useContent();
  const penName = about.profile.penName || "晓明";
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("晓明");
  const [tagsInput, setTagsInput] = useState("");
  const [body, setBody] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [date, setDate] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [pendingMode, setPendingMode] = useState<"publish" | "draft" | null>(null);
  const submitting = pendingMode !== null;
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const authorRef = useRef<HTMLInputElement>(null);
  const tagsRef = useRef<HTMLInputElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const excerptRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Load the draft whenever the composer opens or switches between posts.
  useEffect(() => {
    if (!open) return;
    setTitle(editing?.title ?? "");
    setAuthor(editing?.author ?? penName);
    setTagsInput(editing?.tags?.join("，") ?? "");
    setBody(editing?.body ?? "");
    setExcerpt(editing?.excerpt ?? "");
    setDate(editing?.date ?? "");
    setTab("write");
    setErrors({});
    setFormError("");
    setPendingMode(null);
    setUploading(false);
    setUploadProgress(0);
    setUploadError("");
    const timer = window.setTimeout(() => {
      titleRef.current?.focus({ preventScroll: true });
    }, 340);
    return () => window.clearTimeout(timer);
  }, [open, editing, penName]);

  const tags = useMemo(() => parseTags(tagsInput), [tagsInput]);
  const stats = useMemo(() => {
    const chars = countChars(body);
    return { chars, minutes: readingMinutes(body) };
  }, [body]);
  const [highlighter, setHighlighter] = useState<Highlighter | null>(null);
  useEffect(() => {
    if (tab !== "preview" || highlighter) return;
    let alive = true;
    import("@/lib/highlight")
      .then((mod) => {
        if (alive) setHighlighter(() => mod.highlightCodeToHtml);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [tab, highlighter]);
  const previewHtml = useMemo(
    () => (tab === "preview" ? renderMarkdown(body, highlighter ?? undefined) : ""),
    [tab, body, highlighter],
  );

  const removeTag = useCallback(
    (index: number) => {
      setTagsInput(tags.filter((_, i) => i !== index).join("，"));
      tagsRef.current?.focus();
    },
    [tags],
  );

  const validate = (asDraft: boolean) => {
    const next: Record<string, string> = {};
    const titleLen = Array.from(title.trim()).length;
    if (!title.trim()) next.title = "请填写文章标题。";
    else if (titleLen > 80) next.title = "标题请控制在 80 字以内。";
    if (Array.from(author.trim()).length > 24) next.author = "作者名请控制在 24 字以内。";
    if (tags.length > MAX_TAGS) next.tags = `标签最多 ${MAX_TAGS} 个，当前 ${tags.length} 个。`;
    else if (tags.some((t) => Array.from(t).length > 16)) next.tags = "单个标签请控制在 16 字以内。";
    if (!body.trim() && !asDraft) next.body = "正文不能为空，写点什么吧。";
    else if (body.length > 60000) next.body = "正文过长，请控制在 60000 个字符以内。";
    if (Array.from(excerpt.trim()).length > 150) next.excerpt = "摘要请控制在 150 字以内。";
    setErrors(next);
    return next;
  };

  const focusFirstError = (next: Record<string, string>) => {
    const order: [string, React.RefObject<HTMLElement | null>][] = [
      ["title", titleRef],
      ["author", authorRef],
      ["tags", tagsRef],
      ["body", bodyRef],
      ["excerpt", excerptRef],
    ];
    const first = order.find(([key]) => next[key]);
    if (first) {
      if (first[0] === "body" && tab !== "write") setTab("write");
      window.setTimeout(() => first[1].current?.focus({ preventScroll: false }), 0);
    }
  };

  const handleSave = async (asDraft: boolean, event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (submitting || uploading) return;
    setFormError("");
    const next = validate(asDraft);
    if (Object.keys(next).length) {
      focusFirstError(next);
      return;
    }

    setPendingMode(asDraft ? "draft" : "publish");
    try {
      const input: ValidPostInput = {
        title: title.trim(),
        author: author.trim() || penName,
        tags,
        body: body.trim(),
        excerpt: excerpt.trim() || undefined,
        date: date || undefined,
        draft: asDraft || undefined,
      };
      await onSave(input, editing);
    } catch (error) {
      setFormError(
        error instanceof Error && error.message
          ? error.message
          : asDraft
            ? "草稿未能保存到 GitHub，请稍后重试。"
            : "刊印未完成，内容未能提交到 GitHub，请稍后重试。",
      );
      setPendingMode(null);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSave(false, event);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      if (!uploading) void handleSave(false);
      return;
    }
    if (event.key === "Escape" && !submitting && !uploading) {
      event.stopPropagation();
      onCancel();
    }
  };

  const insertAtCursor = useCallback(
    (snippet: string) => {
      const textarea = bodyRef.current;
      if (tab === "preview" || !textarea) {
        setBody((prev) => `${prev.trimEnd()}${prev.trim() ? "\n\n" : ""}${snippet}\n\n`);
        setTab("write");
        return;
      }
      const start = textarea.selectionStart ?? body.length;
      const end = textarea.selectionEnd ?? start;
      const before = body.slice(0, start);
      const after = body.slice(end);
      const prefix = before.length === 0 ? "" : before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
      const suffix = after.length === 0 ? "\n" : after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
      const insertion = `${prefix}${snippet}${suffix}`;
      const next = before + insertion + after;
      const caret = before.length + insertion.length - suffix.length;
      setBody(next);
      setTab("write");
      window.requestAnimationFrame(() => {
        const el = bodyRef.current;
        if (!el) return;
        el.focus({ preventScroll: true });
        el.setSelectionRange(caret, caret);
      });
    },
    [body, tab],
  );

  const handlePickImage = () => {
    if (uploading || submitting) return;
    fileInputRef.current?.click();
  };

  const handleImageFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (uploading) return;
    setUploadError("");
    if (!token) {
      setUploadError("登录状态已失效，请重新登录作者账号后再上传图片。");
      return;
    }
    if (!/^image\/(jpeg|png|webp|gif|avif)$/i.test(file.type)) {
      setUploadError("仅支持 JPG、PNG、WebP、GIF、AVIF 图片。");
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setUploadError("原图超过 25MB，请先压缩后再上传。");
      return;
    }
    const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[[\]\n\r]/g, "").trim().slice(0, 40) || "插图";
    setUploading(true);
    setUploadProgress(0);
    try {
      // Compress/resize in the browser first and upload WebP variants for srcset.
      const result = await uploadResponsivePostImage(file, token, setUploadProgress);
      const url = result.width >= 16 && result.height >= 16
        ? `${result.url}#w=${result.width}&h=${result.height}${result.responsive ? "&v=1" : ""}`
        : result.url;
      insertAtCursor(`![${baseName}](${url})`);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "图片上传失败，请稍后重试。");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  return (
    <div className={`composer-shell${open ? " is-open" : ""}`} id="compose-panel">
      <div className="composer-clip">
        <section className="composer-card" inert={!open} aria-label={editing ? "编校文章" : "新排一篇文章"}>
          <header className="composer-head">
            <div>
              <p className="composer-kicker">{editing ? "Proof · 编校" : "Compose · 排字台"}</p>
              <h2 className="composer-heading">{editing ? "编校旧稿" : "新排一篇"}</h2>
            </div>
            <button className="icon-btn" type="button" onClick={onCancel} aria-label="收起排字台">
              <CloseIcon />
            </button>
          </header>

          <form ref={formRef} className="composer-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown} noValidate>
            <div className="field composer-title-field">
              <label htmlFor="composer-title">
                标题<span className="req" aria-hidden="true">*</span>
              </label>
              <input
                ref={titleRef}
                id="composer-title"
                className="composer-title-input"
                name="title"
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errors.title) setErrors((prev) => ({ ...prev, title: "" }));
                }}
                placeholder="给文章起个名字"
                maxLength={80}
                autoComplete="off"
                aria-invalid={errors.title ? "true" : undefined}
                aria-describedby={errors.title ? "err-composer-title" : undefined}
              />
              {errors.title ? (
                <p className="error" id="err-composer-title">
                  {errors.title}
                </p>
              ) : null}
            </div>

            <div className="form-grid composer-meta-grid">
              <div className="field">
                <label htmlFor="composer-author">作者</label>
                <input
                  ref={authorRef}
                  id="composer-author"
                  name="author"
                  type="text"
                  value={author}
                  onChange={(e) => {
                    setAuthor(e.target.value);
                    if (errors.author) setErrors((prev) => ({ ...prev, author: "" }));
                  }}
                  placeholder={penName}
                  maxLength={24}
                  autoComplete="off"
                  aria-invalid={errors.author ? "true" : undefined}
                />
                {errors.author ? <p className="error">{errors.author}</p> : null}
              </div>
              <div className="field">
                <label htmlFor="composer-tags">
                  标签<span className="opt">用逗号分隔，最多 {MAX_TAGS} 个</span>
                </label>
                <input
                  ref={tagsRef}
                  id="composer-tags"
                  name="tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => {
                    setTagsInput(e.target.value);
                    if (errors.tags) setErrors((prev) => ({ ...prev, tags: "" }));
                  }}
                  placeholder="散文，读书笔记，排版"
                  autoComplete="off"
                  aria-invalid={errors.tags ? "true" : undefined}
                />
                {errors.tags ? <p className="error">{errors.tags}</p> : null}
                {tags.length > 0 ? (
                  <div className="composer-chip-row" aria-label="已添加的标签">
                    {tags.map((tag, index) => (
                      <button
                        key={tag}
                        type="button"
                        className="tag composer-chip"
                        onClick={() => removeTag(index)}
                        title={`移除标签「${tag}」`}
                      >
                        {tag}
                        <span aria-hidden="true">×</span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="field composer-body-field">
              <div className="composer-body-bar">
                <label htmlFor="composer-body">
                  正文<span className="req" aria-hidden="true">*</span>
                </label>
                <div className="composer-body-tools">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm composer-upload-btn"
                    onClick={handlePickImage}
                    disabled={uploading || submitting}
                  >
                    {uploading ? (
                      <>
                        <span className="ink-spinner is-dark" aria-hidden="true" />
                        <span>上传中 {uploadProgress}%</span>
                      </>
                    ) : (
                      <>
                        <ImageIcon />
                        <span>插入图片</span>
                      </>
                    )}
                  </button>
                  <input
                    ref={fileInputRef}
                    className="file-input-hidden"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                    onChange={handleImageFile}
                    tabIndex={-1}
                    aria-hidden="true"
                  />
                  <div className="composer-tabs" role="tablist" aria-label="编辑或预览正文" data-active={tab}>
                    <span className="composer-tab-thumb" aria-hidden="true" />
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "write"}
                      tabIndex={tab === "write" ? 0 : -1}
                      onClick={() => setTab("write")}
                    >
                      撰写
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={tab === "preview"}
                      tabIndex={tab === "preview" ? 0 : -1}
                      onClick={() => setTab("preview")}
                    >
                      预览
                    </button>
                  </div>
                </div>
              </div>
              {uploadError ? (
                <p className="error" role="alert">
                  {uploadError}
                </p>
              ) : null}

              {tab === "write" ? (
                <textarea
                  ref={bodyRef}
                  id="composer-body"
                  className="composer-body-input"
                  name="body"
                  value={body}
                  onChange={(e) => {
                    setBody(e.target.value);
                    if (errors.body) setErrors((prev) => ({ ...prev, body: "" }));
                  }}
                  rows={10}
                  placeholder={BODY_PLACEHOLDER}
                  spellCheck={false}
                  aria-invalid={errors.body ? "true" : undefined}
                  aria-describedby={errors.body ? "err-composer-body" : undefined}
                />
              ) : (
                <div className="composer-preview-wrap" role="tabpanel" aria-label="正文预览">
                  {previewHtml ? (
                    <div
                      className="prose composer-preview"
                      onClick={(event) => void handleCodeCopyClick(event.target)}
                      dangerouslySetInnerHTML={{ __html: previewHtml }}
                    />
                  ) : (
                    <p className="composer-preview-empty">正文还是空白，切回「撰写」落笔吧。</p>
                  )}
                </div>
              )}
              {errors.body ? (
                <p className="error" id="err-composer-body">
                  {errors.body}
                </p>
              ) : null}
            </div>

            <div className="form-grid composer-extra-grid">
              <div className="field">
                <label htmlFor="composer-excerpt">
                  摘要<span className="opt">选填，留空自动截取开头</span>
                </label>
                <input
                  ref={excerptRef}
                  id="composer-excerpt"
                  name="excerpt"
                  type="text"
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    if (errors.excerpt) setErrors((prev) => ({ ...prev, excerpt: "" }));
                  }}
                  placeholder="一两句话向读者介绍这篇文章"
                  maxLength={150}
                  autoComplete="off"
                  aria-invalid={errors.excerpt ? "true" : undefined}
                />
                {errors.excerpt ? <p className="error">{errors.excerpt}</p> : null}
              </div>
              <div className="field">
                <label htmlFor="composer-date">
                  发布日期<span className="opt">选填，默认今天</span>
                </label>
                <input
                  id="composer-date"
                  name="date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    if (errors.date) setErrors((prev) => ({ ...prev, date: "" }));
                  }}
                />
                {errors.date ? <p className="error">{errors.date}</p> : null}
              </div>
            </div>

            {formError ? (
              <div className="form-status is-err" role="alert">
                {formError}
              </div>
            ) : null}

            <div className="composer-foot">
              <p className="composer-stats" aria-live="off">
                {stats.chars} 字 · 约 {stats.minutes} 分钟读完
              </p>
              <div className="composer-actions">
                <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting || uploading}>
                  取消
                </button>
                <button
                  type="button"
                  className="btn btn-ghost composer-draft-btn"
                  onClick={() => void handleSave(true)}
                  disabled={submitting || uploading}
                >
                  {pendingMode === "draft" ? (
                    <>
                      <span className="ink-spinner is-dark" aria-hidden="true" />
                      <span>保存草稿中…</span>
                    </>
                  ) : editing ? (
                    editing.draft ? "保存草稿" : "转为草稿"
                  ) : (
                    "存为草稿"
                  )}
                </button>
                <button type="submit" className="btn btn-publish" disabled={submitting || uploading}>
                  {pendingMode === "publish" ? (
                    <>
                      <span className="ink-spinner" aria-hidden="true" />
                      <span>排字刊印中…</span>
                    </>
                  ) : (
                    <>
                      <StampIcon />
                      <span>{editing && !editing.draft ? "重新刊印" : "刊印发布"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <p className="composer-hint">
              提示：按 Ctrl / ⌘ + Enter 可直接发布；「存为草稿」只保存不发表，访客看不到，草稿预览也不会创建评论区。「插入图片」会在浏览器压缩并生成多尺寸 WebP 后提交到 GitHub，插入位置跟随光标。给图片加图注可在 Markdown 里写成 <code>![说明](地址 "图注文字")</code>。文稿写入仓库的 <code>content/posts.json</code>（草稿带 <code>draft: true</code>）。
            </p>
          </form>
        </section>
      </div>
    </div>
  );
}
