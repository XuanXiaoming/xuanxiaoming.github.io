import type { Metadata } from "next";
import AboutView from "@/components/AboutView";

export const metadata: Metadata = {
  title: "关于",
  description: "关于活版印字与作者：一个文字工作者的自述。",
};

export default function AboutPage() {
  return <AboutView />;
}
