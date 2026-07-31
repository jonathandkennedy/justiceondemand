import { esc } from "./util.mjs";

const chevron = `<span class="site-header__nav-chevron" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M2.5 4.25L6 7.75L9.5 4.25" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;

const star = `<svg class="icon-star" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.47 5.36 5.86.62-4.37 3.96 1.2 5.77L10 14.3l-5.16 2.91 1.2-5.77L1.67 7.48l5.86-.62L10 1.5z" fill="currentColor"/></svg>`;

const phoneIcon = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.08 4.18 2 2 0 0 1 4.06 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.68 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.2a2 2 0 0 1 2.11-.45c.91.32 1.85.55 2.81.68A2 2 0 0 1 22 16.92z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

export const chevronDivider = `<svg viewBox="0 0 1920 300" preserveAspectRatio="none" role="presentation">
  <path class="hero-home__chevron-fill" d="M0 13 L960 286 L1920 13 V300 H0 Z" />
  <path class="hero-home__chevron-outline" d="M0 13 L960 286 L1920 13" />
  <path class="hero-home__chevron-accent hero-home__chevron-accent--outer" d="M0 5 L960 278 L1920 5" />
  <path class="hero-home__chevron-accent" d="M0 27 L960 300 L1920 27" />
</svg>`;

/* ---------------------------------------------------------------- header */

function dropdown(id, label, overviewPath, overviewImg, items, twoLevel) {
  const list = items
    .map((it) => {
      if (twoLevel && it.children) {
        const subs = it.children
          .map(
            (c) =>
              `<li class="site-header__dropdown-sub-item"><a href="${c.path}" class="site-header__dropdown-sub-link"><span class="site-header__dropdown-sub-label">${esc(c.label)}</span></a></li>`
          )
          .join("");
        return `<li class="site-header__dropdown-item has-submenu"><div class="site-header__dropdown-card"><a href="${it.path}" class="site-header__dropdown-parent-link"><span class="site-header__dropdown-label">${esc(it.label)}</span></a><ul class="site-header__dropdown-sub-list">${subs}</ul></div></li>`;
      }
      return `<li class="site-header__dropdown-item"><div class="site-header__dropdown-card"><a href="${it.path}" class="site-header__dropdown-parent-link"><span class="site-header__dropdown-label">${esc(it.label)}</span></a></div></li>`;
    })
    .join("");
  return `<div id="${id}" class="site-header__dropdown" data-dropdown-id="${id}" role="region" aria-label="${esc(label)}" hidden><div class="site-header__dropdown-panel"><div class="site-header__dropdown-intro"><figure class="site-header__dropdown-media"><img src="${overviewImg}" alt="${esc(label)}" class="site-header__dropdown-image" loading="lazy" decoding="async" width="512" height="288"></figure><a href="${overviewPath}" class="site-header__dropdown-overview">View all ${esc(label.toLowerCase())}</a></div><ul class="site-header__dropdown-list">${list}</ul></div></div>`;
}

