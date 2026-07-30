#!/usr/bin/env python3
"""Import content from a WordPress WXR export into content/.

Usage: python3 tools/import-wp.py path/to/export.xml

Generates:
  content/pages.json          manifest of every published page/post
  content/pages/<slug>.html   cleaned body HTML per page
  content/posts/<slug>.html   cleaned body HTML per post
  content/images.txt          list of referenced upload images (one URL per line)

Cleaning applied to bodies:
  - strips Google-Docs-paste span wrappers (font-weight: 400 etc.)
  - strips Gutenberg block comments
  - rewrites absolute links on the staging/production domains to root-relative
  - extracts the leading <h1> into the manifest (templates render it)
  - rewrites image srcs to /assets/img/uploads/<filename>
"""
import html
import json
import os
import re
import sys
from urllib.parse import urlparse, unquote

DOMAINS = (
    "https://justice3stg.wpenginepowered.com",
    "http://justice3stg.wpenginepowered.com",
    "https://justiceondemand.com",
    "https://www.justiceondemand.com",
    "http://justiceondemand.com",
    "http://www.justiceondemand.com",
)


def tag(item, name):
    m = re.search(rf"<{name}>(?:<!\[CDATA\[)?(.*?)(?:\]\]>)?</{name}>", item, re.DOTALL)
    return html.unescape(m.group(1).strip()) if m else ""


def postmeta(item):
    metas = {}
    for mm in re.finditer(
        r"<wp:postmeta>\s*<wp:meta_key><!\[CDATA\[(.*?)\]\]></wp:meta_key>\s*"
        r"<wp:meta_value><!\[CDATA\[(.*?)\]\]></wp:meta_value>\s*</wp:postmeta>",
        item,
        re.DOTALL,
    ):
        metas[mm.group(1)] = mm.group(2)
    return metas


def clean_body(body, images):
    # Gutenberg comments
    body = re.sub(r"<!--\s*/?wp:[^>]*-->", "", body)
    # Google Docs span wrappers — unwrap spans that only carry font-weight/style noise
    for _ in range(6):
        new = re.sub(
            r'<span style="font-weight:\s*400;?">(.*?)</span>', r"\1", body, flags=re.DOTALL
        )
        if new == body:
            break
        body = new
    body = re.sub(r'<span style="[^"]*">(\s*)</span>', r"\1", body)
    # b tags that Google Docs uses for bold-normal
    body = re.sub(r'<b style="font-weight:\s*normal;?">(.*?)</b>', r"\1", body, flags=re.DOTALL)
    # domain-relative links
    for d in DOMAINS:
        body = body.replace(f'href="{d}/', 'href="/').replace(f'href="{d}"', 'href="/"')
    # images: rewrite to local uploads dir, remember originals
    def img_src(m):
        url = m.group(1)
        images.add(url)
        fname = unquote(urlparse(url).path.rsplit("/", 1)[-1])
        return f'src="/assets/img/uploads/{fname}"'

    body = re.sub(r'src="(https?://justice3stg\.wpenginepowered\.com/wp-content/uploads/[^"]+)"', img_src, body)
    body = re.sub(r'\s(?:srcset|sizes)="[^"]*"', "", body)  # regenerate responsive variants ourselves
    # tidy whitespace entities
    body = body.replace(" ", " ").replace("&nbsp;", " ")
    return body.strip()


