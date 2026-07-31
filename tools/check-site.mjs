#!/usr/bin/env node
/** QA: verify every internal link/asset in dist/ resolves, and every
 *  content-manifest URL got built. Exits non-zero on failures. */
import fs from "node:fs";
import path from "node:path";

const DIST = "dist";
const pages = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".html")) pages.push(p);
  }
})(DIST);

const manifest = JSON.parse(fs.readFileSync("content/pages.json", "utf8"));
let failures = 0;

// 1. URL parity: every manifest path must exist as a file
for (const m of manifest) {
  const f = path.join(DIST, m.path === "/" ? "index.html" : m.path.slice(1) + "index.html");
  if (!fs.existsSync(f)) {
    console.log(`MISSING PAGE: ${m.path}`);
    failures++;
  }
}

// 2. Every internal href/src must resolve to a file
const seen = new Set();
for (const file of pages) {
  const html = fs.readFileSync(file, "utf8");
  const refs = [...html.matchAll(/(?:href|src|poster)="(\/[^"]*)"/g)].map((m) => m[1]);
  for (let ref of refs) {
    ref = ref.split("#")[0].split("?")[0];
    if (!ref || ref === "/") continue;
    const key = ref;
    if (seen.has(key)) continue;
    seen.add(key);
    const candidates = ref.endsWith("/")
      ? [path.join(DIST, ref.slice(1), "index.html")]
      : [path.join(DIST, ref.slice(1)), path.join(DIST, ref.slice(1), "index.html")];
    if (!candidates.some((c) => fs.existsSync(c))) {
      console.log(`BROKEN REF: ${ref}   (first seen in ${file})`);
      failures++;
    }
  }
}

// 3. Required SEO bits per page
for (const file of pages) {
  const html = fs.readFileSync(file, "utf8");
  const rel = "/" + path.relative(DIST, file).replace(/index\.html$/, "");
  if (file.endsWith("404.html")) continue;
  if (html.includes('http-equiv="refresh"')) continue; // legacy-URL redirect stub
  if (!/<title>[^<]+<\/title>/.test(html)) { console.log(`NO TITLE: ${rel}`); failures++; }
  if (!/name="description" content="[^"]+"/.test(html)) { console.log(`NO DESC: ${rel}`); failures++; }
  if (!/rel="canonical"/.test(html)) { console.log(`NO CANONICAL: ${rel}`); failures++; }
  const h1s = html.match(/<h1[\s>]/g) || [];
  if (h1s.length !== 1) { console.log(`H1 COUNT ${h1s.length}: ${rel}`); failures++; }
}

console.log(`\nChecked ${pages.length} pages, ${seen.size} unique refs — ${failures} failure(s)`);
process.exit(failures ? 1 : 0);
