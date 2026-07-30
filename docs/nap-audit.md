# Local SEO — NAP Consistency Audit (July 2026)

Name / Address / Phone consistency between the website content (WordPress
export, July 30 2026) and Google Business Profiles (checked July 2026).
Consistent NAP across the site and Google is a primary local ranking factor;
the mismatches below should be resolved by the client before or shortly after
launch.

## Confirmed consistent

| Field | Value | Everywhere |
| --- | --- | --- |
| Business name | Justice On Demand | ✔ site, GBP ×3 |
| Phone | (480) 934-0676 | ✔ site, all 3 GBP listings |
| Hours | Open 24 hours | ✔ GBP ×3; now shown sitewide |
| Category | Personal injury attorney | ✔ |
| Queen Creek address | 24871 S. Ellsworth Rd. Suite 100-432, Queen Creek, AZ 85142 | ✔ site + GBP (5.0★, 31 reviews) |

## Discrepancies to resolve

1. **Mesa office address conflict.**
   - Site (Mesa location page, newest content): **10207 E. Hampton Avenue
     Suite 201, Mesa AZ 85209** ("near Crismon and US 60") — used on the built
     site.
   - Google Business Profile (updated 2026-07-12): **1148 W Baseline Rd, Mesa,
     AZ 85210** (5.0★, 13 reviews).
   - The site's own Gilbert page also lists "1148 W. Baseline Rd., Mesa" in its
     office list — the export is internally inconsistent.
   - **Action:** confirm which Mesa address is current. If the office moved to
     Hampton Ave, update the GBP listing; otherwise update the Mesa location
     page (`content/pages/justice-on-demand-mesa-az-location.html`,
     `content/site.json`).

2. **Chandler GBP has no matching site page.**
   - GBP: 3930 S Alma School Rd Ste 5a, Chandler, AZ 85248 (5.0★, 6 reviews,
     claimed).
   - The site has a Chandler *service-area* page
     (`/chandler-personal-injury-attorney/`) but no Chandler *office/location*
     page under `/locations/`.
   - **Action:** if the Chandler office is active, add a location page (and
     link it from the GBP website field). If not, retire the GBP listing.

3. **Gilbert HQ (1525 S. Higley Rd. Suite 104) has no GBP listing** in the
   local pack data we pulled. If Gilbert is the primary office (old site + new
   content both say so), a claimed, review-active Gilbert listing is the
   single highest-impact local SEO item available.

## Data sources

- WordPress export 2026-07-30 (site content of record).
- Google Business listings via local search API, July 2026:
  - Queen Creek: cid 14816662524030698499
  - Mesa (Baseline Rd): cid 4286590709018090136
  - Chandler: cid 20037480404293326

## How the built site handles it today

- Each location page shows its own exported address.
- Organization schema uses Gilbert as primary office with Mesa/Queen Creek as
  sub-organizations; per-office LocalBusiness schema on each location page.
- Review counts/ratings cited sitewide (5.0★ across 50 Google reviews) come
  from the three claimed GBP listings above.
