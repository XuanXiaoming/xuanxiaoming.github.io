export interface Post {
  slug: string;
  title: string;
  author: string;
  date: string; // YYYY-MM-DD
  tags: string[];
  excerpt: string;
  body: string; // Markdown-ish source
  createdAt: string; // ISO
  updatedAt: string; // ISO
  /** True for unpublished drafts: hidden from visitors, search and static snapshots. */
  draft?: boolean;
}

export interface PostInput {
  title: string;
  author: string;
  tags: string[];
  body: string;
  excerpt?: string;
  date?: string;
  draft?: boolean;
}

export type ContactIcon = "mail" | "github" | "steam" | "x" | "link";

export interface AboutSection {
  title: string;
  paragraphs: string[];
  bullets: string[];
}

export interface SessionInfo {
  canEdit: boolean;
  login: string | null;
  avatarUrl: string | null;
  authConfigured: boolean;
}

export interface GitalkRuntimeConfig {
  owner: string;
  repo: string;
  clientID: string;
  clientSecret: string;
  admin: string[];
  proxy: string;
}

export interface AboutData {
  profile: {
    monogram: string;
    monogramSub: string;
    /** Pen name shown as the author of every post (edited from settings). */
    penName: string;
    /** Site brand name shown in the navbar and sidebar seal. */
    siteTitle: string;
    /** Small English line next to the seal. */
    siteSubtitle: string;
    greeting: string;
    role: string;
    /** Sidebar slogan lines (each entry renders on its own line). */
    tagline: string[];
    intro: string[];
    avatar: string;
  };
  sections: AboutSection[];
  facts: { label: string; value: string }[];
  migration: {
    /** Date the running-time counter counts from (YYYY-MM-DD). */
    startDate: string;
    records: { year: string; text: string }[];
  };
  contact: {
    title: string;
    intro: string;
    links: { label: string; href: string; icon: ContactIcon }[];
  };
}
