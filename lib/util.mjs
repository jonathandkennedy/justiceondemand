import fs from "node:fs";
import path from "node:path";

export function readJSON(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

export function write(outPath, html) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, html);
}

export function copyDir(src, dest, filter = () => true) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d, filter);
    else if (filter(s)) {
      fs.mkdirSync(path.dirname(d), { recursive: true });
      fs.copyFileSync(s, d);
    }
  }
}

export function esc(s = "") {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function stripTags(s = "") {
  return s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

/** Title Case for labels derived from slugs. */
export function labelFromSlug(slug) {
  return slug
    .split("-")
    .map((w) => (w === "az" ? "AZ" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function minifyHTML(html) {
  // conservative: collapse runs of blank lines and trailing spaces only
  return html.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n");
}
