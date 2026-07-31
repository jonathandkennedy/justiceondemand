#!/usr/bin/env node
/** Static site generator for justiceondemand.com. `node build.mjs` -> dist/ */
import fs from "node:fs";
import path from "node:path";
import { readJSON, write, copyDir, esc, stripTags, labelFromSlug, minifyHTML } from "./lib/util.mjs";
import * as T from "./lib/templates.mjs";
import * as S from "./lib/seo.mjs";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");

/* Preview builds (e.g. GitHub Pages project sites) are served from a subpath,
 * so every root-relative URL needs prefixing. PREVIEW additionally marks the
 * build noindex so a staging copy can never compete with the live domain. */
const BASE = (process.env.BASE_PATH || "").replace(/\/+$/, "");
const PREVIEW = process.env.PREVIEW === "1" || Boolean(BASE);

/** Prefix root-relative href/src/poster values with the base path. Absolute
 *  URLs, protocol-relative URLs, anchors and mailto:/tel: are left alone. */
function rebase(html) {
  if (!BASE) return html;
  return html
    .replace(/\b(href|src|poster|action)="\/(?!\/)/g, `$1="${BASE}/`)
    .replace(/\b(href|src|poster|action)="\/"/g, `$1="${BASE}/"`);
}
const site = readJSON("content/site.json");
const manifest = readJSON("content/pages.json");
// Pages that exist on the site but not in the WordPress export (e.g. offices
// opened after the export). Merged here so re-importing never drops them.
if (fs.existsSync("content/extra-pages.json")) {
  const extra = readJSON("content/extra-pages.json");
  const known = new Set(manifest.map((p) => p.path));
  for (const p of extra) if (!known.has(p.path)) manifest.push(p);
  manifest.sort((a, b) => a.path.localeCompare(b.path));
}
const reviews = readJSON("content/reviews.json");
const imageManifest = fs.existsSync("assets/img/uploads/manifest.json")
  ? readJSON("assets/img/uploads/manifest.json")
  : {};

const byPath = new Map(manifest.map((p) => [p.path, p]));

// Local-SEO H1 fixes: the exported Gilbert/Queen Creek location pages shipped a
// generic "Contact our accident attorneys today" H1; give each office a
// location-specific heading like the Mesa page already has.
const H1_OVERRIDES = {
  "/locations/justice-on-demand-gilbert-az-location/": "Justice On Demand — Gilbert, AZ Office",
  "/locations/justice-on-demand-queen-creek-az-location/": "Justice On Demand — Queen Creek, AZ Office",
};
for (const p of manifest) if (H1_OVERRIDES[p.path]) p.h1 = H1_OVERRIDES[p.path];

// SEO fixes found by tools/audit-content.py: de-duplicate titles/descriptions
// that shipped identical in the export.
const SEO_OVERRIDES = {
  "/arizona-car-accident-lawyer-free-consultation/": {
    seo_title: "Arizona Car Accident Lawyer | Free Consultation | Justice On Demand",
  },
  "/locations/justice-on-demand-gilbert-az-location/": {
    seo_desc: "Visit Justice On Demand's Gilbert office at 1525 S. Higley Rd. Suite 104 — free consultations with an Arizona personal injury attorney, 24/7. Call (480) 934-0676.",
  },
  "/locations/justice-on-demand-mesa-az-location/": {
    seo_desc: "Justice On Demand's Mesa office near Crismon Rd. and US 60 — free consultations with an Arizona personal injury attorney, 24/7. Call (480) 934-0676.",
  },
  "/locations/justice-on-demand-queen-creek-az-location/": {
    seo_desc: "Justice On Demand's Queen Creek office at 24871 S. Ellsworth Rd. — free consultations with an Arizona personal injury attorney, 24/7. Call (480) 934-0676.",
  },
  "/contact-justice-on-demand/": {
    seo_desc: "Reach Justice On Demand any time — 24/7 phone, email, or our secure contact form. Free consultations with an Arizona personal injury attorney: (480) 934-0676.",
  },
};
for (const p of manifest) if (SEO_OVERRIDES[p.path]) Object.assign(p, SEO_OVERRIDES[p.path]);

// The Phoenix landing page is the de-facto Phoenix city hub (linked from the
// Locations nav) — treat it as one.
const phx = byPath.get("/personal-injury-attorney-for-phoenix-az/");
if (phx) phx.template = "city-hub";

// Two-way contextual links between standalone landing pages and their primary
// counterparts, so no indexable page is a contextual orphan.
const LANDING_RELATED = {
  "/arizona-car-accident-lawyer-free-consultation/": [
    { label: "Phoenix Car Accident Attorney", path: "/phoenix-car-accident-attorney/" },
    { label: "Car Accidents Practice Overview", path: "/car-accidents/" },
    { label: "Contact Us — Free Consultation", path: "/contact-us/" },
  ],
  "/car-accidents-lawyer/": [
    { label: "Phoenix Car Accident Attorney", path: "/phoenix-car-accident-attorney/" },
    { label: "Car Accidents Practice Overview", path: "/car-accidents/" },
    { label: "Arizona Car Accident Lawyer — Free Consultation", path: "/arizona-car-accident-lawyer-free-consultation/" },
  ],
  "/personal-injury-lawyer-for-arizona/": [
    { label: "Personal Injury Attorney for Phoenix", path: "/personal-injury-attorney-for-phoenix-az/" },
    { label: "All Practice Areas", path: "/practice-areas/" },
    { label: "Our Arizona Offices", path: "/locations/" },
  ],
  "/about-justice-on-demand/": [
    { label: "About Us", path: "/about-us/" },
    { label: "Why Choose Justice On Demand", path: "/why-choose-jod/" },
    { label: "Meet Us — Free Consultation", path: "/contact-us/" },
  ],
  "/contact-justice-on-demand/": [
    { label: "Contact Us", path: "/contact-us/" },
    { label: "Our Arizona Offices", path: "/locations/" },
  ],
  "/car-accidents/": [
    { label: "Phoenix Car Accident Attorney", path: "/phoenix-car-accident-attorney/" },
    { label: "Arizona Car Accident Lawyer — Free Consultation", path: "/arizona-car-accident-lawyer-free-consultation/" },
    { label: "Car Accident Lawyers (Overview)", path: "/car-accidents-lawyer/" },
  ],
  "/about-us/": [
    { label: "About Justice On Demand", path: "/about-justice-on-demand/" },
    { label: "Why Choose Justice On Demand", path: "/why-choose-jod/" },
    { label: "Meet Our Attorneys — Free Consultation", path: "/contact-us/" },
  ],
  "/personal-injury-attorney-for-phoenix-az/": [
    { label: "Personal Injury Lawyer for Arizona", path: "/personal-injury-lawyer-for-arizona/" },
    { label: "All Practice Areas", path: "/practice-areas/" },
    { label: "Our Arizona Offices", path: "/locations/" },
  ],
};
const CONTACT_RELATED = [
  { label: "More Ways to Reach Justice On Demand", path: "/contact-justice-on-demand/" },
  { label: "Our Arizona Offices", path: "/locations/" },
  { label: "About Us", path: "/about-us/" },
];

/* --------------------------------------------------------- body processing */

/** WordPress renders content through wpautop; the raw export has loose text
 *  lines after block tags. Wrap them in <p> so typography holds up. */
function autop(html) {
  const isBlockLine = (l) =>
    /^\s*<\/?(?:h[1-6]|ul|ol|li|blockquote|table|thead|tbody|tr|td|th|figure|figcaption|div|section|aside|details|summary|iframe|form|p|pre|hr|img|picture|video|source)[\s>/]/i.test(l);
  const out = [];
  let buf = [];
  const flush = () => {
    if (buf.length) {
      out.push("<p>" + buf.join(" ").trim() + "</p>");
      buf = [];
    }
  };
  for (const line of html.split("\n")) {
    const t = line.trim();
    if (!t) { flush(); continue; }
    if (isBlockLine(t)) { flush(); out.push(t); }
    else buf.push(t);
  }
  flush();
  return out.join("\n");
}

function processBody(page, body) {
  body = autop(body);
  // 1. images -> optimized webp with dimensions + lazy loading + alt fallback
  body = body.replace(/<img\b[^>]*>/g, (tag) => {
    const srcM = tag.match(/src="\/assets\/img\/uploads\/([^"]+)"/);
    if (!srcM) return tag;
    const orig = srcM[1];
    const meta = imageManifest[orig];
    if (!meta) return tag;
    let out = tag.replace(orig, meta.webp);
    if (!/width=/.test(out)) out = out.replace("<img", `<img width="${meta.width}" height="${meta.height}"`);
    if (!/loading=/.test(out)) out = out.replace("<img", '<img loading="lazy" decoding="async"');
    if (!/alt="[^"]/.test(out)) {
      const alt = orig.replace(/\.(png|jpe?g|webp)$/i, "").replace(/[-_]+/g, " ").replace(/ (image|img)$/i, "");
      out = out.replace(/\salt=""/, "").replace("<img", `<img alt="${esc(alt)}"`);
    }
    return out;
  });
  // 2. drop empty paragraphs & stray shortcodes
  body = body.replace(/\[gravityform[^\]]*\]/g, "");
  body = body.replace(/<p[^>]*>(?:\s|&nbsp;)*<\/p>/g, "");
  // 3. external links: new tab + noopener
  body = body.replace(/<a href="(https?:\/\/(?!justiceondemand\.com)[^"]+)"(?![^>]*rel=)/g, '<a href="$1" rel="noopener" target="_blank"');
  return body;
}

/* Conservative contextual auto-linker: link the FIRST plain-text mention of a
 * high-value phrase inside a <p>, max 4 added links per page, never linking a
 * page to itself or to a target it already links. */
const LINK_PHRASES = [
  ["Phoenix car accident attorney", "/phoenix-car-accident-attorney/"],
  ["Phoenix car accident lawyer", "/phoenix-car-accident-attorney/"],
  ["Phoenix truck accident attorney", "/phoenix-truck-accident-attorney/"],
  ["Phoenix truck accident lawyer", "/phoenix-truck-accident-attorney/"],
  ["Phoenix motorcycle accident attorney", "/phoenix-motorcycle-accident-attorney/"],
  ["Phoenix rideshare accident attorney", "/phoenix-rideshare-accident-attorney/"],
  ["Phoenix slip and fall accident attorney", "/phoenix-slip-and-fall-accident-attorney/"],
  ["personal injury attorney in Phoenix", "/personal-injury-attorney-for-phoenix-az/"],
  ["wrongful death claim", "/wrongful-death-lawyer/"],
  ["traumatic brain injury", "/traumatic-brain-injury-lawyer/"],
  ["insurance bad faith", "/insurance-bad-faith-lawyer/"],
  ["pedestrian accident", "/pedestrian-accident/"],
  ["dog bite", "/dog-bite-attorney/"],
  ["hit-and-run", "/hit-and-run-lawyer/"],
];

function autolink(body, page) {
  let added = 0;
  const already = new Set([...body.matchAll(/<a [^>]*href="(\/[^"#]*)"/g)].map((m) => m[1]));
  for (const [phrase, target] of LINK_PHRASES) {
    if (added >= 4) break;
    if (target === page.path || already.has(target)) continue;
    if (page.path.startsWith(target)) continue; // don't link a child up to its own hub twice over
    const re = new RegExp(`(<p[^>]*>)([\\s\\S]*?)(</p>)`, "g");
    let done = false;
    body = body.replace(re, (m, open, inner, close) => {
      if (done) return m;
      const idx = inner.toLowerCase().indexOf(phrase.toLowerCase());
      if (idx === -1) return m;
      // skip if the match sits inside an existing anchor or any tag
      const before = inner.slice(0, idx);
      if ((before.match(/<a /g) || []).length !== (before.match(/<\/a>/g) || []).length) return m;
      if (before.lastIndexOf("<") > before.lastIndexOf(">")) return m;
      const original = inner.slice(idx, idx + phrase.length);
      done = true;
      return open + before + `<a href="${target}">${original}</a>` + inner.slice(idx + phrase.length) + close;
    });
    if (done) {
      added++;
      already.add(target);
    }
  }
  return body;
}

/** Insert a CTA band roughly mid-article (before the 3rd h2) for long pages. */
function injectCta(body, site) {
  const parts = body.split(/(?=<h2)/);
  if (parts.length >= 4) {
    const idx = Math.min(3, parts.length - 1);
    parts.splice(idx, 0, T.ctaBand(site));
    return parts.join("");
  }
  return body + T.ctaBand(site);
}

/* ------------------------------------------------------------- breadcrumbs */

function trailFor(page) {
  const trail = [{ label: "Home", path: "/" }];
  const parts = page.path.split("/").filter(Boolean);
  if (page.type === "post") {
    trail.push({ label: "Blog", path: "/blog/" });
    trail.push({ label: page.title, path: page.path });
    return trail;
  }
  let acc = "";
  for (const part of parts) {
    acc += `/${part}`;
    const p = byPath.get(acc + "/");
    trail.push({ label: p ? p.title : labelFromSlug(part), path: acc + "/" });
  }
  return trail;
}

/* --------------------------------------------------------- related content */

function childrenOf(page) {
  return manifest
    .filter((p) => p.path !== page.path && p.path.startsWith(page.path) && p.path.slice(page.path.length).split("/").filter(Boolean).length === 1)
    .map((p) => ({ label: p.title, path: p.path }));
}

function siblingsOf(page) {
  const parentPath = page.path.replace(/[^/]+\/$/, "");
  const parent = byPath.get(parentPath);
  if (!parent) return [];
  return manifest
    .filter((p) => p.path !== page.path && p.path !== parentPath && p.path.startsWith(parentPath) && p.path.slice(parentPath.length).split("/").filter(Boolean).length === 1)
    .slice(0, 6)
    .map((p) => ({ label: p.title, path: p.path }));
}

/* ------------------------------------------------------------ page renders */

function renderInterior(page, body) {
  const trail = trailFor(page);
  const title = S.resolveTitle(page, site);
  const desc = S.metaDescription(page, site, body);
  const isHub = ["practice-hub", "city-hub"].includes(page.template);
  const kids = isHub ? childrenOf(page) : [];
  const sibs = ["practice-sub", "city-service"].includes(page.template) ? siblingsOf(page) : [];
  const parentPath = page.path.replace(/[^/]+\/$/, "");
  const parent = byPath.get(parentPath);

  const kicker =
    page.template === "city-hub" || page.template === "city-service"
      ? "Arizona Personal Injury Attorneys"
      : page.template.startsWith("practice")
        ? "Phoenix Personal Injury Practice Areas"
        : site.tagline;

  let bodyHtml = T.heroInternal(site, { kicker, title: page.h1, trail });
  bodyHtml += T.trustBar(site);
  bodyHtml += `<article class="content-page"><div class="content-page__inner prose">${injectCta(autolink(body, page), site)}</div></article>`;
  if (kids.length) bodyHtml += T.relatedCards(`${page.title}: How We Can Help`, kids);
  if (sibs.length && parent) bodyHtml += T.relatedCards(`More from ${parent.title}`, [...sibs, { label: `← ${parent.title}`, path: parent.path }]);
  if (page.template === "practice-index") {
    const hubs = manifest.filter((x) => x.template === "practice-hub").map((x) => ({ label: x.title, path: x.path }));
    const roots = manifest.filter((x) => x.template === "practice").map((x) => ({ label: x.title, path: x.path }));
    bodyHtml += T.relatedCards("Phoenix Practice Area Hubs", hubs);
    bodyHtml += T.relatedCards("Every Injury Case We Handle", roots);
  }
  if (page.template === "locations-index") {
    const cityHubs = manifest.filter((x) => x.template === "city-hub").map((x) => ({ label: x.title, path: x.path }));
    const offices = site.offices.map((o) => ({ label: o.name, path: o.path }));
    bodyHtml += T.relatedCards("City Pages", cityHubs);
    bodyHtml += T.relatedCards("Visit an Office", offices);
  }
  if (LANDING_RELATED[page.path]) bodyHtml += T.relatedCards("Related Pages", LANDING_RELATED[page.path]);
  bodyHtml += T.reviewsBand(site, reviews);

  const head =
    S.headMeta({ site, page, title, desc }) +
    S.ldTag(S.webPageSchema(site, page, title, desc)) +
    S.ldTag(S.breadcrumbSchema(site, trail));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: `page-${page.template}` });
}

function renderLocation(page, body) {
  const office = site.offices.find((o) => o.path === page.path);
  const trail = trailFor(page);
  const title = S.resolveTitle(page, site);
  const desc = S.metaDescription(page, site, body);
  let bodyHtml = T.heroInternal(site, { kicker: "Our Offices", title: page.h1, trail });
  bodyHtml += T.trustBar(site);
  if (office) {
    bodyHtml += `<section class="office-card">
    <div class="office-card__inner">
      <div class="office-card__details prose">
        <h2>Visit or Call Our ${esc(office.city)} Office</h2>
        <p class="office-card__address"><strong>${esc(site.name)}</strong><br>${esc(office.street)}<br>${esc(office.locality)}, ${esc(office.region)} ${esc(office.zip)}</p>
        <p><a class="button button-primary" href="${site.phoneHref}">Call ${esc(site.phoneDisplay)}</a>
        <a class="button button-outline-dark" href="${office.mapsUrl}" rel="noopener" target="_blank">Get Directions</a></p>
        <p><strong>Hours:</strong> ${esc(site.hours)}<br><strong>Email:</strong> <a href="mailto:${site.email}">${site.email}</a></p>
      </div>
      <div class="office-card__map">
        <iframe title="Map to ${esc(site.name)} ${esc(office.city)} office" src="https://www.google.com/maps?q=${encodeURIComponent(`${site.name}, ${office.street}, ${office.locality}, ${office.region} ${office.zip}`)}&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>
      </div>
    </div>
  </section>`;
  }
  bodyHtml += `<article class="content-page"><div class="content-page__inner prose">${body}</div></article>`;
  bodyHtml += T.relatedCards("Our Arizona Offices", site.offices.filter((o) => o.path !== page.path).map((o) => ({ label: o.name, path: o.path })));
  bodyHtml += T.reviewsBand(site, reviews);
  const head =
    S.headMeta({ site, page, title, desc }) +
    (office ? S.ldTag(S.localBusinessSchema(site, office)) : "") +
    S.ldTag(S.breadcrumbSchema(site, trail));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "page-location" });
}

function renderPost(page, body) {
  const trail = trailFor(page);
  const title = S.resolveTitle(page, site);
  const desc = S.metaDescription(page, site, body);
  const imgM = body.match(/src="(\/assets\/img\/uploads\/[^"]+)"/);
  const ogImage = imgM ? site.domain + imgM[1] : undefined;
  const dateFmt = new Date(page.date + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  let bodyHtml = `<article class="content-page content-page--post">
  <header class="post-header"><div class="post-header__inner">
    ${T.breadcrumbs(trail)}
    <h1 class="post-header__title">${esc(page.h1)}</h1>
    <p class="post-header__meta">By ${esc(site.name)} · <time datetime="${page.date}">${dateFmt}</time></p>
  </div></header>
  <div class="content-page__inner prose">${autolink(body, page)}</div>
</article>`;
  bodyHtml += T.ctaBand(site, { title: "Hurt in an accident? Get answers today.", text: "Free consultation with an Arizona personal injury attorney — available 24/7." });
  const recent = manifest.filter((p) => p.type === "post" && p.path !== page.path).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3)
    .map((p) => ({ label: p.title, path: p.path }));
  bodyHtml += T.relatedCards("More from the Blog", recent);
  const head =
    S.headMeta({ site, page, title, desc, ogImage, ogType: "article" }) +
    S.ldTag(S.articleSchema(site, page, desc, ogImage)) +
    S.ldTag(S.breadcrumbSchema(site, trail));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "page-post" });
}

function renderBlogIndex(page) {
  const posts = manifest.filter((p) => p.type === "post").sort((a, b) => b.date.localeCompare(a.date));
  const title = S.resolveTitle(page, site);
  const desc = page.seo_desc || `Personal injury news, guides, and answers from ${site.name} — Arizona accident attorneys.`;
  const cards = posts
    .map((p) => {
      const bodyTxt = fs.readFileSync(path.join("content", p.body), "utf8");
      const ex = stripTags(bodyTxt).slice(0, 180);
      const dateFmt = new Date(p.date + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
      return `<a class="blog-card" href="${p.path}">
      <time class="blog-card__date" datetime="${p.date}">${dateFmt}</time>
      <h2 class="blog-card__title">${esc(p.title)}</h2>
      <p class="blog-card__excerpt">${esc(ex)}…</p>
      <span class="blog-card__more">Read article →</span>
    </a>`;
    })
    .join("");
  let bodyHtml = T.heroInternal(site, { kicker: "Insights & Answers", title: "Personal Injury Blog", trail: trailFor(page), compact: true });
  bodyHtml += `<section class="blog-index"><div class="blog-index__grid">${cards}</div></section>`;
  bodyHtml += T.reviewsBand(site, reviews);
  const head = S.headMeta({ site, page, title, desc }) + S.ldTag(S.webPageSchema(site, page, title, desc));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "page-blog" });
}

function renderContact(page, body) {
  const trail = trailFor(page);
  const title = S.resolveTitle(page, site);
  const desc = S.metaDescription(page, site, body);
  const offices = site.offices
    .map(
      (o) => `<div class="contact-office">
      <h3>${esc(o.city)} Office${o.primary ? " (Main)" : ""}</h3>
      <p>${esc(o.street)}<br>${esc(o.locality)}, ${esc(o.region)} ${esc(o.zip)}</p>
      <p><a href="${o.mapsUrl}" rel="noopener" target="_blank">Get directions</a> · <a href="${o.path}">Office details</a></p>
    </div>`
    )
    .join("");
  let bodyHtml = T.heroInternal(site, { kicker: "We're Here 24/7", title: page.h1, trail, compact: true });
  bodyHtml += `<section class="contact-layout">
  <div class="contact-layout__inner">
    <div class="contact-layout__form">${T.consultForm(site, "contact")}</div>
    <div class="contact-layout__info prose">
      <h2>Talk to an Attorney Now</h2>
      <p class="contact-layout__phone"><a class="button button-primary" href="${site.phoneHref}">Call ${esc(site.phoneDisplay)}</a></p>
      <p><strong>${esc(site.hours)}.</strong> Calls are answered around the clock — if you can't come to us, we'll come to you.</p>
      <p>Email: <a href="mailto:${site.email}">${site.email}</a></p>
      ${offices}
    </div>
  </div>
</section>`;
  bodyHtml += `<article class="content-page"><div class="content-page__inner prose">${body}</div></article>`;
  bodyHtml += T.relatedCards("Related Pages", CONTACT_RELATED);
  bodyHtml += T.reviewsBand(site, reviews);
  const head = S.headMeta({ site, page, title, desc }) + S.ldTag(S.webPageSchema(site, page, title, desc)) + S.ldTag(S.breadcrumbSchema(site, trail));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "page-contact" });
}

function renderSimple(page, body, { showCta = true } = {}) {
  const trail = trailFor(page);
  const title = S.resolveTitle(page, site);
  const desc = S.metaDescription(page, site, body);
  let bodyHtml = T.heroInternal(site, { kicker: site.tagline, title: page.h1, trail, compact: true });
  bodyHtml += `<article class="content-page"><div class="content-page__inner prose">${autolink(body, page)}</div></article>`;
  if (LANDING_RELATED[page.path]) bodyHtml += T.relatedCards("Related Pages", LANDING_RELATED[page.path]);
  if (showCta) bodyHtml += T.ctaBand(site);
  const head = S.headMeta({ site, page, title, desc }) + S.ldTag(S.webPageSchema(site, page, title, desc)) + S.ldTag(S.breadcrumbSchema(site, trail));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: `page-${page.template}` });
}

function renderThankYou(page, body) {
  const title = "Thank You | " + site.name;
  let bodyHtml = T.heroInternal(site, { kicker: "Request Received", title: "Thank You — We're On It", trail: trailFor(page), compact: true });
  bodyHtml += `<article class="content-page"><div class="content-page__inner prose">
  <p>Your free consultation request has been received. An attorney from our team will reach out shortly — usually within minutes during the day.</p>
  <p>Need answers right now? Call us any time at <a href="${site.phoneHref}"><strong>${esc(site.phoneDisplay)}</strong></a>. ${esc(site.hours)}.</p>
  ${body}
  </div></article>`;
  const head = `<meta name="robots" content="noindex,follow">` + S.headMeta({ site, page, title, desc: "Thank you — your free consultation request has been received." });
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "page-thank-you" });
}

/* ---------------------------------------------------------------- home */

function renderHome(page) {
  const title = "Phoenix Personal Injury Lawyer | Justice On Demand — No Fee Unless We Win";
  const desc = "Injured in Arizona? Justice On Demand's Phoenix personal injury attorneys work on 100% contingency with a 30-day no-risk guarantee. Free consultation 24/7 — call (480) 934-0676.";
  const services = [
    { label: "Car Accidents", path: "/phoenix-car-accident-attorney/", img: "/assets/img/uploads/Call-a-Car-Accident-Lawyer-in-Tucson-at-Justice-On-Demand-Get-a-Free-Case-Review-Image.webp" },
    { label: "Truck Accidents", path: "/phoenix-truck-accident-attorney/", img: "/assets/img/uploads/Contact-Truck-Accident-Lawyer-in-Surprise-Justice-on-Demand-Image.webp" },
    { label: "Motorcycle Accidents", path: "/phoenix-motorcycle-accident-attorney/", img: "/assets/img/uploads/Call-Justice-On-Demand-and-Talk-to-a-Phoenix-Motorcycle-Accident-Attorney.webp" },
    { label: "Rideshare Accidents", path: "/phoenix-rideshare-accident-attorney/", img: "/assets/img/uploads/Finding-the-Right-Lyft-Accident-Lawyer-in-Phoenix-After-a-Serious-Crash-image.webp" },
    { label: "Slip & Fall Accidents", path: "/phoenix-slip-and-fall-accident-attorney/", img: "/assets/img/uploads/Common-Causes-of-Slip-and-Fall-Accidents-in-Gilbert-Arizona.webp" },
    { label: "Wrongful Death", path: "/wrongful-death-lawyer/", img: "/assets/img/uploads/How-Arizona-Liability-Works-After-a-Truck-Accident-in-Tempe-Arizona.webp" },
    { label: "All Practice Areas", path: "/practice-areas/", img: "/assets/img/practice-areas-justice-on-demand.jpg" },
  ];
  const serviceCards = services
    .map(
      (s) => `<a class="services-cards-home__card" href="${s.path}">
      <img class="services-cards-home__image" src="${s.img}" alt="" loading="lazy" decoding="async">
      <div class="services-cards-home__overlay" aria-hidden="true"></div>
      <h3 class="services-cards-home__title">${esc(s.label)}</h3>
    </a>`
    )
    .join("");

  const guidance = [
    { label: "Guidance From the Start", path: "/why-choose-jod/", text: "What to do first, what to avoid, and how we protect your claim from day one." },
    { label: "Why Phoenix Clients Choose Us", path: "/about-us/", text: "Boutique attention, direct attorney access, and honest answers at every step." },
    { label: "Cases We Handle", path: "/practice-areas/", text: "From car accidents to wrongful death — if negligence caused it, we fight it." },
    { label: "Help Across Arizona", path: "/locations/", text: "Phoenix, the East Valley, Tucson, Flagstaff and beyond — wherever you are, we're close." },
  ];
  const guidanceCards = guidance
    .map(
      (g) => `<a class="guidance-cards__card" href="${g.path}">
      <h3 class="guidance-cards__label">${esc(g.label)}</h3>
      <p class="guidance-cards__text">${esc(g.text)}</p>
      <span class="guidance-cards__arrow" aria-hidden="true">→</span>
    </a>`
    )
    .join("");

  const faqs = [
    { q: "How do I know if I need a personal injury attorney?", a: "If you've been injured due to someone else's negligence — in a car accident, slip and fall, or any other incident — it's worth a free consultation. We'll assess your case, tell you honestly whether you're entitled to compensation, and guide you through the process." },
    { q: "How much does it cost to hire Justice On Demand?", a: "Nothing upfront — ever. We work on 100% contingency, so we only get paid when you get paid. We even fight to negotiate your medical bills at no additional fee." },
    { q: "What is the 30-day, no-risk guarantee?", a: "If you're not satisfied with our representation within the first 30 days, you can walk away — no fees, no questions asked. We earn your trust by delivering, not by locking you in." },
    { q: "What should I do right after an accident?", a: "Get medical attention first, document everything you can (photos, witness info, police report), and avoid giving recorded statements to insurance companies before talking to an attorney. Then call us — we're available 24/7 at (480) 934-0676." },
  ];

  const bodyHtml = `
<section class="hero-home js-hero-home">
  <div class="hero-home__media" aria-hidden="true">
    <video class="hero-home__video" autoplay muted loop playsinline preload="metadata" poster="/assets/img/hero-poster.webp">
      <source src="/assets/video/hero-loop.mp4" type="video/mp4">
    </video>
  </div>
  <div class="hero-home__scrim" aria-hidden="true"></div>
  <div class="hero-home__inner">
    <div class="hero-home__content">
      <h1 class="hero-home__title"><span class="hero-home__title-main">Personal Injury</span><span class="hero-home__title-sub">Attorneys for Phoenix &amp; the East Valley</span></h1>
      <p class="hero-home__subtitle">Speak directly with an experienced attorney about your case today. 100% contingency — no fees unless we win.</p>
      <div class="hero-home__actions">
        <a href="/contact-us/" class="button button-primary">Schedule a Free Consult</a>
        <a href="${site.phoneHref}" class="button button-ghost">Call ${esc(site.phoneDisplay)}</a>
      </div>
      <p class="hero-home__proof"><span class="hero-home__proof-stars" aria-hidden="true">★★★★★</span> 5.0 rating · ${site.google.reviewCount}+ Google reviews · Thousands of cases settled</p>
    </div>
  </div>
  <div class="hero-home__chevron" aria-hidden="true">${T.chevronDivider}</div>
</section>

<section class="intro-home js-intro-home">
  <div class="intro-home__inner">
    <header class="intro-home__header">
      <p class="intro-home__kicker">Personal Injury Services</p>
      <h2 class="intro-home__title">Help for the Accidents That Change Everything</h2>
      <p class="intro-home__body">When someone else's negligence leaves you hurt, the next move matters. Justice On Demand helps injury victims across Arizona pursue answers, accountability, and the compensation they're owed — with no upfront costs and no fee unless we win.</p>
    </header>
    <div class="intro-home__divider" aria-hidden="true"></div>
  </div>
</section>

<section class="services-cards-home js-services-cards-home" aria-label="Personal injury practice areas">
  <div class="services-cards-home__track">${serviceCards}</div>
</section>

<section class="about-band">
  <div class="about-band__inner about-band__inner--split">
    <figure class="about-band__portrait">
      <img src="/assets/img/christian-pedersen.webp" alt="Attorney Christian Pedersen, founding partner of Justice On Demand" width="900" height="1200" loading="lazy" decoding="async">
    </figure>
    <div class="about-band__copy">
      <p class="about-band__kicker">Meet Your Attorney</p>
      <h2 class="about-band__title">Christian Pedersen. Your Personal Injury Attorney.</h2>
      <p class="about-band__text">${esc(site.attorney.bio)}</p>
      <p class="about-band__text">With honest and aggressive representation, you can rest assured you'll receive the best possible outcome for your case — and you'll always know who's handling it.</p>
      <img class="about-band__signature" src="/assets/img/cp-signature.png" alt="" width="338" height="90" loading="lazy" decoding="async">
      <div class="about-band__actions">
        <a href="/about-us/" class="button button-light">About the Firm</a>
        <a href="/contact-us/" class="button button-primary">Talk to an Attorney</a>
      </div>
      <a class="about-band__badge-link" href="${site.chamber.url}" rel="noopener" target="_blank" aria-label="${esc(site.chamber.label)} — view our member profile">
        <img class="about-band__badge" src="/assets/img/badge-qc-chamber.png" alt="${esc(site.chamber.label)}" width="360" height="92" loading="lazy" decoding="async">
      </a>
    </div>
  </div>
</section>

<section class="guidance-cards">
  <div class="guidance-cards__inner">
    <header class="guidance-cards__header">
      <p class="guidance-cards__kicker">Here for Every Step</p>
      <h2 class="guidance-cards__title">Personal Injury Guidance for Phoenix and Beyond</h2>
    </header>
    <div class="guidance-cards__grid">${guidanceCards}</div>
  </div>
</section>

${T.reviewsBand(site, reviews)}

${T.faqAccordion(faqs, "A Satisfaction Guarantee That Puts You First")}

<section class="steps-band">
  <div class="steps-band__inner">
    <h2 class="steps-band__title">Next Steps for Quick, Convenient Legal Support</h2>
    <ol class="steps-band__list">
      <li><strong>Contact us.</strong> Every second counts. Book a complimentary consultation with one of our personal injury attorneys — 24/7.</li>
      <li><strong>Free consultation.</strong> During your first meeting, we cover your options, potential liability factors, and the best path to the compensation you deserve.</li>
      <li><strong>We build your case.</strong> We investigate, handle every insurance conversation, and fight for the best possible outcome while you focus on healing.</li>
    </ol>
  </div>
</section>`;

  const head =
    S.headMeta({ site, page, title, desc }) +
    S.ldTag(S.orgSchema(site)) +
    S.ldTag(S.websiteSchema(site)) +
    S.ldTag(S.faqSchema(faqs));
  return T.layout({ preview: PREVIEW, base: BASE, site, page, headHtml: head, bodyHtml, bodyClass: "home" });
}

/* ------------------------------------------------------------------ build */

fs.rmSync(DIST, { recursive: true, force: true });
copyDir("assets", path.join(DIST, "assets"), (p) => !p.endsWith(".css") && !p.endsWith("manifest.json"));

// Single concatenated stylesheet (order matters: tokens -> components -> site)
const cssOrder = [
  "assets/css/fonts.css",
  "assets/css/global.css",
  "assets/css/components/header.css",
  "assets/css/components/footer.css",
  "assets/css/components/hero-home.css",
  "assets/css/components/intro-home.css",
  "assets/css/components/services-cards.css",
  "assets/css/components/reviews.css",
  "assets/css/components/button.css",
  "assets/css/components/card.css",
  "assets/css/site.css",
];
write(
  path.join(DIST, "assets/css/main.css"),
  cssOrder.map((f) => `/* ==== ${path.basename(f)} ==== */\n` + fs.readFileSync(f, "utf8")).join("\n\n")
);

let count = 0;
for (const page of manifest) {
  const bodyRaw = fs.readFileSync(path.join("content", page.body), "utf8");
  const body = processBody(page, bodyRaw);
  let html;
  switch (page.template) {
    case "home": html = renderHome(page); break;
    case "blog": html = renderBlogIndex(page); break;
    case "post": html = renderPost(page, body); break;
    case "contact": html = renderContact(page, body); break;
    case "location-detail": html = renderLocation(page, body); break;
    case "thank-you": html = renderThankYou(page, body); break;
    case "legal": html = renderSimple(page, body, { showCta: false }); break;
    case "about": case "why": case "landing": html = renderSimple(page, body); break;
    default: html = renderInterior(page, body);
  }
  const out = page.path === "/" ? "index.html" : page.path.slice(1) + "index.html";
  write(path.join(DIST, out), rebase(minifyHTML(html)));
  count++;
}

/* Legacy-URL redirects: the old live site used category-prefixed post
 * permalinks (/services/<slug>/ etc.) and category archives. Map every old
 * URL to its new home so nothing 404s at launch. Emitted three ways:
 *   - static stub pages (meta refresh + canonical) so any host works
 *   - dist/_redirects (Netlify/Cloudflare syntax)
 *   - dist/redirects.htaccess (Apache/WP Engine snippet)
 */
// Exact legacy URLs from the old live sitemap (July 2026 crawl); posts moved
// from /%category%/%postname%/ to /%postname%/ in the new permalink scheme.
const LEGACY_POST_PREFIX = {
  "/car-accidents/top-5-things-not-to-do-after-an-accident/": "top-5-things-not-to-do-after-an-accident",
  "/faqs/what-is-a-loss-of-earnings-claim/": "what-is-a-loss-of-earnings-claim",
  "/faqs/what-is-a-loss-of-use-claim/": "what-is-a-loss-of-use-claim",
  "/general/how-to-pick-a-pi-lawyer/": "how-to-pick-a-pi-lawyer",
  "/general/queen-creek-dog-bite-lawyer/": "queen-creek-dog-bite-lawyer",
  "/general/queen-creek-personal-injury-lawyer/": "queen-creek-personal-injury-lawyer",
  "/general/why-do-people-hate-lawyers/": "why-do-people-hate-lawyers",
  "/motorcycle-accident/queen-creek-motorcycle-accident/": "queen-creek-motorcycle-accident",
  "/services/gilbert-slip-and-fall-lawyer/": "gilbert-slip-and-fall-lawyer",
  "/services/queen-creek-brain-inury-lawyer/": "queen-creek-brain-inury-lawyer",
  "/services/queen-creek-pedestrian-injury-lawyer/": "queen-creek-pedestrian-injury-lawyer",
  "/services/queen-creek-product-liability-lawyer/": "queen-creek-product-liability-lawyer",
  "/services/queen-creek-wrongful-death-lawyer-free-consultation/": "queen-creek-wrongful-death-lawyer-free-consultation",
  "/truck-accident/queen-creek-truck-accident-lawyer/": "queen-creek-truck-accident-lawyer",
};
const bySlug = new Map(manifest.map((p) => [p.slug, p.path]));
const redirects = new Map();
for (const [from, slug] of Object.entries(LEGACY_POST_PREFIX)) {
  if (bySlug.has(slug)) redirects.set(from, bySlug.get(slug));
}
// old category archives -> blog (closest surviving equivalent)
for (const cat of ["car-accidents", "faqs", "general", "motorcycle-accident", "services", "truck-accident"]) {
  redirects.set(`/category/${cat}/`, "/blog/");
}
for (const [from, to] of redirects) {
  write(
    path.join(DIST, from.slice(1) + "index.html"),
    `<!DOCTYPE html>\n<html lang="en-US"><head><meta charset="UTF-8"><title>Redirecting…</title>` +
      `<meta http-equiv="refresh" content="0;url=${BASE}${to}"><link rel="canonical" href="${site.domain}${to}">` +
      `<meta name="robots" content="noindex"></head><body><p>This page has moved to <a href="${BASE}${to}">${site.domain}${to}</a>.</p></body></html>\n`
  );
}
write(path.join(DIST, "_redirects"), [...redirects].map(([f, t]) => `${f} ${t} 301`).join("\n") + "\n");
write(
  path.join(DIST, "redirects.htaccess"),
  "# 301s for legacy URLs (old category-prefixed permalinks). Paste into .htaccess or WP Engine redirect rules.\n" +
    [...redirects].map(([f, t]) => `Redirect 301 ${f} ${t}`).join("\n") + "\n"
);
console.log(`Wrote ${redirects.size} legacy redirects`);

/* 404 */
write(path.join(DIST, "404.html"), rebase(minifyHTML(T.layout({
  preview: PREVIEW,
  base: BASE,
  site,
  page: { path: "/404.html", title: "Page Not Found" },
  headHtml: `<title>Page Not Found | ${site.name}</title><meta name="robots" content="noindex">`,
  bodyHtml: `${T.heroInternal(site, { kicker: "404", title: "We Can't Find That Page", trail: null, compact: true })}
  <article class="content-page"><div class="content-page__inner prose">
    <p>The page you're looking for may have moved. Try one of these:</p>
    <ul><li><a href="/">Home</a></li><li><a href="/practice-areas/">Practice Areas</a></li><li><a href="/locations/">Locations</a></li><li><a href="/contact-us/">Contact Us — Free Consultation</a></li></ul>
    <p>Or call us 24/7 at <a href="${site.phoneHref}">${site.phoneDisplay}</a>.</p>
  </div></article>`,
  bodyClass: "page-404",
}))));

/* sitemap + robots + llms.txt */
const urls = manifest
  .filter((p) => p.template !== "thank-you")
  .map((p) => {
    const pri = p.path === "/" ? "1.0" : ["practice-hub", "city-hub", "practice", "contact"].includes(p.template) ? "0.9" : p.type === "post" ? "0.6" : "0.8";
    return `  <url><loc>${site.domain}${p.path}</loc><lastmod>${p.modified || p.date}</lastmod><priority>${pri}</priority></url>`;
  })
  .join("\n");
write(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
write(
  path.join(DIST, "robots.txt"),
  PREVIEW
    ? "# Preview build — not the live site.\nUser-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\nDisallow: /thank-you/\n\nSitemap: ${site.domain}/sitemap.xml\n`
);
if (PREVIEW) write(path.join(DIST, ".nojekyll"), "");
write(path.join(DIST, "llms.txt"), `# ${site.name}\n\n> ${site.tagline}. Arizona personal injury law firm serving Phoenix and the East Valley. Free consultations 24/7 at ${site.phoneDisplay}. 100% contingency — no fee unless we win.\n\n## Key pages\n- [Practice Areas](${site.domain}/practice-areas/)\n- [Locations](${site.domain}/locations/)\n- [About](${site.domain}/about-us/)\n- [Contact](${site.domain}/contact-us/)\n`);

console.log(`Built ${count} pages -> dist/${BASE ? ` (base ${BASE})` : ""}${PREVIEW ? " [preview: noindex]" : ""}`);