export function header(site, page) {
  const active = (p) => (page.path === p ? " is-active" : "");
  return `<header class="site-header">
  <div class="site-header__shell">
    <div class="site-header__inner">
      <a href="/" class="site-header__logo" aria-label="${esc(site.name)} — Home">
        <img class="site-header__logo-img" src="/assets/img/logo-white.png" alt="${esc(site.name)} — personal injury attorneys" width="400" height="160">
      </a>
      <nav class="site-header__nav" aria-label="Main navigation">
        <ul class="site-header__nav-list">
          <li class="site-header__nav-item${active("/")}"><a href="/" class="site-header__nav-link"><span>Home</span></a></li>
          <li class="site-header__nav-item has-dropdown" data-dropdown-id="header-dropdown-1"><a href="/practice-areas/" class="site-header__nav-link" aria-haspopup="true" aria-expanded="false" aria-controls="header-dropdown-1"><span>Practice Areas</span>${chevron}</a></li>
          <li class="site-header__nav-item has-dropdown" data-dropdown-id="header-dropdown-2"><a href="/locations/" class="site-header__nav-link" aria-haspopup="true" aria-expanded="false" aria-controls="header-dropdown-2"><span>Locations</span>${chevron}</a></li>
          <li class="site-header__nav-item${active("/about-us/")}"><a href="/about-us/" class="site-header__nav-link"><span>About Us</span></a></li>
          <li class="site-header__nav-item${active("/blog/")}"><a href="/blog/" class="site-header__nav-link"><span>Blog</span></a></li>
          <li class="site-header__nav-item${active("/contact-us/")}"><a href="/contact-us/" class="site-header__nav-link"><span>Contact Us</span></a></li>
        </ul>
      </nav>
      <div class="site-header__actions">
        <a href="${site.phoneHref}" class="site-header__phone" aria-label="Call ${esc(site.name)} at ${esc(site.phoneDisplay)}">${phoneIcon}<span>${esc(site.phoneDisplay)}</span></a>
        <a href="/contact-us/" class="site-header__cta"><span>Free Consultation</span></a>
        <button class="site-header__menu-button js-hamburger" type="button" aria-label="Open menu" aria-expanded="false">
          <span class="site-header__menu-button-icon" aria-hidden="true"><span class="site-header__menu-button-line"></span><span class="site-header__menu-button-line"></span></span>
          <span class="site-header__menu-button-label">Menu</span>
        </button>
      </div>
    </div>
    <div class="site-header__dropdown-stack" hidden>
      ${dropdown("header-dropdown-1", "Practice Areas", "/practice-areas/", "/assets/img/practice-areas-justice-on-demand.jpg", site.practiceNav, true)}
      ${dropdown("header-dropdown-2", "Locations", "/locations/", "/assets/img/locations-justice-on-demand.jpg", site.cityNav, false)}
    </div>
  </div>
</header>`;
}

/* ---------------------------------------------------------------- footer */

