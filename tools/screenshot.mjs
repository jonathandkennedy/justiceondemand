#!/usr/bin/env node
/* Full-page screenshots for QA: node tools/screenshot.mjs <url> <out.png> [width] */
import { chromium } from "playwright";

const [url, out, width = "1440"] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
// Reveal-on-scroll elements never intersect during stitched capture — force them visible.
await page.addStyleTag({ content: ".reveal{opacity:1 !important;transform:none !important;transition:none !important}" });
await page.waitForTimeout(1200);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log("saved", out);
