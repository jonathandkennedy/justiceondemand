# Justice On Demand — Website Rebuild

Static rebuild of [justiceondemand.com](https://justiceondemand.com) in the new
design (Figma: "Justice on Demand Design"), outside WordPress. All 143
published URLs from the July 2026 WordPress export are preserved for SEO.
The design system mirrors the `boilerplate-update` theme on staging
(justice3stg.wpenginepowered.com) — same tokens, class names, and component
markup — so the finished site can be ported back into WordPress templates
nearly 1:1.

## Quick start

```bash
git clone -b claude/justice-on-demand-redesign-oxbqda \
  https://github.com/jonathandkennedy/justiceondemand.git
cd justiceondemand
npm run dev     # build + serve at http://localhost:8080
```

Other scripts:

```bash
npm run build   # generate the full site into dist/
npm run serve   # serve an existing dist/ (npm run serve -- 3000 for another port)
npm run check   # QA: URL parity, broken refs, titles/descriptions/canonicals/H1s
npm run audit   # editorial + interlinking audit (needs python3)
```

Requires Node 18+ and nothing else — no install step, no runtime dependencies.
The generator is plain Node (`build.mjs`) and `tools/serve.mjs` is a
dependency-free static server that resolves pretty URLs (`/foo/` →
`dist/foo/index.html`) and serves the real 404 page, so local browsing matches
production. `playwright` is a dev dependency used only by
`tools/screenshot.mjs`.

## Layout

```
build.mjs            static site generator (templates -> dist/)
lib/                 templates (header/footer/components), SEO builders, utils
content/
  site.json          global config: NAP, phone, hours, nav, offices, GBP data
  pages.json         manifest of every page/post (path, template, Yoast meta)
  pages/ posts/      cleaned body HTML per page (from the WP export)
assets/
  css/               design tokens (global.css) + components + site.css
  js/main.js         header dropdowns, mobile nav, reveals, forms
  fonts/ img/ video/ self-hosted fonts, optimized WebP images, hero loop
tools/
  import-wp.py       WP WXR export -> content/ (one-time import)
  optimize-images.py content images -> WebP (max 1200px, q80)
  check-site.mjs     QA checker (runs in `npm run check`)
  screenshot.mjs     full-page screenshots for visual QA
docs/nap-audit.md    local-SEO NAP consistency audit (site vs Google Business)
```

## Content pipeline

Content lives in `content/` as cleaned HTML + a JSON manifest (titles, Yoast
SEO titles/descriptions/focus keywords, dates, hierarchy). To re-import from a
newer WordPress export:

```bash
python3 tools/import-wp.py path/to/export.xml
python3 tools/optimize-images.py   # after downloading new images
```

## Shareable preview (GitHub Pages)

Pushing to the feature branch runs `.github/workflows/deploy-preview.yml`,
which QA-checks the production build, then rebuilds for the Pages subpath and
deploys — giving a clickable copy of all 144 pages.

**One-time setup:** repository Settings → Pages → Source: **GitHub Actions**.
(Private repos need GitHub Pro/Team for Pages.)

The preview is deliberately not crawlable: `PREVIEW=1` stamps every page
`noindex,nofollow` and emits a `Disallow: /` robots.txt, so the staging copy
can never compete with justiceondemand.com in search. Canonicals still point at
the live domain.

Building for a subpath locally:

```bash
BASE_PATH=/justiceondemand PREVIEW=1 node build.mjs
```

`BASE_PATH` prefixes every root-relative URL and is exposed to the front-end as
`<html data-base>`, which `assets/js/main.js` reads so script-generated links
(mobile nav, form redirect) work under the subpath too.

## SEO

- Every exported URL renders at the same path (verified by `npm run check`).
- Yoast titles/descriptions carried over; canonicals point at
  `https://justiceondemand.com`.
- JSON-LD: Attorney/LegalService organization (+ offices), LocalBusiness per
  location page, BreadcrumbList, Article on posts, FAQPage on the homepage.
- `sitemap.xml`, `robots.txt`, `llms.txt`, custom 404.
- Images: WebP, width/height set, lazy-loaded, descriptive alt fallbacks.
- Conversion: click-to-call header + sticky mobile call bar, free-consultation
  forms (see below), trust bar, CTA bands, real Google review data.

## Forms

`content/site.json` -> `formEndpoint` is empty by default: forms store a local
draft and route to `/thank-you/`. Point `formEndpoint` at a Gravity Forms REST
endpoint (or any POST handler) when wiring production, then rebuild.

## Porting back to WordPress

Component markup and BEM class names match the staging theme's components
(`site-header`, `hero-home`, `intro-home`, `services-cards-home`,
`reviews-home`, `footer`). Page templates in `lib/templates.mjs` map to PHP
partials; `content/` bodies are the post_content.
