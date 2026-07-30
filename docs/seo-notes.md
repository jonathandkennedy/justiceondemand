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
