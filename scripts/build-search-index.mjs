// Build the Pagefind full-text index for all posts (run after `next build`).
// Usage: node scripts/build-search-index.mjs
import { createIndex, close } from "pagefind";
import { existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const outDir = path.join(root, "out");
if (!existsSync(outDir)) {
  console.error("[search] out/ not found — run `next build` first.");
  process.exit(1);
}

// Drafts are unpublished and must stay out of the public search index.
const posts = JSON.parse(readFileSync(path.join(root, "content", "posts.json"), "utf8")).filter(
  (post) => post && post.draft !== true,
);
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

function toPlainText(markdown) {
  return markdown
    .replace(/\r\n?/g, "\n")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, " $1 ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, " $1 ")
    .replace(/^\s{0,3}(#{1,4}|>)\s?/gm, "")
    .replace(/^\s*([-*+]|\d+[.)])\s+/gm, "")
    .replace(/[*_~`#>|]/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const { index, errors } = await createIndex({
  forceLanguage: "zh",
  verbose: false,
});
if (!index) {
  console.error("[search] failed to create index:", errors);
  process.exit(1);
}

for (const post of posts) {
  const content = [post.title, post.tags.join(" "), post.excerpt, toPlainText(post.body)].join("\n");
  await index.addCustomRecord({
    url: `${basePath}/posts/?slug=${encodeURIComponent(post.slug)}`,
    content,
    language: "zh",
    meta: {
      title: post.title,
      date: post.date,
      author: post.author,
      tags: post.tags.join(","),
      slug: post.slug,
      excerpt: post.excerpt,
    },
  });
}

const outputPath = path.join(outDir, "pagefind");
rmSync(outputPath, { recursive: true, force: true });
const result = await index.writeFiles({ outputPath });
if (result.errors?.length) {
  console.error("[search] write errors:", result.errors);
  process.exit(1);
}
await close();
console.log(`[search] indexed ${posts.length} posts → out/pagefind`);
