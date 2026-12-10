/**
 * Rethanesh Bus Service – Live Code-Driven Website Animations
 * Edit RB_CONFIG below to customize text, numbers, routes, and speeds
 * without touching any animation logic.
 */
(function (global) {
  "use strict";

  /* ========================================================================
     1. USER CONFIG (Edit routes, stat values, labels, and loop speeds here)
     ======================================================================== */
  var RB_CONFIG = {
    hero: {
      loopDurationMs: 9000,   // Entrance + settle sequence length (~9s)
      holdDurationMs: 3000,   // Hold final composed frame (~3s -> ~12s soft replay)
      stats: {
        safety: { start: 54, target: 100, suffix: "%", label: "Safe & Comfort" },
        services: { start: 8, target: 30, suffix: "+", label: "Monthly Services" },
        destinations: { countText: "20+", label: "Destinations" },
        customers: { countText: "5k+", label: "Happy Customers" },
      },
    },
    trust: {
      replayCycleMs: 11000,
      cards: [
        { icon: "shield", title: "SAFE SERVICE", subtitle: "Your safety is our priority" },
        { icon: "clock", title: "ON TIME", subtitle: "Punctual departures, every trip" },
        { icon: "star", title: "TRUST OUR BRAND", subtitle: "Rethanesh Bus Service" },
      ],
    },
    routes: {
      heading: "OUR ROUTES",
      subheading: "Book with Rethanesh",
      logoSrc: "assets/logo.webp",
      chipStaggerMs: 110,
      list: [
        { origin: "Coimbatore", destination: "Chennai" },
        { origin: "Chennai", destination: "Coimbatore" },
        { origin: "Coimbatore", destination: "Bangalore" },
        { origin: "Bangalore", destination: "Coimbatore" },
        { origin: "Coimbatore", destination: "Madurai" },
        { origin: "Coimbatore", destination: "Salem" },
      ],
      buses: [
        { speedSec: 11.4, delaySec: -1.8, bottomPct: 5.5, scale: 0.96, zIndex: 1 },
        { speedSec: 12.8, delaySec: -7.4, bottomPct: 3.0, scale: 0.99, zIndex: 2 },
        { speedSec: 10.4, delaySec: -5.2, bottomPct: 0.5, scale: 1.03, zIndex: 3 },
      ],
    },
  };

  global.RB_ANIMATION_CONFIG = RB_CONFIG;

  var reducedMotionQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  /* ========================================================================
     2. STAT COUNT-UP ENGINE (Safe %, Monthly Services +)
     ======================================================================== */
  function runCountUp(el, startVal, endVal, suffix, durationMs, delayMs) {
    if (!el) return null;
    if (isReducedMotion()) {
      el.textContent = String(endVal) + suffix;
      return null;
    }

    el.textContent = String(startVal) + suffix;
    var rafId = null;
    var timerId = setTimeout(function () {
      var startTs = null;
      function step(ts) {
        if (!startTs) startTs = ts;
        var elapsed = ts - startTs;
        var progress = Math.min(1, elapsed / durationMs);
        // Cubic ease-out for crisp final ticks (e.g., 54 -> 98 -> 100)
        var eased = 1 - Math.pow(1 - progress, 3);
        var current = Math.round(startVal + (endVal - startVal) * eased);
        el.textContent = String(current) + suffix;
        if (progress < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          el.textContent = String(endVal) + suffix;
        }
      }
      rafId = requestAnimationFrame(step);
    }, delayMs);

    return function cancel() {
      clearTimeout(timerId);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }

  /* ========================================================================
     3. HYDRATE CONFIG DATA INTO SECTIONS (supports pasted standalone blocks)
     ======================================================================== */
  function hydrateHero(section) {
    var safeNumEl = section.querySelector('[data-rb-stat="safety"]');
    var safeLblEl = section.querySelector('[data-rb-label="safety"]');
    var srvNumEl = section.querySelector('[data-rb-stat="services"]');
    var srvLblEl = section.querySelector('[data-rb-label="services"]');
    var destNumEl = section.querySelector('[data-rb-stat="destinations"]');
    var destLblEl = section.querySelector('[data-rb-label="destinations"]');
    var custNumEl = section.querySelector('[data-rb-stat="customers"]');
    var custLblEl = section.querySelector('[data-rb-label="customers"]');

    if (safeLblEl) safeLblEl.textContent = RB_CONFIG.hero.stats.safety.label;
    if (srvLblEl) srvLblEl.textContent = RB_CONFIG.hero.stats.services.label;
    if (destNumEl) destNumEl.textContent = RB_CONFIG.hero.stats.destinations.countText;
    if (destLblEl) destLblEl.textContent = RB_CONFIG.hero.stats.destinations.label;
    if (custNumEl) custNumEl.textContent = RB_CONFIG.hero.stats.customers.countText;
    if (custLblEl) custLblEl.textContent = RB_CONFIG.hero.stats.customers.label;

    return function playHeroCycle() {
      section.classList.remove("rb-play");
      void section.offsetWidth; // trigger reflow for deterministic CSS keyframe restart
      section.classList.add("rb-play");

      var cancel1 = runCountUp(
        safeNumEl,
        RB_CONFIG.hero.stats.safety.start,
        RB_CONFIG.hero.stats.safety.target,
        RB_CONFIG.hero.stats.safety.suffix,
        1450,
        620
      );
      var cancel2 = runCountUp(
        srvNumEl,
        RB_CONFIG.hero.stats.services.start,
        RB_CONFIG.hero.stats.services.target,
        RB_CONFIG.hero.stats.services.suffix,
        1500,
        780
      );
      return function cleanup() {
        if (cancel1) cancel1();
        if (cancel2) cancel2();
      };
    };
  }

  function hydrateTrust(section) {
    var titles = section.querySelectorAll(".rb-trust-card__title");
    var subs = section.querySelectorAll(".rb-trust-card__sub");
    RB_CONFIG.trust.cards.forEach(function (card, idx) {
      if (titles[idx]) titles[idx].textContent = card.title;
      if (subs[idx]) subs[idx].textContent = card.subtitle;
    });

    return function playTrustCycle() {
      section.classList.remove("rb-play");
      void section.offsetWidth;
      section.classList.add("rb-play");
      return function noop() {};
    };
  }

  function hydrateRoutes(section) {
    var titleEl = section.querySelector(".rb-routes__title");
    var subEl = section.querySelector(".rb-routes__subtitle");
    var logoEl = section.querySelector(".rb-routes__logo-img");
    var gridEl = section.querySelector(".rb-routes__grid");
    var roadEl = section.querySelector(".rb-routes__road-lane");

    if (titleEl) titleEl.textContent = RB_CONFIG.routes.heading;
    if (subEl) subEl.textContent = RB_CONFIG.routes.subheading;
    if (logoEl && RB_CONFIG.routes.logoSrc) logoEl.src = RB_CONFIG.routes.logoSrc;

    // Update or populate route pills cleanly from config
    if (gridEl && RB_CONFIG.routes.list.length) {
      var arrowSvg =
        '<svg viewBox="0 0 24 12" fill="none" aria-hidden="true">' +
        '<path d="M1 6H21M21 6L16.5 1.5M21 6L16.5 10.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        "</svg>";
      gridEl.innerHTML = "";
      RB_CONFIG.routes.list.forEach(function (route, idx) {
        var chip = document.createElement("div");
        chip.className = "rb-route-chip rb-seo-text";
        var delaySec = (0.55 + (idx * RB_CONFIG.routes.chipStaggerMs) / 1000).toFixed(2) + "s";
        chip.style.setProperty("--rb-delay", delaySec);
        chip.innerHTML =
          '<span class="rb-chip-dot" aria-hidden="true"></span>' +
          '<span class="rb-chip-origin">' +
          escapeHtml(route.origin) +
          "</span>" +
          '<span class="rb-chip-arrow" aria-hidden="true">' +
          arrowSvg +
          '<span class="rb-chip-arrow-glint"></span>' +
          "</span>" +
          '<span class="rb-chip-dest">' +
          escapeHtml(route.destination) +
          "</span>";
        gridEl.appendChild(chip);
      });
    }

    // Apply bus speed & stagger config to road buses
    if (roadEl) {
      var runners = roadEl.querySelectorAll(".rb-bus-runner");
      RB_CONFIG.routes.buses.forEach(function (busCfg, idx) {
        var el = runners[idx];
        if (!el) return;
        el.style.setProperty("--rb-drive-dur", busCfg.speedSec + "s");
        el.style.setProperty("--rb-drive-delay", busCfg.delaySec + "s");
        el.style.bottom = busCfg.bottomPct + "%";
        if (busCfg.zIndex) el.style.zIndex = String(busCfg.zIndex);
        if (busCfg.scale && busCfg.scale !== 1) {
          el.style.width = (27 * busCfg.scale).toFixed(2) + "cqw";
        }
      });
    }

    return function playRoutes() {
      if (!section.classList.contains("rb-play")) {
        section.classList.add("rb-play");
      }
      return function noop() {};
    };
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ========================================================================
     4. INTERSECTION OBSERVER CONTROLLER (Auto-start visible, pause off-screen)
     ======================================================================== */
  function initSections() {
    var sections = document.querySelectorAll(".rb-hero, .rb-trust, .rb-routes");
    if (!sections.length) return;

    var controllers = [];

    sections.forEach(function (sec) {
      sec.classList.add("rb-section");
      var playCycleFn = null;
      var cycleMs = 0;

      if (sec.classList.contains("rb-hero")) {
        playCycleFn = hydrateHero(sec);
        cycleMs = RB_CONFIG.hero.loopDurationMs + RB_CONFIG.hero.holdDurationMs;
      } else if (sec.classList.contains("rb-trust")) {
        playCycleFn = hydrateTrust(sec);
        cycleMs = RB_CONFIG.trust.replayCycleMs;
      } else if (sec.classList.contains("rb-routes")) {
        playCycleFn = hydrateRoutes(sec);
        cycleMs = 0; // Routes runs continuously with zero reset jump
      }

      var state = {
        el: sec,
        visible: false,
        started: false,
        cancelCountUp: null,
        replayTimer: null,
      };

      function startLoop() {
        if (isReducedMotion()) {
          sec.classList.add("rb-is-visible", "rb-play");
          var s1 = sec.querySelector('[data-rb-stat="safety"]');
          var s2 = sec.querySelector('[data-rb-stat="services"]');
          if (s1) s1.textContent = RB_CONFIG.hero.stats.safety.target + RB_CONFIG.hero.stats.safety.suffix;
          if (s2) s2.textContent = RB_CONFIG.hero.stats.services.target + RB_CONFIG.hero.stats.services.suffix;
          return;
        }
        sec.classList.add("rb-is-visible");
        if (!state.started && playCycleFn) {
          state.started = true;
          state.cancelCountUp = playCycleFn();
        }
        if (cycleMs > 0 && !state.replayTimer) {
          state.replayTimer = setInterval(function () {
            if (!state.visible || isReducedMotion()) return;
            if (state.cancelCountUp) state.cancelCountUp();
            state.cancelCountUp = playCycleFn();
          }, cycleMs);
        }
      }

      function pauseLoop() {
        sec.classList.remove("rb-is-visible");
        if (state.replayTimer) {
          clearInterval(state.replayTimer);
          state.replayTimer = null;
        }
      }

      state.startLoop = startLoop;
      state.pauseLoop = pauseLoop;
      controllers.push(state);
    });

    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            var ctrl = controllers.find(function (c) {
              return c.el === entry.target;
            });
            if (!ctrl) return;
            if (entry.isIntersecting && entry.intersectionRatio >= 0.12) {
              ctrl.visible = true;
              ctrl.startLoop();
            } else {
              ctrl.visible = false;
              ctrl.pauseLoop();
            }
          });
        },
        { threshold: [0, 0.12, 0.3] }
      );

      controllers.forEach(function (ctrl) {
        io.observe(ctrl.el);
      });
    } else {
      controllers.forEach(function (ctrl) {
        ctrl.visible = true;
        ctrl.startLoop();
      });
    }

    // Respond dynamically if OS toggles reduced-motion
    if (reducedMotionQuery && reducedMotionQuery.addEventListener) {
      reducedMotionQuery.addEventListener("change", function () {
        controllers.forEach(function (ctrl) {
          if (ctrl.visible) ctrl.startLoop();
        });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSections);
  } else {
    initSections();
  }
})(window);
