/* ==========================================================================
   Evita Espressobar — script.js

   All visuell endring skjer via klasser i CSS. JS setter aldri style direkte.
   Alt innhold ligger i DOM fra start: feiler dette skriptet, er siden fortsatt
   fullt lesbar og navigerbar.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Sikkerhetsnett: .reveal-seksjonene ligger på opacity 0 så lenge JS er aktivt.
  // Kræsjer skriptet, skal innholdet vises igjen framfor å bli stående usynlig.
  window.addEventListener("error", function () {
    var hidden = document.querySelectorAll(".reveal:not(.visible)");
    Array.prototype.forEach.call(hidden, function (el) {
      el.classList.add("visible");
    });
  });

  var header = document.getElementById("header");
  var hamburger = document.getElementById("hamburger");
  var navMenu = document.getElementById("nav-menu");
  var navLinks = Array.prototype.slice.call(document.querySelectorAll(".nav-link"));

  /* ------------------------------------------------------------------
     Hamburger-meny
     ------------------------------------------------------------------ */

  function closeMenu() {
    if (!hamburger || !navMenu) return;
    hamburger.classList.remove("is-open");
    navMenu.classList.remove("is-open");
    hamburger.setAttribute("aria-expanded", "false");
    hamburger.setAttribute("aria-label", "Åpne meny");
    document.body.classList.remove("is-locked");
  }

  function openMenu() {
    if (!hamburger || !navMenu) return;
    hamburger.classList.add("is-open");
    navMenu.classList.add("is-open");
    hamburger.setAttribute("aria-expanded", "true");
    hamburger.setAttribute("aria-label", "Lukk meny");
    document.body.classList.add("is-locked");
  }

  if (hamburger && navMenu) {
    hamburger.addEventListener("click", function () {
      if (hamburger.classList.contains("is-open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && hamburger.classList.contains("is-open")) {
        closeMenu();
        hamburger.focus();
      }
    });
  }

  /* ------------------------------------------------------------------
     Smooth scroll med kompensasjon for sticky header
     ------------------------------------------------------------------ */

  function headerHeight() {
    return header ? header.offsetHeight : 0;
  }

  navLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      var id = link.getAttribute("href");
      if (!id || id.charAt(0) !== "#") return;

      var target = document.querySelector(id);
      if (!target) return;

      e.preventDefault();
      closeMenu();

      var top = target.getBoundingClientRect().top + window.pageYOffset - headerHeight();

      window.scrollTo({
        top: top < 0 ? 0 : top,
        behavior: reduceMotion ? "auto" : "smooth"
      });

      // Hold adresselinja i synk uten å hoppe i scrollposisjonen
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", id);
      }
    });
  });

  /* ------------------------------------------------------------------
     Header får bakgrunn og skygge når man scroller forbi hero
     (scroll-event, strupet med requestAnimationFrame)
     ------------------------------------------------------------------ */

  var hero = document.getElementById("hjem");
  var ticking = false;

  function updateHeader() {
    if (!header) return;

    // Bytt utseende når hero er nesten ute av bildet — fallback: 80px scroll
    var threshold = hero ? hero.offsetHeight - headerHeight() : 80;
    header.classList.toggle("is-scrolled", window.pageYOffset > threshold);

    ticking = false;
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(updateHeader);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  updateHeader();

  /* ------------------------------------------------------------------
     Innfading av seksjoner ved scroll
     ------------------------------------------------------------------ */

  var reveals = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  if (reduceMotion || !("IntersectionObserver" in window)) {
    // Ingen animasjon: vis alt umiddelbart
    reveals.forEach(function (el) {
      el.classList.add("visible");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        });
      },
      // threshold må være 0: en seksjon som er høyere enn viewporten kan aldri
      // få en stor nok synlig andel til å utløse en terskel som 0.12. Menyen er
      // ~6400 px på mobil, så maks synlig andel der er ca. 10 % — med terskel
      // ville seksjonen aldri blitt fadet inn, og innholdet blitt stående usynlig.
      { threshold: 0, rootMargin: "0px 0px -80px 0px" }
    );

    reveals.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  /* ------------------------------------------------------------------
     Menyfilter
     ------------------------------------------------------------------ */

  var filterButtons = Array.prototype.slice.call(document.querySelectorAll(".filter-btn"));
  var menuCards = Array.prototype.slice.call(document.querySelectorAll(".menu-card"));
  var menuEmpty = document.getElementById("menu-empty");

  function applyFilter(category) {
    var visible = 0;

    menuCards.forEach(function (card) {
      var match = category === "alle" || card.getAttribute("data-category") === category;
      card.classList.toggle("is-filtered-out", !match);
      if (match) visible++;
    });

    if (menuEmpty) menuEmpty.hidden = visible > 0;
  }

  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      filterButtons.forEach(function (other) {
        var isActive = other === btn;
        other.classList.toggle("is-active", isActive);
        other.setAttribute("aria-pressed", isActive ? "true" : "false");
      });

      applyFilter(btn.getAttribute("data-filter"));
    });
  });

  /* ------------------------------------------------------------------
     Anmeldelseskarusell
     ------------------------------------------------------------------ */

  var carousel = document.getElementById("carousel");
  var slides = Array.prototype.slice.call(document.querySelectorAll(".review-card"));
  var dots = Array.prototype.slice.call(document.querySelectorAll(".dot"));
  var prevBtn = document.getElementById("carousel-prev");
  var nextBtn = document.getElementById("carousel-next");

  var current = 0;
  var autoTimer = null;
  var AUTO_DELAY = 6000;

  function showSlide(index) {
    if (!slides.length) return;

    current = (index + slides.length) % slides.length;

    slides.forEach(function (slide, i) {
      slide.classList.toggle("is-active", i === current);
    });

    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === current);
    });
  }

  function startAuto() {
    if (!slides.length || reduceMotion) return;
    stopAuto();
    autoTimer = window.setInterval(function () {
      showSlide(current + 1);
    }, AUTO_DELAY);
  }

  function stopAuto() {
    if (autoTimer !== null) {
      window.clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  if (slides.length) {
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        showSlide(current - 1);
        startAuto(); // nullstill nedtellingen etter manuell navigasjon
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        showSlide(current + 1);
        startAuto();
      });
    }

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        showSlide(parseInt(dot.getAttribute("data-slide"), 10) || 0);
        startAuto();
      });
    });

    if (carousel) {
      carousel.addEventListener("mouseenter", stopAuto);
      carousel.addEventListener("mouseleave", startAuto);
      carousel.addEventListener("focusin", stopAuto);
      carousel.addEventListener("focusout", startAuto);
    }

    showSlide(0);
    startAuto();
  }

  /* ------------------------------------------------------------------
     Åpningstider: dagens rad og åpent/stengt-status
     ------------------------------------------------------------------ */

  // Åpningstider i timer, per ukedag (0 = søndag ... 6 = lørdag)
  var HOURS = {
    0: { open: 9, close: 18 },
    1: { open: 7, close: 18 },
    2: { open: 7, close: 18 },
    3: { open: 7, close: 18 },
    4: { open: 7, close: 18 },
    5: { open: 7, close: 18 },
    6: { open: 9, close: 18 }
  };

  function updateHours() {
    var now = new Date();
    var day = now.getDay();
    var minutes = now.getHours() * 60 + now.getMinutes();

    var rows = document.querySelectorAll(".hours tr");
    Array.prototype.forEach.call(rows, function (row) {
      var rowDay = parseInt(row.getAttribute("data-day"), 10);
      row.classList.toggle("is-today", rowDay === day);
    });

    var status = document.getElementById("open-status");
    if (!status) return;

    var today = HOURS[day];
    var isOpen = !!today && minutes >= today.open * 60 && minutes < today.close * 60;

    status.textContent = isOpen ? "Åpent nå" : "Stengt nå";
    status.classList.toggle("is-open", isOpen);
    status.classList.toggle("is-closed", !isOpen);
    status.hidden = false;
  }

  updateHours();
  // Hold statusen riktig hvis fanen står åpen over åpnings- eller stengetid
  window.setInterval(updateHours, 60000);

  /* ------------------------------------------------------------------
     Aktiv nav-lenke basert på seksjonen i view
     ------------------------------------------------------------------ */

  var sections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);

  function setActiveLink(id) {
    navLinks.forEach(function (link) {
      link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
    });
  }

  if (sections.length && "IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        // Velg seksjonen som fyller mest av viewporten akkurat nå
        var best = null;

        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          if (!best || entry.intersectionRatio > best.intersectionRatio) {
            best = entry;
          }
        });

        if (best) setActiveLink(best.target.id);
      },
      {
        // Kompenser for sticky header i toppen av viewporten
        rootMargin: "-30% 0px -55% 0px",
        threshold: 0
      }
    );

    sections.forEach(function (section) {
      sectionObserver.observe(section);
    });
  }

  /* ------------------------------------------------------------------
     Årstall i footeren
     ------------------------------------------------------------------ */

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
