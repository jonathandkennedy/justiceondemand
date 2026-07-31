# SEO Notes — July 2026

## Keyword validation (OpenSEO, July 2026)

Core local targets checked against live search data; the export's Yoast titles
already target the right terms, so no title changes were made.

| Keyword | Volume/mo | KD | CPC |
| --- | ---: | ---: | ---: |
| phoenix personal injury lawyer | 6,600 | 47 | $53.66 |
| phoenix personal injury attorney | 6,600 | 46 | $53.66 |
| phoenix car accident lawyer | 5,400 | 39 | $60.36 |
| phoenix car accident attorney | 5,400 | 37 | $60.36 |
| truck accident attorneys | 60,500 | 39 | $396.15 |
| truck crash lawyer near me | 60,500 | 17 | $643.80 |
| personal injury lawyer arizona | 1,000 | 44 | $46.27 |
| personal injury lawyer tucson | 1,600 | 28 | $123.17 |

Takeaways:

- "Lawyer" and "attorney" variants are tied in Phoenix — the site's mixed
  per-page usage (hubs use *Attorney*, many sub-pages use *Lawyer*) covers
  both. Keep as-is.
- Truck-accident terms carry the highest commercial value by far (CPC
  $396–644); the `/phoenix-truck-accident-attorney/` hub and its five
  sub-pages are the most valuable content on the site. Internal links to the
  truck hub are worth strengthening in future content.
- Tucson has meaningful volume (1,600/mo, KD 28) and the site already has
  `/tucson-personal-injury-attorney/` + car/truck sub-pages.
- Local SERPs are dominated by brand searches for competitors (Lerner & Rowe,
  Rafi, Husband & Wife) — review velocity on Google Business Profiles is the
  competitive lever (see docs/nap-audit.md).

15 core terms saved to the OpenSEO project (justiceondemand.com) for rank
tracking.

## Page-weight budget (homepage)

- Critical path ≈ 225 KB (HTML + concatenated CSS 84 KB + 2 preloaded fonts +
  hero poster). Everything else lazy-loads.
- Full page with hero video and all card images ≈ 1.27 MB.
- All content images are WebP ≤1200px with explicit dimensions.

## Editorial + interlinking audit (tools/audit-content.py)

Run after the full build; re-run any time with `python3 tools/audit-content.py`.

Fixed in this pass:
- **Contextual orphans: 12 → 0.** Practice Areas and Locations index pages now
  render full directories; landing pages ↔ primary pages cross-link both ways;
  the Phoenix landing page is treated as the Phoenix city hub.
- **Meta descriptions** contained literal `%%title%%` Yoast templates on 13
  pages (all Queen Creek blog posts + others) — now resolved per page.
- **Duplicate titles/descriptions** (car-accident landers; the three office
  pages) — differentiated with office-specific copy.
- **"Pederson" misspelling** in two page bodies — corrected to Pedersen.
- **In-body contextual links** added by a conservative first-mention
  auto-linker (max 4/page, `<p>` text only, never self/duplicate targets):
  avg internal links per page 1.5 → 1.9.

Remaining flags — need the client/content team (no code change appropriate):
1. **Thin pages**: `/contact-justice-on-demand/` (128 words),
   `/about-justice-on-demand/` (278), `/bicycle-accident-lawyer/` (290).
   Either expand or 301 the first two into `/contact-us/` & `/about-us/`.
2. **Near-duplicate intent pairs** kept live per the export:
   about-us ↔ about-justice-on-demand, contact-us ↔ contact-justice-on-demand,
   car-accidents ↔ car-accidents-lawyer ↔ arizona-car-accident-lawyer-free-
   consultation. If the "-justice-on-demand" variants aren't ad landers,
   consolidating with 301s would concentrate authority.
3. **Yoast focus keywords** on utility pages are generic ("contact us",
   "blog") — harmless; ignore.
4. `/gilbert-personal-injury-attorney/` opener mentions the East Valley —
   reviewed, correct usage (false positive).

## Legacy-URL redirects (old live site → new build)

The old live site used category-prefixed post permalinks; the new content
moved those 14 posts to root paths, and 6 `/category/*` archives are gone.
Verified against the old sitemaps (51 URLs): **all 51 now resolve** — 31 map
1:1, 20 redirect.

Shipped three ways (pick per host):
- static stub pages with instant meta-refresh + canonical (work anywhere)
- `dist/_redirects` — Netlify/Cloudflare Pages
- `dist/redirects.htaccess` — Apache / WP Engine redirect rules

When the site returns to WordPress, enter these as proper 301s (Redirection
plugin or WP Engine rules) and delete the stubs.

## Analytics (config-gated)

`content/site.json` → `gtmId` is empty, so no tracking code renders. Set it to
the firm's GTM container ID and rebuild to enable. The site already pushes
`call_click` (every tel: tap, with placement) and `lead_form_submit` events to
`dataLayer` for conversion tracking.
