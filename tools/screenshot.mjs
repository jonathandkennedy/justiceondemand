#!/usr/bin/env node
/* Full-page screenshots for QA:
 *   node tools/screenshot.mjs <url> <out.png> [width] [height]
 * Passing a height captures just that viewport instead of the full page. */
import { chromium } from "playwright";

const [url, out, width = "1440", height] = process.argv.slice(2);
const browser = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height || 900) } });
await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
// Reveal-on-scroll elements never intersect during stitched capture — force them visible.
await page.addStyleTag({ content: ".reveal{opacity:1 !important;transform:none !important;transition:none !important}" });
// Scroll through the page so lazy images actually load before capture.
await page.evaluate(async () => {
  const step = window.innerHeight;
  for (let y = 0; y < document.body.scrollHeight; y += step) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
  window.scrollTo(0, 0);
});
await page.waitForTimeout(1500);
await page.screenshot({ path: out, fullPage: !height });
await browser.close();
console.log("saved", out);
