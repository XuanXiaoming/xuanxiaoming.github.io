import { promises as fs } from "node:fs";
import path from "node:path";
import { DEFAULT_ABOUT, normalizeAbout } from "./about-utils";
import { parsePosts } from "./content-utils";
import type { AboutData, Post } from "./types";

/**
 * Build-time snapshot readers. Used only by the root layout when statically
 * generating pages; the browser then refreshes from GitHub at runtime so
 * posts written on the deployed site appear without a rebuild.
 */
const CONTENT_DIR = path.join(process.cwd(), "content");

export async function getInitialPosts(): Promise<Post[]> {
  try {
    const raw = await fs.readFile(path.join(CONTENT_DIR, "posts.json"), "utf8");
    // Only list metadata is embedded in the static HTML. Bodies can be hundreds
    // of KB across all posts; they are fetched at runtime so the page payload
    // stays small and first paint / hydration stay fast.
    // Drafts never enter the static HTML snapshot — visitors cannot see them.
    return parsePosts(JSON.parse(raw))
      .filter((post) => !post.draft)
      .map((post) => ({ ...post, body: "" }));
  } catch (error) {
    console.warn("[content] failed to read content/posts.json:", (error as Error).message);
    return [];
  }
}

export async function getInitialAbout(): Promise<AboutData> {
  try {
    const raw = await fs.readFile(path.join(CONTENT_DIR, "about.json"), "utf8");
    return normalizeAbout(JSON.parse(raw));
  } catch (error) {
    console.warn("[content] failed to read content/about.json:", (error as Error).message);
    return DEFAULT_ABOUT;
  }
}