export function footer(site, page) {
  const year = new Date().getFullYear();
  const col = (title, links) =>
    `<div class="footer__column"><h2 class="footer__column-title">${title}</h2><nav class="footer__links" aria-label="${title} links">${links
      .map((l) => `<a href="${l.path}" class="footer__link">${esc(l.label)}</a>`)
      .join("")}</nav></div>`;

  const practices = [
    { label: "Car Accidents", path: "/phoenix-car-accident-attorney/" },
    { label: "Truck Accidents", path: "/phoenix-truck-accident-attorney/" },
    { label: "Motorcycle Accidents", path: "/phoenix-motorcycle-accident-attorney/" },
    { label: "Rideshare Accidents", path: "/phoenix-rideshare-accident-attorney/" },
    { label: "Slip and Fall Accidents", path: "/phoenix-slip-and-fall-accident-attorney/" },
    { label: "Wrongful Death", path: "/wrongful-death-lawyer/" },
    { label: "All Practice Areas", path: "/practice-areas/" },
  ];
  const locations = [
    { label: "Phoenix", path: "/personal-injury-attorney-for-phoenix-az/" },
    { label: "Mesa", path: "/mesa-personal-injury-attorney/" },
    { label: "Gilbert", path: "/gilbert-personal-injury-attorney/" },
    { label: "Chandler", path: "/chandler-personal-injury-attorney/" },
    { label: "Scottsdale", path: "/scottsdale-personal-injury-attorney/" },
    { label: "Tempe", path: "/tempe-personal-injury-attorney/" },
    { label: "All Locations", path: "/locations/" },
  ];
  const firm = [
    { label: "About Us", path: "/about-us/" },
    { label: "Why Choose Justice On Demand", path: "/why-choose-jod/" },
    { label: "Blog", path: "/blog/" },
    { label: "Contact Us", path: "/contact-us/" },
    { label: "Privacy Policy", path: "/privacy-policy/" },
    { label: "Terms of Service", path: "/terms-of-service/" },
  ];

  const offices = site.offices
    .map(
      (o) => `<a class="footer__contact-link" href="${o.path}"><strong>${esc(o.city)}:</strong> ${esc(o.street)}, ${esc(o.locality)}, ${esc(o.region)} ${esc(o.zip)}</a>`
    )
    .join("");

  return `<footer class="site-footer">
  <section class="footer__cta-band" id="free-consultation">
    <div class="footer__cta-band-inner">
      <div class="footer__cta-copy">
        <span class="footer__eyebrow">Free Consultation</span>
        <h2 class="footer__cta-title">Get Justice On Demand.</h2>
        <p class="footer__cta-text">Tell us what happened. An attorney — not a call center — will review your case for free. No upfront costs, and we don't get paid until you get paid.</p>
        <a href="${site.phoneHref}" class="footer__phone-link" aria-label="Call ${esc(site.phoneDisplay)}">${phoneIcon}<span>${esc(site.phoneDisplay)}</span></a>
        <p class="footer__hours">${esc(site.hours)}</p>
      </div>
      <div class="footer__contact-form footer__contact-form--panel">
        ${consultForm(site, "footer")}
      </div>
    </div>
  </section>
  <section class="footer__main">
    <div class="footer__main-inner">
      <div class="footer__brand">
        <a href="/" class="footer__brand-mark footer__brand-mark--wide" aria-label="${esc(site.name)} — Home">
          <img src="/assets/img/logo-white.png" alt="${esc(site.name)} logo" width="160" height="64" loading="lazy" decoding="async">
        </a>
        <div class="footer__brand-copy">
          <span class="footer__eyebrow">${esc(site.tagline)}</span>
          <p class="footer__brand-title">${esc(site.name)}</p>
          <p class="footer__brand-text">Arizona personal injury attorneys serving Phoenix and the East Valley. 100% contingency — no fee unless we win.</p>
          <div class="footer__rating" aria-label="Rated 5.0 stars by Justice On Demand clients on Google">
            <span class="footer__stars" aria-hidden="true">${star}${star}${star}${star}${star}</span>
            <span>5.0 rating from ${site.google.reviewCount}+ Google reviews</span>
          </div>
          ${
            site.socials?.length
              ? `<nav class="footer__profiles" aria-label="Review profiles">${site.socials
                  .map((s) => `<a href="${s.url}" rel="noopener nofollow" target="_blank">${esc(s.label)}</a>`)
                  .join("")}</nav>`
              : ""
          }
        </div>
      </div>
      <div class="footer__grid">
        ${col("Practice Areas", practices)}
        ${col("Locations", locations)}
        ${col("The Firm", firm)}
        <div class="footer__column">
          <h2 class="footer__column-title">Contact</h2>
          <div class="footer__contact-list">
            <a href="${site.phoneHref}" class="footer__contact-link footer__contact-link--strong">${esc(site.phoneDisplay)} — available 24/7</a>
            <a href="mailto:${site.email}" class="footer__contact-link">${site.email}</a>
            ${offices}
          </div>
        </div>
      </div>
    </div>
    <div class="footer__legal">
      <p>© ${year} ${esc(site.name)}. All rights reserved.</p>
      <p class="footer__disclaimer">The information on this website is for general information purposes only. Nothing on this site should be taken as legal advice for any individual case or situation. This information is not intended to create, and receipt or viewing does not constitute, an attorney-client relationship. Prior results do not guarantee a similar outcome.</p>
    </div>
  </section>
</footer>
<div class="sticky-call" aria-hidden="false">
  <a href="${site.phoneHref}" class="sticky-call__btn">${phoneIcon}<span>Call Now — Free Consultation</span></a>
</div>`;
}

/* ------------------------------------------------------------ components */

export function consultForm(site, idPrefix = "form") {
  // Posts to formEndpoint when configured; falls back to a helpful message.
  return `<form class="consult-form js-consult-form" method="post" action="${site.formEndpoint || "/thank-you/"}" data-endpoint="${site.formEndpoint}">
    <h3 class="consult-form__title">Request Your Free Consultation</h3>
    <div class="consult-form__row">
      <label class="consult-form__field"><span>Name<em aria-hidden="true">*</em></span>
        <input type="text" name="name" autocomplete="name" required id="${idPrefix}-name">
      </label>
      <label class="consult-form__field"><span>Phone<em aria-hidden="true">*</em></span>
        <input type="tel" name="phone" autocomplete="tel" required id="${idPrefix}-phone">
      </label>
    </div>
    <label class="consult-form__field"><span>Email<em aria-hidden="true">*</em></span>
      <input type="email" name="email" autocomplete="email" required id="${idPrefix}-email">
    </label>
    <label class="consult-form__field"><span>What happened?</span>
      <textarea name="message" rows="4" id="${idPrefix}-message" placeholder="Tell us briefly about your accident"></textarea>
    </label>
    <div class="consult-form__hp" aria-hidden="true"><label>Leave this field empty<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
    <button type="submit" class="button button-primary consult-form__submit">Get My Free Case Review</button>
    <p class="consult-form__note">No fees unless we win. Backed by our 30-day, no-risk guarantee.</p>
  </form>`;
}

