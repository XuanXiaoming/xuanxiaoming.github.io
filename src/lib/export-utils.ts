"use client";

import type { AboutData, Post } from "./types";

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function safeFileName(name: string): string {
  return (
    name
      .replace(/[\\/:*?"<>|\s]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "post"
  );
}

/** Serialise a post back to Markdown with YAML front matter. */
export function postToMarkdown(post: Post): string {
  const lines = [
    "---",
    `title: ${yamlString(post.title)}`,
    `date: ${post.date}`,
    `author: ${yamlString(post.author)}`,
    `tags: [${post.tags.map(yamlString).join(", ")}]`,
    `excerpt: ${yamlString(post.excerpt)}`,
    "---",
    "",
    post.body.trim(),
    "",
  ];
  return lines.join("\n");
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadPostMarkdown(post: Post) {
  const markdown = postToMarkdown(post);
  triggerDownload(
    new Blob([markdown], { type: "text/markdown;charset=utf-8" }),
    `${post.date}-${safeFileName(post.title)}.md`,
  );
}

export async function downloadAllPostsZip(posts: Post[], about: AboutData) {
  // JSZip is only downloaded when the owner actually clicks export.
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  const folder = zip.folder("posts");
  if (!folder) throw new Error("zip_init_failed");
  posts.forEach((post, index) => {
    folder.file(
      `${String(index + 1).padStart(2, "0")}-${post.date}-${safeFileName(post.title)}.md`,
      postToMarkdown(post),
    );
  });
  zip.file("about.json", JSON.stringify(about, null, 2) + "\n");
  zip.file(
    "README.txt",
    [
      "晓明的博客 · Markdown 导出",
      `导出时间：${new Date().toLocaleString("zh-CN")}`,
      `文章数量：${posts.length}`,
      "",
      "posts/ 目录下为每篇文章的 Markdown 文件（含 front matter）；about.json 为关于页与站点设置。",
      "",
    ].join("\n"),
  );
  const blob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  triggerDownload(blob, `blog-markdown-${stamp}.zip`);
}
