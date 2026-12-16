import Link from "next/link";
import { GithubIcon, MailIcon, SteamIcon } from "./Icons";
import ThemeToggle from "./ThemeToggle";

export default function Sidebar() {
  return (
    <aside className="sidebar" aria-label="站点侧栏">
      <Link className="seal" href="/" aria-label="活版印字，返回首页">
        <span className="seal-zh">活版印字</span>
        <span className="seal-en" lang="en">
          Typography
        </span>
      </Link>
      <div className="side-info">
        <p className="side-tagline">
          <Link href="/">重新发现</Link>
          <Link href="/">文字之美</Link>
        </p>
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
          <p>© 2026 活版印字</p>
        </footer>
      </div>
    </aside>
  );
}
