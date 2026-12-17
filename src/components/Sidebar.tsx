"use client";

import Link from "next/link";
import { useContent } from "./ContentProvider";
import { GithubIcon, MailIcon, SteamIcon } from "./Icons";
import SideTagline from "./SideTagline";

export default function Sidebar() {
  const { about } = useContent();
  const siteTitle = about.profile.siteTitle || "晓明的博客";
  const siteSubtitle = about.profile.siteSubtitle || "Ming's Blog";

  return (
    <aside className="sidebar" aria-label="站点侧栏">
      <Link className="seal" href="/" aria-label={`${siteTitle}，返回首页`}>
        <span className="seal-zh">{siteTitle}</span>
        <span className="seal-en" lang="en">
          {siteSubtitle}
        </span>
      </Link>
      <div className="side-info">
        <SideTagline />
        <div className="social" aria-label="联系与社交链接">
          <a href="mailto:825485548@qq.com" aria-label="邮箱：825485548@qq.com" title="邮箱：825485548@qq.com">
            <MailIcon />
          </a>
          <a
            href="https://github.com/XuanXiaoming"
            aria-label="GitHub"
            title="GitHub"
            target="_blank"
            rel="noopener noreferrer"
          >
            <GithubIcon />
          </a>
          <a
            href="https://steamcommunity.com/id/Almost_2333/"
            aria-label="Steam"
            title="Steam"
            target="_blank"
            rel="noopener noreferrer"
          >
            <SteamIcon />
          </a>
        </div>
        <footer className="side-foot">
          <p>© 2026 {siteTitle}</p>
        </footer>
      </div>
    </aside>
  );
}
