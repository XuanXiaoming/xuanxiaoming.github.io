import type { Metadata } from "next";
import { Suspense } from "react";
import HomeFeed from "@/components/HomeFeed";

export const metadata: Metadata = {
  title: { absolute: "活版印字 · Typography — 重新发现文字之美" },
  description: "活版印字：一个以字为业的个人博客，收录现代文学与随笔的阅读笔记。",
};

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeFeed />
    </Suspense>
  );
}
