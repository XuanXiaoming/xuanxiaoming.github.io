"use client";

import Link from "next/link";
import { downloadPostMarkdown } from "@/lib/export-utils";
import type { Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";
import { DownloadIcon, PenIcon } from "./Icons";
import PostDeleteButton from "./PostDeleteButton";
import { showToast } from "./ToastHost";

/** Owner-only edit / export / delete controls; visitors never receive these in their UI. */
export default function PostOwnerActions({ post }: { post: Post }) {
  const { session } = useAuth();
  if (!session.canEdit) return null;

  const handleExport = () => {
    try {
      downloadPostMarkdown(post);
      showToast({ message: `《${post.title}》已导出为 Markdown。`, tone: "ok" });
    } catch {
      showToast({ message: "导出失败，请稍后重试。", tone: "err" });
    }
  };

  return (
    <div className="article-actions">
      <Link className="text-action" href={`/?edit=${encodeURIComponent(post.slug)}`}>
        <PenIcon />
        <span>编校</span>
      </Link>
      <button type="button" className="text-action" onClick={handleExport}>
        <DownloadIcon />
        <span>导出</span>
      </button>
      <PostDeleteButton slug={post.slug} title={post.title} />
    </div>
  );
}
