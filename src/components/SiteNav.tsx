"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import { GithubIcon, PenIcon } from "./Icons";

const LINKS = [
  { href: "/", label: "首页" },
  { href: "/tags/", label: "标签" },
  { href: "/about/", label: "关于" },
];

export default function SiteNav() {
  const pathname = usePathname();
  const { session, login, logout } = useAuth();

  const isUnder = (href: string) => pathname === href || pathname.startsWith(href);
  const isActive = (href: string) =>
    href === "/" || href === "/?" ? pathname === "/" || pathname.startsWith("/posts") : isUnder(href);

  return (
    <nav className="site-nav" aria-label="主导航">
      <Link className="brand" href="/">
        活版印字
      </Link>
      <div className="nav-links">
        {LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? "page" : undefined}
            className={isActive(link.href) ? "is-section" : undefined}
          >
            {link.label}
          </Link>
        ))}
        {session.canEdit ? (
          <>
            <Link className="nav-write" href="/?compose=1">
              <PenIcon />
              <span>写文章</span>
            </Link>
            <button
              type="button"
              className="nav-account"
              onClick={logout}
              title={`已以 ${session.login} 身份登录，点击退出`}
            >
              <span className="nav-account-dot" aria-hidden="true" />
              <span className="nav-account-name">{session.login}</span>
              <span className="nav-account-exit">退出</span>
            </button>
          </>
        ) : (
          <button type="button" className="nav-login" onClick={login}>
            <GithubIcon />
            <span>作者登录</span>
          </button>
        )}
      </div>
    </nav>
  );
}