export function breadcrumbs(trail) {
  const items = trail
    .map((t, i) =>
      i === trail.length - 1
        ? `<li aria-current="page">${esc(t.label)}</li>`
        : `<li><a href="${t.path}">${esc(t.label)}</a></li>`
    )
    .join("");
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items}</ol></nav>`;
}

export function heroInternal(site, { kicker, title, subtitle, trail, compact }) {
  return `<section class="hero-internal${compact ? " hero-internal--compact" : ""}">
  <div class="hero-internal__inner">
    ${trail ? breadcrumbs(trail) : ""}
    ${kicker ? `<p class="hero-internal__kicker">${esc(kicker)}</p>` : ""}
    <h1 class="hero-internal__title">${esc(title)}</h1>
    ${subtitle ? `<p class="hero-internal__subtitle">${subtitle}</p>` : ""}
    <div class="hero-internal__actions">
      <a href="/contact-us/" class="button button-primary">Free Consultation</a>
      <a href="${site.phoneHref}" class="button button-ghost">${phoneIcon}<span>${esc(site.phoneDisplay)}</span></a>
    </div>
  </div>
  <div class="hero-internal__chevron" aria-hidden="true">${chevronDivider}</div>
</section>`;
}

export function trustBar(site) {
  return `<section class="trust-bar" aria-label="Why clients choose ${esc(site.name)}">
  <ul class="trust-bar__list">
    <li><strong>No Fee</strong> Unless We Win</li>
    <li><strong>5.0★</strong> ${site.google.reviewCount}+ Google Reviews</li>
    <li><strong>30-Day</strong> No-Risk Guarantee</li>
    <li><strong>24/7</strong> Attorney Availability</li>
  </ul>
</section>`;
}

export function ctaBand(site, { title, text } = {}) {
  return `<aside class="cta-band" aria-label="Free consultation">
  <div class="cta-band__inner">
    <div class="cta-band__copy">
      <p class="cta-band__title">${esc(title || "Injured? Talk to an attorney today.")}</p>
      <p class="cta-band__text">${esc(text || "Free consultation. No upfront costs — we don't get paid until you get paid.")}</p>
    </div>
    <div class="cta-band__actions">
      <a href="${site.phoneHref}" class="button button-primary">${phoneIcon}<span>Call ${esc(site.phoneDisplay)}</span></a>
      <a href="/contact-us/" class="button button-outline-dark">Request a Free Case Review</a>
    </div>
  </div>
