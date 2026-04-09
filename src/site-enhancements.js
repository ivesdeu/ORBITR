/**
 * ORBITR — footer starfield, nav hints, mobile menu UX, subtle card reveals.
 * Respects prefers-reduced-motion.
 */
(function () {
  'use strict';

  function prefersReducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function initFooterStarfield() {
    var footer = document.querySelector('.site-footer');
    if (!footer || footer.querySelector('.site-footer-stars')) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'site-footer-stars';
    canvas.setAttribute('aria-hidden', 'true');
    footer.insertBefore(canvas, footer.firstChild);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var stars = [];
    var w = 0;
    var h = 0;
    var dpr = 1;
    var reduceMotion = prefersReducedMotion();
    var rafId = 0;

    function placeStars() {
      var area = Math.max(1, w * h);
      var count = Math.min(64, Math.max(22, Math.floor(area / 15000)));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() < 0.9 ? 0.65 : 1.15,
          base: 0.06 + Math.random() * 0.2,
          phase: Math.random() * Math.PI * 2,
          speed: 0.2 + Math.random() * 0.45
        });
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = footer.offsetWidth;
      h = footer.offsetHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      placeStars();
    }

    function paint(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var flicker = reduceMotion ? 1 : 0.82 + 0.18 * Math.sin(t * 0.00055 * s.speed + s.phase);
        var a = Math.min(0.45, s.base * flicker);
        ctx.fillStyle = 'rgba(228, 232, 255,' + a + ')';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop(t) {
      paint(t);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      cancelAnimationFrame(rafId);
      resize();
      if (!reduceMotion) rafId = requestAnimationFrame(loop);
      else paint(0);
    }

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(start).observe(footer);
    } else {
      window.addEventListener('resize', start);
    }

    start();
  }

  function initNavCurrentPage() {
    var path = window.location.pathname.replace(/\/$/, '') || '/';
    document.querySelectorAll('.nav-links a[href], .mobile-nav a[href]').forEach(function (a) {
      try {
        var u = new URL(a.getAttribute('href'), window.location.origin);
        var p = u.pathname.replace(/\/$/, '') || '/';
        if (p === path) a.setAttribute('data-nav-current', 'true');
      } catch (e) {
        /* ignore */
      }
    });
    if (path.indexOf('/case-study') === 0) {
      var csToggle = document.querySelector('.nav-dropdown-toggle');
      if (csToggle) csToggle.setAttribute('data-nav-current', 'true');
    }
  }

  function initMobileNavDismiss() {
    var nav = document.querySelector('.mobile-nav');
    var toggle = document.querySelector('.mobile-menu-toggle');
    if (!nav || !toggle) return;

    if (!toggle.hasAttribute('aria-expanded')) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', 'site-mobile-nav');
    }
    if (!nav.id) nav.id = 'site-mobile-nav';

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });

    document.addEventListener('click', function (e) {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
    });

    toggle.addEventListener('click', function () {
      requestAnimationFrame(function () {
        toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
      });
    });
  }

  function initSmoothHashLinks() {
    if (prefersReducedMotion()) return;
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var hash = a.getAttribute('href');
      if (!hash || hash === '#') return;
      var el = document.getElementById(hash.slice(1));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  function shouldSkipSectionDepthWash(section) {
    var skipClass = [
      'hero-section',
      'system-hero',
      'contact-hero',
      'services-hero',
      'team-hero'
    ];
    for (var s = 0; s < skipClass.length; s++) {
      if (section.classList.contains(skipClass[s])) return true;
    }
    var st = section.getAttribute('style') || '';
    if (/linear-gradient\([^\)]*#0A0E27/i.test(st)) return true;
    if (/linear-gradient\([^\)]*#1B2951/i.test(st) && /#0A0E27/i.test(st)) return true;
    if (/background:\s*#0A0E27/i.test(st)) return true;
    if (/background:\s*#1B2951/i.test(st)) return true;
    if (/background:\s*#000212/i.test(st)) return true;
    return false;
  }

  /**
   * Section-level .fade-in uses opacity:0 until .visible — that hides the depth wash (a child).
   * Move reveal classes to the first .container (or first non-wash child). Runs before page DOMContentLoaded IO.
   */
  function relocateFadeClassesToContentRoot(section) {
    var names = ['fade-in', 'fade-left', 'fade-right'];
    var toMove = [];
    names.forEach(function (n) {
      if (section.classList.contains(n)) toMove.push(n);
    });
    if (!toMove.length) return;
    toMove.forEach(function (n) {
      section.classList.remove(n);
    });
    var root =
      section.querySelector(':scope > .container') ||
      Array.prototype.find.call(section.children, function (el) {
        return el.nodeType === 1 && !el.classList.contains('section-depth-wash');
      });
    if (root) {
      toMove.forEach(function (n) {
        root.classList.add(n);
      });
    } else {
      toMove.forEach(function (n) {
        section.classList.add(n);
      });
    }
  }

  /** Sliding navy wash above section bg, under content. section-depth-host isolates stacking. */
  function initSectionDepthWash() {
    var main = document.querySelector('main');
    if (!main) return;

    var sections = main.querySelectorAll(':scope > section');
    sections.forEach(function (sec) {
      if (shouldSkipSectionDepthWash(sec)) return;
      if (sec.querySelector(':scope > .section-depth-wash')) return;

      var wash = document.createElement('div');
      wash.className = 'section-depth-wash';
      wash.setAttribute('aria-hidden', 'true');

      var pos = window.getComputedStyle(sec).position;
      if (pos === 'static') sec.style.position = 'relative';

      sec.classList.add('section-depth-host');
      sec.insertBefore(wash, sec.firstChild);
      relocateFadeClassesToContentRoot(sec);

      Array.prototype.forEach.call(sec.children, function (ch) {
        if (ch.classList.contains('section-depth-wash')) return;
        var cs = window.getComputedStyle(ch);
        if (cs.position === 'static') ch.style.position = 'relative';
        var zi = cs.zIndex === 'auto' ? null : parseInt(cs.zIndex, 10);
        if (zi === null || isNaN(zi) || zi < 1) ch.style.zIndex = '1';
      });
    });
  }

  function initSubtleCardMotion() {
    if (prefersReducedMotion()) return;
    var cards = document.querySelectorAll(
      '.card, .case-study-card, .service-card, .case-study-preview, .methodology-card'
    );
    if (!cards.length || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('reveal-ready');
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
    );

    cards.forEach(function (el) {
      if (el.closest('.site-header') || el.closest('.site-footer')) return;
      el.classList.add('reveal-card');
      io.observe(el);
    });
  }

  function run() {
    initFooterStarfield();
    initNavCurrentPage();
    initMobileNavDismiss();
    initSmoothHashLinks();
    initSectionDepthWash();
    initSubtleCardMotion();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
