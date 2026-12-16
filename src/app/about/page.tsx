import type { Metadata } from "next";
import AboutView from "@/components/AboutView";

export const metadata: Metadata = {
  title: "关于",
  description: "关于晓明：运维开发，写点技术，也记点生活。",
};

export default function AboutPage() {
  return <AboutView />;
}
