import { esc, stripTags } from "./util.mjs";

/** Resolve Yoast title templates like "%%title%% | Call Now" or fall back. */
export function resolveTitle(page, site) {
  let t = page.seo_title || "";
  if (t.includes("%%")) {
    t = t
      .replaceAll("%%title%%", page.title)
      .replaceAll("%%page%%", "")
      .replaceAll("%%sep%%", "-")
      .replaceAll("%%sitename%%", site.name)
      .replace(/\s+/g, " ")
      .trim();
  }
  if (!t) t = `${page.title} | ${site.name}`;
  // Keep brand present without blowing past ~60 chars when possible.
  if (!t.toLowerCase().includes("justice") && t.length <= 40) t = `${t} | ${site.name}`;
  return t;
}

export function metaDescription(page, site, bodyText = "") {
  if (page.seo_desc) {
    return page.seo_desc
      .replaceAll("%%title%%", page.title)
      .replaceAll("%%page%%", "")
      .replaceAll("%%sep%%", "-")
      .replaceAll("%%sitename%%", site.name)
      .replace(/\s+/g, " ")
      .trim();
  }
  const text = stripTags(bodyText).slice(0, 300);
  const cut = text.slice(0, 155);
  return cut.slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : 155).trim();
}

export function canonical(site, path) {
  return site.domain + path;
}

export function headMeta({ site, page, title, desc, ogImage, ogType = "website" }) {
  const url = canonical(site, page.path);
  const img = ogImage || `${site.domain}/assets/img/og-default.jpg`;
  return `
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${esc(url)}">
  <meta property="og:site_name" content="${esc(site.name)}">
  <meta property="og:type" content="${ogType}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${esc(url)}">
  <meta property="og:image" content="${esc(img)}">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="${esc(img)}">`;
}

function office2schema(o, site) {
  return {
    "@type": "Attorney",
    "@id": `${site.domain}${o.path}#office`,
    name: o.name,
    image: `${site.domain}/assets/img/og-default.jpg`,
    url: site.domain + o.path,
    telephone: `+1-${site.phone}`,
    email: site.email,
    priceRange: "Free consultation — contingency fee",
    address: {
      "@type": "PostalAddress",
      streetAddress: o.street,
      addressLocality: o.locality,
      addressRegion: o.region,
      postalCode: o.zip,
      addressCountry: "US",
    },
    geo: { "@type": "GeoCoordinates", latitude: o.geo.lat, longitude: o.geo.lng },
    hasMap: o.mapsUrl,
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
      opens: "00:00",
      closes: "23:59",
    },
    areaServed: site.serviceAreas.map((c) => ({ "@type": "City", name: `${c}, AZ` })),
  };
}

/** Sitewide organization / legal service schema. */
export function orgSchema(site) {
  const primary = site.offices.find((o) => o.primary) || site.offices[0];
  return {
    "@context": "https://schema.org",
    "@type": ["Attorney", "LegalService"],
    "@id": `${site.domain}/#organization`,
    name: site.name,
    slogan: site.tagline,
    url: `${site.domain}/`,
    logo: `${site.domain}/assets/img/favicon-300.png`,
    image: `${site.domain}/assets/img/og-default.jpg`,
    telephone: `+1-${site.phone}`,
    email: site.email,
    priceRange: "Free consultation — contingency fee",
    address: {
      "@type": "PostalAddress",
      streetAddress: primary.street,
      addressLocality: primary.locality,
      addressRegion: primary.region,
      postalCode: primary.zip,
      addressCountry: "US",
    },
    geo: { "@type": "GeoCoordinates", latitude: primary.geo.lat, longitude: primary.geo.lng },
    openingHours: "Mo-Su 00:00-24:00",
    areaServed: site.serviceAreas.map((c) => ({ "@type": "City", name: `${c}, AZ` })),
    founder: {
      "@type": "Person",
      name: site.attorney.name,
      jobTitle: site.attorney.title,
      alumniOf: ["Brigham Young University", "Arizona State University"],
    },
    knowsAbout: [
      "Personal injury law", "Car accidents", "Truck accidents", "Motorcycle accidents",
      "Slip and fall accidents", "Wrongful death", "Insurance bad faith",
    ],
    // Citation consolidation: ties the website entity to the firm's claimed
    // Google Business Profiles and Yelp listing.
    ...(site.socials?.length ? { sameAs: site.socials.map((s) => s.url) } : {}),
    subOrganization: site.offices.filter((o) => !o.primary).map((o) => office2schema(o, site)),
  };
}

export function localBusinessSchema(site, office) {
  return { "@context": "https://schema.org", ...office2schema(office, site), parentOrganization: { "@id": `${site.domain}/#organization` } };
}

export function breadcrumbSchema(site, trail) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.label,
      item: site.domain + t.path,
    })),
  };
}

export function articleSchema(site, page, desc, image) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: page.h1,
    description: desc,
    image: image || `${site.domain}/assets/img/og-default.jpg`,
    datePublished: page.date,
    dateModified: page.modified || page.date,
    mainEntityOfPage: site.domain + page.path,
    author: { "@type": "Organization", name: site.name, url: `${site.domain}/` },
    publisher: {
      "@type": "Organization",
      name: site.name,
      logo: { "@type": "ImageObject", url: `${site.domain}/assets/img/favicon-300.png` },
    },
  };
}

export function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function webPageSchema(site, page, title, desc) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${site.domain}${page.path}#webpage`,
    url: site.domain + page.path,
    name: title,
    description: desc,
    inLanguage: "en-US",
    isPartOf: { "@id": `${site.domain}/#website` },
    about: { "@id": `${site.domain}/#organization` },
    ...(page.date ? { datePublished: page.date } : {}),
    ...(page.modified ? { dateModified: page.modified } : {}),
  };
}

export function websiteSchema(site) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.domain}/#website`,
    url: `${site.domain}/`,
    name: site.name,
    publisher: { "@id": `${site.domain}/#organization` },
    inLanguage: "en-US",
  };
}

export function ldTag(obj) {
  return `<script type="application/ld+json">${JSON.stringify(obj)}</script>`;
}
