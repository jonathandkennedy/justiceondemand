# Local SEO — NAP Consistency Audit (July 2026)

Name / Address / Phone consistency between the website content (WordPress
export, July 30 2026) and Google Business Profiles (checked July 2026).
Consistent NAP across the site and Google is a primary local ranking factor;
the mismatches below should be resolved by the client before or shortly after
launch.

## Confirmed consistent

| Field | Value | Everywhere |
| --- | --- | --- |
| Business name | Justice On Demand | ✔ site, all GBP listings |
| Phone | (480) 934-0676 | ✔ site, all GBP listings |
| Hours | Open 24 hours | ✔ all GBP listings; now shown sitewide |
| Category | Personal injury attorney | ✔ |
| Queen Creek address | 24871 S. Ellsworth Rd. Suite 100-432, Queen Creek, AZ 85142 | ✔ site + GBP (5.0★, 31 reviews) |

## Corrected: the firm has FOUR offices, not three

Client confirmation (July 31, 2026) plus Google Business Profile screenshots
resolved two findings I had recorded incorrectly in the first pass:

1. **The Mesa "address conflict" was not a conflict — there are two Mesa
   offices.** Both are live, claimed, and 5.0-rated:
   - **1148 W. Baseline Rd., Mesa AZ 85210** (west Mesa) — 13 reviews
   - **10207 E. Hampton Ave. Ste 201, Mesa AZ 85209** (east Mesa) — 4 reviews

   The site previously had only the Hampton Ave page. A page for the Baseline
   Rd office has been added at
   `/locations/justice-on-demand-mesa-baseline-az-location/` with its own
   LocalBusiness schema, so each office is separately indexable.

2. **Gilbert DOES have a Google Business Profile** — 1525 S. Higley Rd. Ste
   104, Gilbert AZ 85296, 5.0 across 15 reviews, with photos and owner
   responses. My earlier "no Gilbert GBP" conclusion came from local-pack API
   searches that didn't surface it; the knowledge panel confirms it exists.
   Gilbert is correctly the primary office in the site's organization schema.

### Verified NAP (all four offices)

| Office | Address | Google rating | Reviews |
| --- | --- | ---: | ---: |
| Gilbert (HQ) | 1525 S. Higley Rd. Ste 104, Gilbert, AZ 85296 | 5.0 | 15 |
| Queen Creek | 24871 S. Ellsworth Rd. Ste 100-432, Queen Creek, AZ 85142 | 5.0 | 31 |
| Mesa — Baseline | 1148 W. Baseline Rd., Mesa, AZ 85210 | 5.0 | 13 |
| Mesa — Hampton | 10207 E. Hampton Ave. Ste 201, Mesa, AZ 85209 | 5.0 | 4 |

Shared across all four: phone **(480) 934-0676**, hours **open 24 hours**,
category **Personal injury attorney**. Site total: **63 Google reviews at 5.0**.

### Still open

1. **A fifth claimed Google listing exists in Chandler** — 3930 S. Alma School
   Rd. Ste 5a, Chandler AZ 85248 (5.0, 6 reviews, claimed, last updated June
   2026). The client lists only four offices, so this listing is either a
   closed location or one that was overlooked. Confirm: if the office is
   closed, mark it closed in Google rather than deleting it (deleting loses the
   6 reviews); if it is active, it needs a location page like the others.
2. **Yelp rating/review count for the Gilbert listing** is not yet recorded —
   Yelp blocks automated reads. Fill in from the live listing.
3. **Mesa/Hampton geo coordinates are approximate** (33.3936, -111.6367),
   derived from the street address rather than the listing. Worth confirming
   against the GBP so the map pin and schema are exact.

## Data sources

- WordPress export 2026-07-30 (site content of record).
- Client confirmation of the four active offices, 2026-07-31, with Google
  knowledge-panel and local-pack screenshots.
- Google Business listings via local search API, July 2026:
  - Queen Creek: cid 14816662524030698499
  - Mesa (Baseline Rd): cid 4286590709018090136
  - Chandler: cid 20037480404293326 (see "Still open")
  - Gilbert: knowledge panel kgmid /g/11y4bq__th

## How the built site handles it today

- One location page per office, each with its own LocalBusiness schema, map
  embed, and address — Gilbert, Queen Creek, Mesa/Baseline, Mesa/Hampton.
- Organization schema uses Gilbert as the primary office and the other three as
  sub-organizations.
- Sitewide social proof cites **5.0 across 63 Google reviews** — the verified
  sum of the four profiles (31 + 15 + 13 + 4).

## Review profiles linked from the site

| Network | Listing | Rating | Reviews |
| --- | --- | ---: | ---: |
| Google | Queen Creek office | 5.0 | 31 |
| Google | Gilbert office | 5.0 | 15 |
| Google | Mesa office (Baseline Rd) | 5.0 | 13 |
| Google | Mesa office (Hampton Ave) | 5.0 | 4 |
| Yelp | Gilbert | — | — (blocked from automated read; fill in from the listing) |
| Queen Creek Chamber of Commerce | Member profile | — | — |

All are linked from the footer, from the reviews section ("See every
review"), and declared in the organization schema's `sameAs` — which ties the
website entity to the firm's claimed listings and helps Google consolidate the
brand across citations.

**Not marked up as `aggregateRating`.** Google's review-snippet policy
disallows marking up ratings a business collected about itself on third-party
sites. The 5.0/63-review figure appears as visible social proof with links to
the sources, which is compliant; adding the schema property would risk a manual
action.

## Testimonials

`content/reviews.json` → `testimonials` holds six real reviews from the Gilbert
Google profile, quoted verbatim and supplied by the client. Three were
truncated by Google's "More" link: those keep only the visible text, end in an
ellipsis, carry `truncated: true`, and link out with "Read full review on
Google" — no review text is invented. Paste the full text to replace them.

Yelp review text is still outstanding (Yelp blocks automated reads); it needs
either a manual paste or a Yelp Fusion API key.

## Chamber of Commerce citation

The Queen Creek Chamber of Commerce membership badge on the homepage links to
the firm's member profile at
<https://queencreekchamber.com/business-profiles/justice-on-demand/> (verified
200 OK) and is included in the organization schema's `sameAs`. Chamber
directories are high-trust local citations, so the reciprocal link is worth
keeping accurate — confirm the NAP shown on that profile matches the site's
Gilbert HQ record.
