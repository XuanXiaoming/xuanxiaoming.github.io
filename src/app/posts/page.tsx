import type { Metadata } from "next";
import { Suspense } from "react";
import PostView from "@/components/PostView";

export const metadata: Metadata = {
  title: "文章",
  description: "阅读活版印字的文章并参与评论。",
};

export default function PostsPage() {
  return (
    <Suspense fallback={null}>
      <PostView />
    </Suspense>
  );
}
