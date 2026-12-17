"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { fetchRemoteAbout, fetchRemotePosts } from "@/lib/github-client";
import { REPO_READY } from "@/lib/site";
import type { AboutData, Post } from "@/lib/types";
import { useAuth } from "./AuthProvider";

interface ContentContextValue {
  posts: Post[];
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
  const { token } = useAuth();
  const [posts, setPosts] = useState<Post[]>(initialPosts);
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
      if (postsResult.status === "fulfilled") setPosts(postsResult.value);
      if (aboutResult.status === "fulfilled") setAbout(aboutResult.value);
    } finally {
      setRemoteChecked(true);
      setSyncing(false);
    }
  }, [token]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({ posts, about, setPosts, setAbout, refresh, remoteChecked, syncing }),
    [posts, about, refresh, remoteChecked, syncing],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}
