import type { Metadata } from "next";
import HomeFeed from "@/components/HomeFeed";

export const metadata: Metadata = {
  title: { absolute: "晓明的博客 — 技术笔记与生活记录" },
  description: "晓明的博客：平时做运维开发，顺手记点技术笔记和生活里的小事。",
};

export default function HomePage() {
  return <HomeFeed />;
}
