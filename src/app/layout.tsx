import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import AuthProvider from "@/components/AuthProvider";
import BackToTop from "@/components/BackToTop";
import ContentProvider from "@/components/ContentProvider";
import RouteProgress from "@/components/RouteProgress";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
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
    default: "晓明的博客",
    template: "%s · 晓明的博客",
  },
  description: "晓明的博客：平时做运维开发，顺手记点技术笔记和生活里的小事。",
  manifest: withBase("/manifest.webmanifest"),
  applicationName: "晓明的博客",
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
        <link rel="preload" href={withBase("/fonts/neoxihei-code/code-000.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={withBase("/fonts/neoxihei-code/code-001.woff2")} as="font" type="font/woff2" crossOrigin="anonymous" />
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
            <BackToTop />
            <ServiceWorkerRegister />
          </ContentProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
