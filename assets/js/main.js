/* Justice On Demand — site behavior (no dependencies) */
(function () {
  "use strict";

  /* Preview deploys (e.g. GitHub Pages project sites) live under a subpath;
     the build stamps it on <html data-base>. Prefix any link this script
     writes so navigation works there and on the live root domain alike. */
  var BASE = document.documentElement.getAttribute("data-base") || "";
  function url(p) {
    return BASE + p;
  }

  var header = document.querySelector(".site-header");

  /* ---------------- header scroll state ---------------- */
  function onScroll() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- desktop dropdowns ---------------- */
  var stack = document.querySelector(".site-header__dropdown-stack");
  var openId = null;
  var closeTimer = null;

  function setDropdown(id) {
    if (!stack) return;
    openId = id;
    stack.hidden = !id;
    stack.querySelectorAll(".site-header__dropdown").forEach(function (d) {
      d.hidden = d.dataset.dropdownId !== id;
    });
    document.querySelectorAll(".site-header__nav-item.has-dropdown > a").forEach(function (a) {
      var li = a.closest(".site-header__nav-item");
      var isOpen = li.dataset.dropdownId === id;
      a.setAttribute("aria-expanded", isOpen ? "true" : "false");
      li.classList.toggle("is-open", isOpen);
    });
  }

  document.querySelectorAll(".site-header__nav-item.has-dropdown").forEach(function (li) {
    var id = li.dataset.dropdownId;
    li.addEventListener("mouseenter", function () {
      clearTimeout(closeTimer);
      setDropdown(id);
    });
    li.addEventListener("mouseleave", function () {
      closeTimer = setTimeout(function () { setDropdown(null); }, 220);
    });
    var link = li.querySelector("a");
    link.addEventListener("click", function (e) {
      // First tap/click on touch or keyboard opens; second follows the link.
      if (window.matchMedia("(hover: none)").matches && openId !== id) {
        e.preventDefault();
        setDropdown(id);
      }
    });
    link.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        if (openId !== id) {
          e.preventDefault();
          setDropdown(id);
        }
      }
      if (e.key === "Escape") setDropdown(null);
    });
  });
  if (stack) {
    stack.addEventListener("mouseenter", function () { clearTimeout(closeTimer); });
    stack.addEventListener("mouseleave", function () { setDropdown(null); });
  }
  document.addEventListener("click", function (e) {
    if (openId && header && !header.contains(e.target)) setDropdown(null);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setDropdown(null);
  });

  /* ---------------- mobile menu ---------------- */
  var burger = document.querySelector(".js-hamburger");
  var mobileNav = null;

  function buildMobileNav() {
    if (mobileNav) return mobileNav;
    mobileNav = document.createElement("div");
    mobileNav.className = "mobile-nav";
    mobileNav.innerHTML =
      '<nav class="mobile-nav__panel" aria-label="Mobile navigation">' +
      '<ul class="mobile-nav__list">' +
      '<li><a href="' + url("/") + '">Home</a></li>' +
      '<li class="mobile-nav__group"><button type="button" data-toggle>Practice Areas<span aria-hidden="true">+</span></button><ul hidden>' +
      '<li><a href="' + url("/practice-areas/") + '">All Practice Areas</a></li>' +
      '<li><a href="' + url("/phoenix-car-accident-attorney/") + '">Car Accidents</a></li>' +
      '<li><a href="' + url("/phoenix-truck-accident-attorney/") + '">Truck Accidents</a></li>' +
      '<li><a href="' + url("/phoenix-motorcycle-accident-attorney/") + '">Motorcycle Accidents</a></li>' +
      '<li><a href="' + url("/phoenix-rideshare-accident-attorney/") + '">Rideshare Accidents</a></li>' +
      '<li><a href="' + url("/phoenix-slip-and-fall-accident-attorney/") + '">Slip and Fall Accidents</a></li>' +
      '<li><a href="' + url("/wrongful-death-lawyer/") + '">Wrongful Death</a></li>' +
      "</ul></li>" +
      '<li class="mobile-nav__group"><button type="button" data-toggle>Locations<span aria-hidden="true">+</span></button><ul hidden>' +
      '<li><a href="' + url("/locations/") + '">Our Offices</a></li>' +
      '<li><a href="' + url("/personal-injury-attorney-for-phoenix-az/") + '">Phoenix</a></li>' +
      '<li><a href="' + url("/mesa-personal-injury-attorney/") + '">Mesa</a></li>' +
      '<li><a href="' + url("/gilbert-personal-injury-attorney/") + '">Gilbert</a></li>' +
      '<li><a href="' + url("/chandler-personal-injury-attorney/") + '">Chandler</a></li>' +
      '<li><a href="' + url("/scottsdale-personal-injury-attorney/") + '">Scottsdale</a></li>' +
      '<li><a href="' + url("/tempe-personal-injury-attorney/") + '">Tempe</a></li>' +
      '<li><a href="' + url("/glendale-personal-injury-attorney/") + '">Glendale</a></li>' +
      '<li><a href="' + url("/surprise-personal-injury-attorney/") + '">Surprise</a></li>' +
      '<li><a href="' + url("/queen-creek-personal-injury-attorney/") + '">Queen Creek</a></li>' +
      '<li><a href="' + url("/east-valley-personal-injury-attorney/") + '">East Valley</a></li>' +
      '<li><a href="' + url("/tucson-personal-injury-attorney/") + '">Tucson</a></li>' +
      '<li><a href="' + url("/flagstaff-personal-injury-attorney/") + '">Flagstaff</a></li>' +
      "</ul></li>" +
      '<li><a href="' + url("/about-us/") + '">About Us</a></li>' +
      '<li><a href="' + url("/blog/") + '">Blog</a></li>' +
      '<li><a href="' + url("/contact-us/") + '">Contact Us</a></li>' +
      "</ul>" +
      '<a class="button button-primary mobile-nav__cta" href="' + url("/contact-us/") + '">Free Consultation</a>' +
      "</nav>";
    document.body.appendChild(mobileNav);
    mobileNav.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-toggle]");
      if (btn) {
        var ul = btn.nextElementSibling;
        ul.hidden = !ul.hidden;
        btn.querySelector("span").textContent = ul.hidden ? "+" : "–";
        return;
      }
      if (e.target === mobileNav) toggleMenu(false);
    });
    return mobileNav;
  }

  function toggleMenu(open) {
    var nav = buildMobileNav();
    var willOpen = typeof open === "boolean" ? open : !nav.classList.contains("is-open");
    nav.classList.toggle("is-open", willOpen);
    document.documentElement.classList.toggle("menu-open", willOpen);
    if (burger) burger.setAttribute("aria-expanded", willOpen ? "true" : "false");
  }
  if (burger) burger.addEventListener("click", function () { toggleMenu(); });

  /* ---------------- reveal on scroll ---------------- */
  var revealTargets = document.querySelectorAll(
    ".intro-home, .services-cards-home__card, .about-band__inner, .guidance-cards__card, .reviews-home__card, .steps-band__list li, .related-cards__card, .blog-card, .office-card__inner, .trust-bar__list li"
  );
  revealTargets.forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    revealTargets.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------------- consultation forms ---------------- */
  document.querySelectorAll(".js-consult-form").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      var hp = form.querySelector('input[name="website"]');
      if (hp && hp.value) {
        e.preventDefault();
        return;
      }
      var endpoint = form.dataset.endpoint;
      if (!endpoint) {
        // No backend endpoint configured yet: hand off to phone/thank-you.
        e.preventDefault();
        var status = form.querySelector(".consult-form__status");
        if (!status) {
          status = document.createElement("p");
          status.className = "consult-form__status";
          form.appendChild(status);
        }
        try {
          var data = new FormData(form);
          var payload = {};
          data.forEach(function (v, k) { payload[k] = v; });
          localStorage.setItem("jod-lead-draft", JSON.stringify(payload));
        } catch (err) { /* storage unavailable — continue */ }
        window.location.href = url("/thank-you/");
        return;
      }
      e.preventDefault();
      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      btn.textContent = "Sending…";
      fetch(endpoint, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      })
        .then(function (res) {
          if (!res.ok) throw new Error("send failed");
          window.location.href = url("/thank-you/");
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = "Get My Free Case Review";
          var status = form.querySelector(".consult-form__status");
          if (!status) {
            status = document.createElement("p");
            status.className = "consult-form__status";
            form.appendChild(status);
          }
          status.className = "consult-form__status is-error";
          status.textContent = "Something went wrong. Please call us at (480) 934-0676.";
        });
    });
  });

  /* ---------------- conversion events (no-op unless a tag manager listens) -- */
  function track(event, detail) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event }, detail || {}));
  }
  document.addEventListener("click", function (e) {
    var tel = e.target.closest('a[href^="tel:"]');
    if (tel) track("call_click", { link_location: tel.className || "content" });
  });
  document.querySelectorAll(".js-consult-form").forEach(function (form) {
    form.addEventListener("submit", function () {
      track("lead_form_submit", { form_location: form.closest("footer") ? "footer" : "page" });
    });
  });

  /* ---------------- hero video: respect reduced motion / save data ---------- */
  var video = document.querySelector(".hero-home__video");
  if (video) {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var saveData = navigator.connection && navigator.connection.saveData;
    if (reduce || saveData) {
      video.removeAttribute("autoplay");
      video.pause();
    }
  }
})();