</aside>`;
}

/** Reviews band. Renders real client testimonials when content/reviews.json
 *  has them; otherwise falls back to the verified per-profile rating summary. */
export function reviewsBand(site, reviews) {
  const r = reviews || { profiles: [], testimonials: [], aggregate: { rating: 5, count: site.google.reviewCount } };
  const hasQuotes = (r.testimonials || []).length > 0;

  const cards = hasQuotes
    ? r.testimonials
        .map(
          (t) => `<article class="reviews-home__card"><div class="reviews-home__card-glow" aria-hidden="true"></div>
      <blockquote class="reviews-home__quote">${esc(t.quote)}</blockquote>
      <footer class="reviews-home__meta">
        <span class="reviews-home__stars" aria-label="${t.rating || 5} out of 5 stars">${"★".repeat(Math.round(t.rating || 5))}</span>
        <cite class="reviews-home__author">${esc(t.author)}</cite>
        ${t.sourceUrl ? `<a class="reviews-home__link" href="${t.sourceUrl}" rel="noopener nofollow" target="_blank">${t.truncated ? "Read full review on " : "via "}${esc(t.source || "Google")}</a>` : `<span class="reviews-home__link">via ${esc(t.source || "Google")}</span>`}
      </footer></article>`
        )
        .join("")
    : (r.profiles || [])
        .filter((p) => p.rating && p.reviews)
        .map(
          (p) => `<article class="reviews-home__card"><div class="reviews-home__card-glow" aria-hidden="true"></div>
      <blockquote class="reviews-home__quote">${p.rating.toFixed(1)} stars across ${p.reviews} client reviews for our ${esc(p.label)}.</blockquote>
      <footer class="reviews-home__meta"><span class="reviews-home__stars" aria-label="${p.rating} out of 5 stars">${"★".repeat(Math.round(p.rating))}</span>
      <a class="reviews-home__link" href="${p.url}" rel="noopener nofollow" target="_blank">Read on ${esc(p.network)}</a></footer></article>`
        )
        .join("");

  const links = (r.profiles || [])
    .map((p) => `<a href="${p.url}" rel="noopener nofollow" target="_blank">${esc(p.network)}${p.label ? ` — ${esc(p.label)}` : ""}</a>`)
    .join("");

  return `<section class="reviews-home js-reviews-home">
  <div class="reviews-home__inner">
    <header class="reviews-home__header">
      <p class="reviews-home__kicker">Real Clients. Real Results.</p>
      <h2 class="reviews-home__title">Rated ${(r.aggregate?.rating ?? 5).toFixed(1)} Stars by Arizona Injury Clients</h2>
    </header>
    <div class="reviews-home__track">${cards}</div>
    <p class="reviews-home__sources">See every review: ${links}</p>
  </div>
</section>`;
}

export function faqAccordion(faqs, title = "Frequently Asked Questions") {
  const items = faqs
    .map(
      (f, i) => `<details class="accordion__item"${i === 0 ? " open" : ""}>
    <summary class="accordion__summary"><span>${esc(f.q)}</span><span class="accordion__icon" aria-hidden="true"></span></summary>
    <div class="accordion__content"><p>${f.a}</p></div>
  </details>`
    )
    .join("");
  return `<section class="faq-section">
  <div class="faq-section__inner">
    <h2 class="faq-section__title">${esc(title)}</h2>
    <div class="accordion">${items}</div>
  </div>
</section>`;
}

export function relatedCards(title, items) {
  if (!items.length) return "";
  return `<section class="related-cards">
  <div class="related-cards__inner">
    <h2 class="related-cards__title">${esc(title)}</h2>
    <div class="related-cards__grid">
      ${items
        .map(
          (it) => `<a class="related-cards__card" href="${it.path}">
        <span class="related-cards__label">${esc(it.label)}</span>
        <span class="related-cards__arrow" aria-hidden="true">→</span>
      </a>`
        )
        .join("")}
    </div>
  </div>
</section>`;
}

/* ---------------------------------------------------------------- layout */

export function layout({ site, page, headHtml, bodyHtml, bodyClass = "", preview = false, base = "" }) {
  // Analytics is config-gated: no gtmId in site.json -> no tracking markup at all.
  const gtmHead = site.gtmId
    ? `\n  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${site.gtmId}');</script>`
    : "";
  const gtmBody = site.gtmId
    ? `\n  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${site.gtmId}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
    : "";
  // Preview deploys must never be indexed: the live domain owns this content.
  const previewMeta = preview ? '\n  <meta name="robots" content="noindex,nofollow">' : "";
  return `<!DOCTYPE html>
<html lang="en-US"${base ? ` data-base="${base}"` : ""}>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${previewMeta}
  ${headHtml}${gtmHead}
  <link rel="icon" href="/assets/img/favicon-150.png" sizes="150x150">
  <link rel="apple-touch-icon" href="/assets/img/favicon-300.png">
  <link rel="preload" href="/assets/fonts/Oswald.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="/assets/fonts/LibreFranklin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/assets/css/main.css">
</head>
<body class="${bodyClass}">${gtmBody}
  <a href="#main-content" class="skip-link">Skip to main content</a>
  ${header(site, page)}
  <main id="main-content">
${bodyHtml}
  </main>
  ${footer(site, page)}
  <script src="/assets/js/main.js" defer></script>
</body>
</html>`;
}
