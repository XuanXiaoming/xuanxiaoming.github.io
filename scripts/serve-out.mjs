// Zero-dependency static preview server for the exported `out/` directory.
// Supports on-the-fly Brotli/Gzip compression + HTTP caching so local preview
// transfer sizes and timings match a production static host (GitHub Pages).
// Usage: node scripts/serve-out.mjs [port] [basePath]
// Example (project pages): node scripts/serve-out.mjs 3000 /my-project
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { brotliCompressSync, gzipSync, constants as zlibConstants } from "node:zlib";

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
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const COMPRESSIBLE = new Set([".html", ".js", ".css", ".json", ".svg", ".txt", ".xml", ".webmanifest"]);
const compressedCache = new Map();

function getCompressed(file, ext) {
  const stat = statSync(file);
  const key = `${file}|${stat.mtimeMs}|${stat.size}`;
  const cached = compressedCache.get(key);
  if (cached) return cached;
  const raw = readFileSync(file);
  const br = brotliCompressSync(raw, {
    params: {
      [zlibConstants.BROTLI_PARAM_QUALITY]: 5,
      [zlibConstants.BROTLI_PARAM_SIZE_HINT]: raw.length,
    },
  });
  const gz = gzipSync(raw, { level: 7 });
  const entry = { raw, br, gz };
  compressedCache.set(key, entry);
  // Bound cache memory in long-running preview sessions.
  if (compressedCache.size > 400) {
    const firstKey = compressedCache.keys().next().value;
    compressedCache.delete(firstKey);
  }
  return entry;
}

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
  let target = path.resolve(root, `.${pathname}`);
  if (!target.startsWith(root)) return null;
  if (existsSync(target) && statSync(target).isDirectory()) {
    const index = path.join(target, "index.html");
    return existsSync(index) ? index : null;
  }
  if (existsSync(target) && statSync(target).isFile()) return target;
  if (!path.extname(target) && existsSync(`${target}.html`)) target = `${target}.html`;
  const index = path.join(target, "index.html");
  if (existsSync(index)) return index;
  return null;
}

function cacheControlFor(file) {
  if (file.includes(`${path.sep}_next${path.sep}static${path.sep}`)) return "public, max-age=31536000, immutable";
  if (file.includes(`${path.sep}fonts${path.sep}`) || file.includes(`${path.sep}uploads${path.sep}`)) {
    return "public, max-age=31536000, immutable";
  }
  if (file.includes(`${path.sep}pagefind${path.sep}`)) return "public, max-age=300";
  return "no-cache";
}

createServer((req, res) => {
  const file = resolveFile(req.url || "/");
  if (!file) {
    const notFound = path.join(root, "404.html");
    if (existsSync(notFound)) {
      const body = readFileSync(notFound);
      res.writeHead(404, { "Content-Type": MIME[".html"], "Content-Length": body.length });
      res.end(body);
    } else {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    }
    return;
  }

  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const headers = {
    "Content-Type": type,
    "Cache-Control": cacheControlFor(file),
    "X-Content-Type-Options": "nosniff",
  };

  if (COMPRESSIBLE.has(ext)) {
    const accept = String(req.headers["accept-encoding"] || "");
    const entry = getCompressed(file, ext);
    let body = entry.raw;
    if (/\bbr\b/.test(accept)) {
      body = entry.br;
      headers["Content-Encoding"] = "br";
    } else if (/\bgzip\b/.test(accept)) {
      body = entry.gz;
      headers["Content-Encoding"] = "gzip";
    }
    headers["Vary"] = "Accept-Encoding";
    headers["Content-Length"] = body.length;
    res.writeHead(200, headers);
    res.end(body);
    return;
  }

  headers["Content-Length"] = statSync(file).size;
  res.writeHead(200, headers);
  createReadStream(file).pipe(res);
}).listen(port, () => {
  console.log(`[preview] serving ./out at http://localhost:${port}${basePath || ""}/ (brotli/gzip enabled)`);
});