def classify(path, ptype):
    if ptype == "post":
        return "post"
    p = path.strip("/")
    if p == "":
        return "home"
    if p == "blog":
        return "blog"
    special = {
        "about-us": "about",
        "contact-us": "contact",
        "practice-areas": "practice-index",
        "locations": "locations-index",
        "privacy-policy": "legal",
        "terms-of-service": "legal",
        "thank-you": "thank-you",
        "why-choose-jod": "why",
    }
    if p in special:
        return special[p]
    if p.startswith("locations/"):
        return "location-detail"
    parts = p.split("/")
    phoenix_hubs = {
        "phoenix-car-accident-attorney",
        "phoenix-truck-accident-attorney",
        "phoenix-motorcycle-accident-attorney",
        "phoenix-rideshare-accident-attorney",
        "phoenix-slip-and-fall-accident-attorney",
    }
    if parts[0] in phoenix_hubs:
        return "practice-hub" if len(parts) == 1 else "practice-sub"
    if parts[0].endswith("-personal-injury-attorney"):
        return "city-hub" if len(parts) == 1 else "city-service"
    practice_roots = {
        "car-accidents", "truck-accidents", "motorcycle-accidents",
        "slip-and-fall-accidents", "pedestrian-accident", "dui-accidents",
        "traumatic-brain-injury-lawyer", "concussion-personal-injury-lawyer",
        "wrongful-death-lawyer", "hit-and-run-lawyer", "scooter-accident-lawyer",
        "atv-accident-lawyer", "boating-accident-lawyer", "bicycle-accident-lawyer",
        "dog-bite-attorney", "neck-and-back-injury-lawyer", "insurance-bad-faith-lawyer",
    }
    if p in practice_roots:
        return "practice"
    return "landing"


def main():
    xml_path = sys.argv[1]
    with open(xml_path, "r", encoding="utf-8", errors="replace") as f:
        content = f.read()

    os.makedirs("content/pages", exist_ok=True)
    os.makedirs("content/posts", exist_ok=True)

    items = re.findall(r"<item>(.*?)</item>", content, re.DOTALL)
    manifest = []
    images = set()

    for it in items:
        ptype = tag(it, "wp:post_type")
        status = tag(it, "wp:status")
        if ptype not in ("page", "post") or status != "publish":
            continue
        link = tag(it, "link")
        path = urlparse(link).path or "/"
        if not path.endswith("/"):
            path += "/"
        slug = tag(it, "wp:post_name") or tag(it, "wp:post_id")
        m = re.search(r"<content:encoded><!\[CDATA\[(.*?)\]\]></content:encoded>", it, re.DOTALL)
        body = m.group(1) if m else ""
        body = clean_body(body, images)

        h1 = ""
        hm = re.search(r"<h1[^>]*>(.*?)</h1>", body, re.DOTALL)
        if hm:
            h1 = re.sub(r"<[^>]+>", "", hm.group(1)).strip()
            body = body.replace(hm.group(0), "", 1).strip()

        metas = postmeta(it)
        cats = re.findall(r'<category domain="category" nicename="([^"]+)"', it)

        entry = {
            "path": path,
            "slug": slug,
            "type": ptype,
            "template": classify(path, ptype),
            "title": tag(it, "title"),
            "h1": h1 or tag(it, "title"),
            "seo_title": html.unescape(metas.get("_yoast_wpseo_title", "")),
            "seo_desc": html.unescape(metas.get("_yoast_wpseo_metadesc", "")),
            "focus_kw": html.unescape(metas.get("_yoast_wpseo_focuskw", "")),
            "date": tag(it, "wp:post_date")[:10],
            "modified": tag(it, "wp:post_modified")[:10],
            "categories": cats,
        }
        d = "pages" if ptype == "page" else "posts"
        fname = f"content/{d}/{slug}.html"
        with open(fname, "w") as f:
            f.write(body + "\n")
        entry["body"] = f"{d}/{slug}.html"
        manifest.append(entry)

    manifest.sort(key=lambda e: e["path"])
    with open("content/pages.json", "w") as f:
        json.dump(manifest, f, indent=1, ensure_ascii=False)
    with open("content/images.txt", "w") as f:
        f.write("\n".join(sorted(images)) + "\n")

    print(f"{len(manifest)} items -> content/ ; {len(images)} images referenced")
    from collections import Counter

    print(Counter(e["template"] for e in manifest))


if __name__ == "__main__":
    main()
