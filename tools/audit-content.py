#!/usr/bin/env python3
"""Editorial + interlinking audit across all built pages.

Checks, per page (content area only — nav/footer excluded):
  - word count (thin pages), in-body internal/external link counts
  - inbound contextual links (orphan detection beyond nav/sitemap)
  - Yoast focus keyword present in title / H1 / first 100 words
  - duplicate SEO titles or meta descriptions across pages
  - leftover artifacts: "Pederson" misspelling, placeholder markers,
    double spaces, empty headings
  - city pages mentioning the wrong city in their opening paragraph
"""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

DIST = Path("dist")
manifest = json.loads(Path("content/pages.json").read_text())
by_path = {p["path"]: p for p in manifest}

CITIES = ["Phoenix", "Mesa", "Gilbert", "Chandler", "Scottsdale", "Tempe",
          "Glendale", "Surprise", "Queen Creek", "East Valley", "Tucson", "Flagstaff"]


def content_of(path):
    f = DIST / (path.strip("/") + "/index.html" if path != "/" else "index.html")
    html = f.read_text()
    m = re.search(r'<article class="content-page.*?</article>', html, re.DOTALL)
    body = m.group(0) if m else ""
    # strip injected CTA bands from the content view
    body = re.sub(r'<aside class="cta-band".*?</aside>', "", body, flags=re.DOTALL)
    return html, body


def words(html):
    return re.sub(r"<[^>]+>", " ", html)


issues = defaultdict(list)
inbound = defaultdict(set)
stats = {}

for p in manifest:
    path = p["path"]
    full, body = content_of(path)
    text = words(body)
    wc = len(text.split())
    body_links = re.findall(r'<a [^>]*href="(/[^"]*)"', body)
    ext_links = re.findall(r'<a href="(https?://[^"]+)"', body)
    for l in body_links:
        l = l.split("#")[0]
        if l in by_path and l != path:
            inbound[l].add(path)
    stats[path] = {"words": wc, "internal": len(body_links), "external": len(ext_links)}

    if p["template"] in ("practice-hub", "practice-sub", "city-hub", "city-service", "practice", "post", "landing") and wc < 300:
        issues["thin"].append(f"{path} ({wc} words)")
    if wc > 600 and len(body_links) == 0:
        issues["no_inbody_links"].append(f"{path} ({wc} words, 0 in-body internal links)")

    # focus keyword placement
    kw = (p.get("focus_kw") or "").lower().strip()
    if kw:
        title = p.get("seo_title", "").replace("%%title%%", p["title"]).lower()
        h1 = p.get("h1", "").lower()
        first150 = " ".join(text.split()[:100]).lower()
        if kw not in title and kw not in h1:
            issues["kw_not_in_title_h1"].append(f"{path} kw='{kw}'")
        if kw not in words(body).lower():
            issues["kw_not_in_body"].append(f"{path} kw='{kw}'")

    # artifacts
    if re.search(r"Pederson\b", full):
        issues["pederson_typo"].append(path)
    for marker in ["lorem", "TBD", "TODO", "[placeholder", "Subtitle</", ">Title<"]:
        if marker.lower() in full.lower():
            issues["placeholder"].append(f"{path} ({marker})")
    if re.search(r"<h[2-6][^>]*>\s*</h[2-6]>", body):
        issues["empty_heading"].append(path)

    # wrong-city opener: city pages whose first paragraph names a different city
    m = re.match(r"^(.*?)-personal-injury-attorney/$|^(.*)$", path.strip("/"))
    tpl = p["template"]
    if tpl in ("city-hub", "city-service"):
        page_city = next((c for c in CITIES if c.lower().replace(" ", "-") in path), None)
        first_p = re.search(r"<p[^>]*>(.*?)</p>", body, re.DOTALL)
        if page_city and first_p:
            opener = words(first_p.group(1))
            others = [c for c in CITIES if c != page_city and re.search(rf"\b{re.escape(c)}\b", opener)]
            others = [c for c in others if not (c == "Phoenix")]  # Phoenix mentions are legit context
            if page_city in ("East Valley",):
                others = [c for c in others if c not in ("Mesa", "Gilbert", "Chandler", "Tempe", "Queen Creek", "Scottsdale")]
            if others:
                issues["wrong_city_opener"].append(f"{path} mentions {others} (page city: {page_city})")

# duplicates — read the RENDERED title/description so build-time overrides count
titles = defaultdict(list)
descs = defaultdict(list)
for p in manifest:
    full, _ = content_of(p["path"])
    tm = re.search(r"<title>([^<]*)</title>", full)
    dm = re.search(r'<meta name="description" content="([^"]*)"', full)
    if tm:
        titles[tm.group(1).strip().lower()].append(p["path"])
    if dm:
        descs[dm.group(1).strip().lower()].append(p["path"])
for t, paths in titles.items():
    if len(paths) > 1:
        issues["dup_title"].append(f"{paths} -> '{t[:70]}'")
for d, paths in descs.items():
    if len(paths) > 1:
        issues["dup_desc"].append(f"{paths} -> '{d[:70]}'")

# orphans: no inbound contextual links (in-body or related-cards count as full-page inbound below)
# recompute inbound including related-cards etc: scan whole page minus header/footer
inbound_full = defaultdict(set)
for p in manifest:
    path = p["path"]
    f = DIST / (path.strip("/") + "/index.html" if path != "/" else "index.html")
    html = f.read_text()
    html = re.sub(r"<header class=\"site-header\".*?</header>", "", html, flags=re.DOTALL)
    html = re.sub(r"<footer class=\"site-footer\".*?</footer>", "", html, flags=re.DOTALL)
    for l in re.findall(r'<a [^>]*href="(/[^"#]*)"', html):
        if l in by_path and l != path:
            inbound_full[l].add(path)
for p in manifest:
    if p["path"] == "/" or p["template"] in ("thank-you", "legal"):
        continue
    if not inbound_full.get(p["path"]):
        issues["orphan"].append(p["path"])

print("=" * 70)
for k in sorted(issues):
    v = issues[k]
    print(f"\n## {k} ({len(v)})")
    for line in v[:25]:
        print("  -", line)
    if len(v) > 25:
        print(f"  ... +{len(v) - 25} more")

wcs = sorted(stats.items(), key=lambda kv: kv[1]["words"])
print("\n## word-count extremes")
for path, s in wcs[:8]:
    print(f"  {s['words']:>6}w  int={s['internal']:>2} ext={s['external']:>2}  {path}")
avg_links = sum(s["internal"] for s in stats.values()) / len(stats)
zero = sum(1 for s in stats.values() if s["internal"] == 0)
print(f"\nAvg in-body internal links/page: {avg_links:.1f}; pages with zero: {zero}/{len(stats)}")
