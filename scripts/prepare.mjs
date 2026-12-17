// Pre-build step for the static (GitHub Pages) export.
// Rewrites the generated font stylesheet so @font-face URLs include basePath.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

const src = path.join(root, "src", "app", "fonts.css");
const out = path.join(root, "src", "app", "fonts.generated.css");
const css = readFileSync(src, "utf8");
const rewritten = css.replace(/url\("\/fonts\/neoxihei-code\//g, `url("${basePath}/fonts/neoxihei-code/`);
writeFileSync(out, rewritten, "utf8");

const publicDir = path.join(root, "public");
if (!existsSync(publicDir)) mkdirSync(publicDir, { recursive: true });
const nojekyll = path.join(publicDir, ".nojekyll");
if (!existsSync(nojekyll)) writeFileSync(nojekyll, "", "utf8");

console.log(`[prepare] fonts.generated.css written (basePath="${basePath}")`);
