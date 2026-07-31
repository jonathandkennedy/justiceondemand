#!/usr/bin/env node
/** Zero-dependency static server for dist/.
 *
 *   node tools/serve.mjs [port]      (default 8080)
 *
 * Resolves pretty URLs the way a real host does: /foo/ -> dist/foo/index.html,
 * and serves dist/404.html with a 404 status for anything missing. */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
const PORT = Number(process.argv[2] || process.env.PORT || 8080);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".mp4": "video/mp4",
};

if (!fs.existsSync(ROOT)) {
  console.error("dist/ not found — run `npm run build` first.");
  process.exit(1);
}

function resolve(urlPath) {
  const clean = decodeURIComponent(urlPath.split("?")[0].split("#")[0]);
  // Refuse to escape dist/
  const target = path.normalize(path.join(ROOT, clean));
  if (!target.startsWith(ROOT)) return null;
  const candidates = clean.endsWith("/")
    ? [path.join(target, "index.html")]
    : [target, path.join(target, "index.html"), target + ".html"];
  return candidates.find((c) => fs.existsSync(c) && fs.statSync(c).isFile()) || null;
}

http
  .createServer((req, res) => {
    const file = resolve(req.url);
    if (!file) {
      const notFound = path.join(ROOT, "404.html");
      const body = fs.existsSync(notFound) ? fs.readFileSync(notFound) : "Not found";
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      return res.end(body);
    }
    res.writeHead(200, {
      "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-cache",
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(PORT, () => {
    console.log(`\n  Justice On Demand — local preview`);
    console.log(`  http://localhost:${PORT}\n`);
    console.log(`  ${fs.readdirSync(ROOT).length} entries served from dist/`);
    console.log(`  Ctrl+C to stop\n`);
  });
