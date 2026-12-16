import Link from "next/link";
import { GithubIcon, MailIcon, XIcon } from "./Icons";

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
        <div className="social" aria-label="社交链接">
          <Link href="/about/#contact" aria-label="联系作者" title="联系作者">
            <MailIcon />
          </Link>
          <a href="https://github.com" aria-label="GitHub" title="GitHub" rel="noopener noreferrer">
            <GithubIcon />
          </a>
          <a href="https://x.com" aria-label="X（推特）" title="X" rel="noopener noreferrer">
            <XIcon />
          </a>
        </div>
        <footer className="side-foot">
          <p>© 2026 活版印字</p>
        </footer>
      </div>
    </aside>
  );
}
