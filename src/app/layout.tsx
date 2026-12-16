import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AuthProvider from "@/components/AuthProvider";
import ContentProvider from "@/components/ContentProvider";
import RouteProgress from "@/components/RouteProgress";
import Sidebar from "@/components/Sidebar";
import SiteNav from "@/components/SiteNav";
import ToastHost from "@/components/ToastHost";
import { getInitialAbout, getInitialPosts } from "@/lib/server-content";
import { withBase } from "@/lib/site";
import "./fonts.generated.css";
import "./globals.css";
import "./enhancements.css";

export const metadata: Metadata = {
  title: {
    default: "活版印字 · Typography",
    template: "%s · 活版印字",
  },
  description: "活版印字：一个以字为业的个人博客，收录现代文学与随笔的阅读笔记。",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f6f5f1",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const [initialPosts, initialAbout] = await Promise.all([getInitialPosts(), getInitialAbout()]);
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint to avoid a light/dark flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var m=localStorage.getItem('lp-theme')||'auto';var d=m==='dark'||(m==='auto'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();",
          }}
        />
        {/* Slice 000 = Latin & punctuation; slice 001 = characters used above the fold. */}
        <link rel="preload" href={withBase("/fonts/lxgw/lxgw-000.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={withBase("/fonts/lxgw/lxgw-001.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <AuthProvider>
          <ContentProvider initialPosts={initialPosts} initialAbout={initialAbout}>
            <a className="skip-link" href="#main">
              跳到正文
            </a>
            <RouteProgress />
            <div className="shell">
              <main className="main-col" id="main">
                <SiteNav />
                {children}
              </main>
              <Sidebar />
            </div>
            <ToastHost />
          </ContentProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
