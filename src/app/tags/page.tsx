import type { Metadata } from "next";
import { Suspense } from "react";
import TagExplorer from "@/components/TagExplorer";

export const metadata: Metadata = {
  title: "标签",
  description: "按标签浏览活版印字的全部文章。",
};

export default function TagsPage() {
  return (
    <Suspense fallback={null}>
      <TagExplorer />
    </Suspense>
  );
}
