// Zero-dependency static preview server for the exported `out/` directory.
// Usage: node scripts/serve-out.mjs [port] [basePath]
// Example (project pages): node scripts/serve-out.mjs 3000 /almost.github.io
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve(process.cwd(), "out");
const port = Number(process.argv[2] || process.env.PORT || 3000);
const basePath = (process.argv[3] || process.env.PREVIEW_BASE_PATH || "").replace(/\/+$/, "");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

function resolveFile(urlPath) {
  let pathname;
  try {
    pathname = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  if (basePath) {
    if (pathname === basePath) pathname = "/";
    else if (pathname.startsWith(`${basePath}/`)) pathname = pathname.slice(basePath.length);
    else return null;
  }
  const target = path.resolve(root, `.${pathname}`);
  if (!target.startsWith(root)) return null;
  if (existsSync(target) && statSync(target).isDirectory()) {
    const index = path.join(target, "index.html");
    return existsSync(index) ? index : null;
  }
  if (existsSync(target) && statSync(target).isFile()) return target;
  if (!path.extname(target) && existsSync(`${target}.html`)) return `${target}.html`;
  const index = path.join(target, "index.html");
  return existsSync(index) ? index : null;
}

createServer((req, res) => {
  const file = resolveFile(req.url || "/");
  const notFound = path.join(root, "404.html");
  if (!file) {
    if (existsSync(notFound)) {
      res.writeHead(404, { "Content-Type": MIME[".html"] });
      createReadStream(notFound).pipe(res);
    } else {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    }
    return;
  }
  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const immutable =
    file.includes(`${path.sep}_next${path.sep}static${path.sep}`) || file.includes(`${path.sep}fonts${path.sep}`);
  res.writeHead(200, {
    "Content-Type": type,
    "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
  });
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log(`[preview] serving ./out at http://localhost:${port}${basePath || ""}/`);
});
