import Link from "next/link";
import { GithubIcon, MailIcon, SteamIcon } from "./Icons";
import SideTagline from "./SideTagline";
import ThemeToggle from "./ThemeToggle";

export default function Sidebar() {
  return (
    <aside className="sidebar" aria-label="站点侧栏">
      <Link className="seal" href="/" aria-label="晓明的博客，返回首页">
        <span className="seal-zh">晓明的博客</span>
        <span className="seal-en" lang="en">
          Ming&apos;s Blog
        </span>
      </Link>
      <div className="side-info">
        <SideTagline />
        <ThemeToggle />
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
          <p>© 2026 晓明的博客</p>
        </footer>
      </div>
    </aside>
  );
}
