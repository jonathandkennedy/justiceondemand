#!/usr/bin/env node
/** Package dist/index.html as one self-contained preview file (all assets
 *  inlined as data URIs) for sharing outside the repo. */
import fs from "node:fs";
import path from "node:path";

const out = process.argv[2] || "preview.html";
const MIME = { ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

function dataURI(p) {
  const ext = path.extname(p).toLowerCase();
  const buf = fs.readFileSync(p);
  return `data:${MIME[ext] || "application/octet-stream"};base64,${buf.toString("base64")}`;
}

let html = fs.readFileSync("dist/index.html", "utf8");

// CSS: inline stylesheet with fonts as data URIs
let css = fs.readFileSync("dist/assets/css/main.css", "utf8");
css = css.replace(/url\("\.\.\/fonts\/([^"]+)"\)/g, (m, f) => `url("${dataURI("dist/assets/fonts/" + f)}")`);
html = html.replace(/<link rel="stylesheet" href="\/assets\/css\/main\.css">/, () => `<style>\n${css}\n</style>`);
html = html.replace(/\s*<link rel="preload"[^>]*>/g, "");

// Video hero -> poster image (keeps the file lean; the real build plays the loop)
html = html.replace(/<video class="hero-home__video"[\s\S]*?<\/video>/, `<img class="hero-home__image" src="/assets/img/hero-poster.webp" alt="" width="1600" height="900">`);

// Inline every referenced local asset
html = html.replace(/(src|href|poster)="(\/assets\/[^"]+\.(?:webp|png|jpg|jpeg|svg))"/g, (m, attr, p) => {
  const file = "dist" + p;
  return fs.existsSync(file) ? `${attr}="${dataURI(file)}"` : m;
});

// JS inline
const js = fs.readFileSync("dist/assets/js/main.js", "utf8");
html = html.replace(/<script src="\/assets\/js\/main\.js" defer><\/script>/, () => `<script>\n${js}\n</script>`);

// Preview affordance: internal links show a note instead of 404ing
html = html.replace("</body>", `
<div class="preview-ribbon" role="status">Homepage preview — the full 143-page build lives in PR #1. Interior links are disabled here.</div>
<style>
.preview-ribbon{position:fixed;left:12px;bottom:12px;z-index:3000;max-width:340px;padding:10px 14px;border-radius:10px;background:rgba(11,20,32,.94);color:#fff;font:600 12.5px/1.5 "Montserrat",sans-serif;letter-spacing:.02em;border:1px solid rgba(255,199,86,.4);box-shadow:0 8px 24px rgba(0,0,0,.35)}
@media (max-width:767px){.preview-ribbon{bottom:96px}}
</style>
<script>
document.addEventListener("click", function(e){
  var a = e.target.closest("a[href]");
  if(!a) return;
  var href = a.getAttribute("href");
  if(href.startsWith("/") || href.startsWith("index.html")){
    e.preventDefault();
    var r = document.querySelector(".preview-ribbon");
    r.style.background = "rgba(255,199,86,.97)"; r.style.color = "#10253a";
    setTimeout(function(){ r.style.background = "rgba(11,20,32,.94)"; r.style.color = "#fff"; }, 350);
  }
}, true);
</script>
</body>`);

// Artifact wrapper adds the document skeleton; strip ours
html = html.replace(/^<!DOCTYPE html>\s*<html[^>]*>\s*<head>/i, "").replace(/<\/head>\s*<body class="([^"]*)">/i, (m, cls) => `<script>document.body.className=${JSON.stringify(cls)};<\/script>`).replace(/<\/body>\s*<\/html>\s*$/i, "");

fs.writeFileSync(out, html);
console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(2)} MB`);
