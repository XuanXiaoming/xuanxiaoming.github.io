import type { Metadata } from "next";
import { Suspense } from "react";
import PostView from "@/components/PostView";

export const metadata: Metadata = {
  title: "文章",
  description: "阅读晓明的博客文章并参与评论。",
};

export default function PostsPage() {
  return (
    <Suspense
      fallback={
        <header className="page-head">
          <p className="page-kicker">Loading · 正在取稿</p>
          <h1 className="page-title">正在翻找这篇文稿</h1>
          <p className="page-lead">稍等片刻，正文马上排好。</p>
        </header>
      }
    >
      <PostView />
    </Suspense>
  );
}
