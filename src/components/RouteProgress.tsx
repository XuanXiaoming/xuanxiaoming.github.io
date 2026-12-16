"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Hairline ink progress bar for client-side navigations.
 * Driven by CSS transform/opacity only so it stays compositor-friendly.
 */
export default function RouteProgress() {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement>(null);
  const state = useRef({ loading: false, timer: 0, first: true });

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const s = state.current;

    const start = () => {
      if (s.loading) return;
      s.loading = true;
      window.clearTimeout(s.timer);
      bar.dataset.phase = "idle";
      // Force style flush so the reset is applied before the loading transition.
      void bar.offsetWidth;
      bar.dataset.phase = "loading";
      // Same-pathname navigations (e.g. /?compose=1) never change pathname.
      s.timer = window.setTimeout(finish, 1400);
    };

    const finish = () => {
      if (!s.loading) return;
      s.loading = false;
      window.clearTimeout(s.timer);
      bar.dataset.phase = "done";
      s.timer = window.setTimeout(() => {
        bar.dataset.phase = "idle";
      }, 420);
    };

    (window as unknown as { __lpRouteFinish?: () => void }).__lpRouteFinish = finish;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(s.timer);
      const w = window as unknown as { __lpRouteFinish?: () => void };
      if (w.__lpRouteFinish === finish) delete w.__lpRouteFinish;
    };
  }, []);

  useEffect(() => {
    const s = state.current;
    if (s.first) {
      s.first = false;
      return;
    }
    const finish = (window as unknown as { __lpRouteFinish?: () => void }).__lpRouteFinish;
    finish?.();
  }, [pathname]);

  return <div className="route-progress" ref={barRef} data-phase="idle" aria-hidden="true" />;
}
