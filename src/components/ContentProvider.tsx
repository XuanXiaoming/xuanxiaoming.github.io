"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { fetchRemoteAbout, fetchRemotePosts } from "@/lib/github-client";
import { REPO_READY } from "@/lib/site";
import type { AboutData, Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";

interface ContentContextValue {
  /** Published posts only — safe to show to any visitor. */
  posts: Post[];
  /** Owner-only drafts (empty for visitors). */
  drafts: Post[];
  /** Raw list including drafts when the owner is signed in (for saving back to GitHub). */
  allPosts: Post[];
  about: AboutData;
  setPosts: (posts: Post[]) => void;
  setAbout: (about: AboutData) => void;
  /** Re-fetch the latest content from GitHub (falls back silently to the current state). */
  refresh: () => Promise<void>;
  /** True once the first remote check finished (or when no repo is configured). */
  remoteChecked: boolean;
  syncing: boolean;
}

const ContentContext = createContext<ContentContextValue>({
  posts: [],
  drafts: [],
  allPosts: [],
  about: {
    profile: { monogram: "明", monogramSub: "MING", penName: "晓明", siteTitle: "晓明的博客", siteSubtitle: "Ming's Blog", greeting: "", role: "", tagline: [], intro: [], avatar: "" },
    sections: [],
    facts: [],
    migration: { startDate: "2020-01-13", records: [] },
    contact: { title: "联系我", intro: "", links: [] },
  },
  setPosts: () => {},
  setAbout: () => {},
  refresh: async () => {},
  remoteChecked: true,
  syncing: false,
});

export function useContent() {
  return useContext(ContentContext);
}

/**
 * Holds posts + about data. Starts from the build-time snapshot (instant first
 * paint) and refreshes from the GitHub repo at runtime so content published on
 * the deployed static site appears without rebuilding.
 */
export default function ContentProvider({
  initialPosts,
  initialAbout,
  children,
}: {
  initialPosts: Post[];
  initialAbout: AboutData;
  children: ReactNode;
}) {
  const { token, session } = useAuth();
  const canEdit = session.canEdit;
  const pathname = usePathname();
  const isPostPage = Boolean(pathname && pathname.startsWith("/posts"));
  const [allPosts, setAllPosts] = useState<Post[]>(initialPosts);
  const [about, setAbout] = useState<AboutData>(initialAbout);
  const [remoteChecked, setRemoteChecked] = useState(!REPO_READY);
  const [syncing, setSyncing] = useState(false);

  const refresh = useCallback(async () => {
    if (!REPO_READY) {
      setRemoteChecked(true);
      return;
    }
    setSyncing(true);
    try {
      const [postsResult, aboutResult] = await Promise.allSettled([
        fetchRemotePosts(token),
        fetchRemoteAbout(token),
      ]);
      if (postsResult.status === "fulfilled") setAllPosts(postsResult.value);
      if (aboutResult.status === "fulfilled") setAbout(aboutResult.value);
    } finally {
      setRemoteChecked(true);
      setSyncing(false);
    }
  }, [token]);

  // Post pages need full bodies immediately; other pages refresh the latest
  // content from GitHub only once the browser is idle so it never competes
  // with first paint / hydration.
  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timer: number | undefined;
    const run = () => {
      if (!cancelled) void refresh();
    };
    if (isPostPage || token) {
      void refresh();
    } else if (typeof window !== "undefined") {
      const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
        .requestIdleCallback;
      const cic = (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;
      if (typeof ric === "function") {
        idleId = ric(run, { timeout: 1800 });
      } else {
        timer = window.setTimeout(run, 600);
      }
      return () => {
        cancelled = true;
        if (idleId !== undefined && typeof cic === "function") cic(idleId);
        if (timer) window.clearTimeout(timer);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [refresh, isPostPage, token]);

  // Visitors (and any non-owner token) only ever receive published posts;
  // drafts are exposed exclusively to the verified owner session.
  const posts = useMemo(() => allPosts.filter((post) => !post.draft), [allPosts]);
  const drafts = useMemo(
    () => (canEdit ? allPosts.filter((post) => post.draft === true) : []),
    [allPosts, canEdit],
  );
  const ownerPosts = useMemo(
    () => (canEdit ? allPosts : allPosts.filter((post) => !post.draft)),
    [allPosts, canEdit],
  );

  const value = useMemo(
    () => ({ posts, drafts, allPosts: ownerPosts, about, setPosts: setAllPosts, setAbout, refresh, remoteChecked, syncing }),
    [posts, drafts, ownerPosts, about, refresh, remoteChecked, syncing],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}
