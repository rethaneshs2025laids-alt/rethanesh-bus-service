/* ============================================================
   rb-theme.js — Rethanesh Bus Service Theme
   ============================================================ */

/* ---------- CONFIG ---------- */
const RB_CONFIG = {
  brand: {
    name:    'Rethanesh Bus Service',
    phone:   '+919842277889',
    email:   'bookings@rethaneshbus.com',
    address: '42, Omni Bus Stand Road, Gandhipuram, Coimbatore, Tamil Nadu – 641012',
  },
  colours: {
    orange: '#FF9819',
    blue:   '#1F9ADB',
    text:   '#4A5568',
    white:  '#ffffff',
  },
  stats: [
    { target: 100, suffix: '%',  label: 'Safe & Comfort'    },
    { target: 30,  suffix: '+',  label: 'Monthly Services'  },
    { target: 20,  suffix: '+',  label: 'Destinations'      },
    { target: 5,   suffix: 'k+', label: 'Happy Customers'   },
  ],
  hero: {
    tagline:  "Travel with Comfort.",
    tagline2: "Reach with Confidence.",
    sub:      "Safe • Comfortable • On Time",
  },
  about: {
    pill:     'About us',
    heading1: 'Trusted Journeys',
    heading2: ', Every Step Of The Way',
    para:     'Rethanesh Bus Service ensures safe, comfortable, and reliable journeys with well-maintained buses, professional drivers, and modern amenities. Whether for short or long distances, we provide a smooth, enjoyable, and memorable travel experience.',
  },
  video: {
    webm:   'assets/video/rethanesh_bg.webm',
    mp4:    'assets/video/rethanesh_bg.mp4',
    mobile: 'assets/video/rethanesh_bg_mobile.mp4',
    poster: 'assets/video/rethanesh_bg_poster.jpg',
  },
};

/* ============================================================
   1. BACKGROUND VIDEO LOGIC
   ============================================================ */
(function initVideo() {
  const video  = document.getElementById('rbBgVideo');
  if (!video) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData      = navigator.connection && navigator.connection.saveData;

  /* Remove video and show poster if reduced-motion or save-data */
  if (reducedMotion || saveData) {
    video.remove();
    document.body.classList.add('rb-poster-mode');
    return;
  }

  /* Pause / resume on tab visibility */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      video.pause();
    } else {
      video.play().catch(() => {});
    }
  });

  /* Silently fall back to poster if autoplay is blocked */
  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.catch(() => {
      video.remove();
      document.body.classList.add('rb-poster-mode');
    });
  }
})();

/* ============================================================
   2. STICKY NAVBAR
   ============================================================ */
(function initNavbar() {
  const navbar = document.getElementById('rbNavbar');
  if (!navbar) return;

  const onScroll = () => {
    if (window.scrollY > 10) {
      navbar.classList.add('rb-navbar--scrolled');
    } else {
      navbar.classList.remove('rb-navbar--scrolled');
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Burger toggle */
  const burger = document.getElementById('rbBurger');
  const drawer = document.getElementById('rbDrawer');
  if (burger && drawer) {
    burger.addEventListener('click', () => {
      const open = drawer.classList.toggle('rb-open');
      burger.classList.toggle('rb-open', open);
      burger.setAttribute('aria-expanded', String(open));
    });

    /* Close drawer on link click */
    drawer.querySelectorAll('.rb-navbar__link').forEach(link => {
      link.addEventListener('click', () => {
        drawer.classList.remove('rb-open');
        burger.classList.remove('rb-open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }
})();

/* ============================================================
   3. REVEAL ON SCROLL (IntersectionObserver)
   ============================================================ */
(function initReveal() {
  if (!('IntersectionObserver' in window)) {
    /* Fallback: show everything immediately */
    document.querySelectorAll('.rb-reveal').forEach(el => el.classList.add('rb-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('rb-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.rb-reveal').forEach(el => observer.observe(el));
})();

/* ============================================================
   4. COUNT-UP NUMBERS
   ============================================================ */
(function initCountUp() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const counters = document.querySelectorAll('.rb-stat-card__number[data-target]');
  if (!counters.length) return;

  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const DURATION = 1400; /* ms */

  const animateCounter = (el) => {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    if (reducedMotion) { el.textContent = target + suffix; return; }

    const start = performance.now();
    const tick = (now) => {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / DURATION, 1);
      const value    = Math.round(easeOut(progress) * target);
      el.textContent = value + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  if (!('IntersectionObserver' in window)) {
    counters.forEach(animateCounter);
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));
})();

/* ============================================================
   5. FOOTER YEAR
   ============================================================ */
(function initYear() {
  const el = document.getElementById('rbYear');
  if (el) el.textContent = new Date().getFullYear();
})();

/* ============================================================
   6. SMOOTH SCROLL FOR ANCHOR LINKS
   ============================================================ */
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
})();
