/* ============================================================
   STORY.JS — Photography Story Framework
   Handles: parallax cover + banners, scroll progress, reveal animations,
            nav scroll state, lightbox, lazy loading
   ============================================================ */

(function () {
  'use strict';

  /* ── Utilities ── */
  const qs  = (sel, ctx = document) => ctx.querySelector(sel);
  const qsa = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ── 1. Reading progress bar ── */
  function initProgress() {
    const bar = qs('#progress-bar');
    if (!bar) return;

    function update() {
      const scrolled = window.scrollY;
      const total    = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = total > 0 ? (scrolled / total * 100) + '%' : '0%';
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ── 2. Sticky nav: add .scrolled after cover ── */
  function initNav() {
    const nav   = qs('.story-nav');
    const cover = qs('.story-cover');
    if (!nav) return;

    function update() {
      const threshold = cover ? cover.offsetHeight * 0.55 : 80;
      nav.classList.toggle('scrolled', window.scrollY > threshold);
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ── 3. Parallax: cover + banners ── */
  function initParallax() {
    // Respect reduced-motion preference
    const motionOk = window.matchMedia('(prefers-reduced-motion: no-preference)');
    if (!motionOk.matches) return;

    // 3a. Cover: bg drifts at ~half scroll speed (desktop only)
    const cover = qs('.story-cover');
    const coverBg = cover && qs('.cover-bg', cover);
    const wide = window.matchMedia('(min-width: 768px)');

    // 3b. Banners: .section-banner > .banner-bg. The image is 140% tall
    //     (20% spare above and below) and is shifted so that it traverses
    //     exactly that spare while the banner crosses the viewport.
    const banners = qsa('.section-banner').map(sec => ({ sec, bg: qs('.banner-bg', sec) }))
                                           .filter(b => b.bg);

    if (!(coverBg && wide.matches) && !banners.length) return;

    function update() {
      const vh = window.innerHeight;

      if (coverBg && wide.matches && window.scrollY <= cover.offsetHeight) {
        coverBg.style.transform = `scale(1.06) translateY(${window.scrollY * 0.45}px)`;
      }

      banners.forEach(({ sec, bg }) => {
        const r = sec.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;           // off-screen
        const spare = r.height * 0.2;                      // 20% each side
        const delta = (r.top + r.height / 2) - vh / 2;     // + below centre, - above
        const range = (vh + r.height) / 2;
        const shift = Math.max(-spare, Math.min(spare, -delta / range * spare));
        bg.style.transform = `translate3d(0, ${shift.toFixed(1)}px, 0)`;
      });
    }

    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ── 4. Scroll-reveal ── */
  function initReveal() {
    const elements = qsa('.reveal');
    if (!elements.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    elements.forEach(el => io.observe(el));
  }

  /* ── 5. Lazy image loading ── */
  function initLazyImages() {
    const lazyImgs = qsa('img[data-src]');
    if (!lazyImgs.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const img = entry.target;
            img.src = img.dataset.src;
            if (img.dataset.srcset) img.srcset = img.dataset.srcset;
            img.removeAttribute('data-src');
            img.removeAttribute('data-srcset');
            io.unobserve(img);
          }
        });
      },
      { rootMargin: '300px 0px' }
    );

    lazyImgs.forEach(img => io.observe(img));
  }

  /* ── 6. Lightbox ── */
  function initLightbox() {
    const lightbox = qs('#lightbox');
    if (!lightbox) return;

    const lbImg     = qs('#lightbox img', lightbox) || (() => {
      const i = document.createElement('img');
      lightbox.appendChild(i);
      return i;
    })();
    const lbCaption = qs('#lightbox-caption');
    const lbClose   = qs('#lightbox-close');

    function open(src, caption) {
      lbImg.src = src;
      if (lbCaption) lbCaption.textContent = caption || '';
      lightbox.classList.add('open');
      document.body.style.overflow = 'hidden';
    }

    function close() {
      lightbox.classList.remove('open');
      document.body.style.overflow = '';
      // Clear src after transition to avoid flash on next open
      setTimeout(() => { lbImg.src = ''; }, 300);
    }

    // Click on any .lightbox-trigger image
    document.addEventListener('click', e => {
      const trigger = e.target.closest('.lightbox-trigger');
      if (trigger) {
        const img = trigger.tagName === 'IMG' ? trigger : qs('img', trigger);
        if (!img) return;
        const src     = img.dataset.full || img.src;
        const caption = trigger.dataset.caption || img.alt || '';
        open(src, caption);
      }
    });

    // Close on overlay click or close button
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) close();
    });
    if (lbClose) lbClose.addEventListener('click', close);

    // Close on Escape
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && lightbox.classList.contains('open')) close();
    });
  }

  /* ── 7. Cover scroll hint — hide after first scroll ── */
  function initScrollHint() {
    const hint = qs('.scroll-hint');
    if (!hint) return;

    function hide() {
      hint.style.opacity = '0';
      hint.style.pointerEvents = 'none';
      window.removeEventListener('scroll', hide);
    }

    window.addEventListener('scroll', hide, { passive: true });
  }

  /* ── 8. Smooth grid item heights equalisation for duo sections ── */
  function initDuoHeights() {
    const duos = qsa('.section-duo');

    function equalise() {
      duos.forEach(duo => {
        const photo = qs('.duo-photo img', duo);
        const text  = qs('.duo-text', duo);
        if (!photo || !text) return;
        // Reset so we can measure naturally
        photo.style.height = '';
      });
    }

    window.addEventListener('resize', equalise, { passive: true });
  }

  /* ── 9. Optional: simple keyboard navigation for lightbox ── */
  function initLightboxKeyboard() {
    const lightbox = qs('#lightbox');
    if (!lightbox) return;

    const allTriggers = () => qsa('.lightbox-trigger');

    document.addEventListener('keydown', e => {
      if (!lightbox.classList.contains('open')) return;

      const triggers = allTriggers();
      const lbImg    = qs('#lightbox img', lightbox);
      if (!lbImg) return;

      const currentSrc = lbImg.src;
      const currentIdx = triggers.findIndex(t => {
        const img = t.tagName === 'IMG' ? t : qs('img', t);
        return img && (img.dataset.full || img.src) === currentSrc;
      });

      if (e.key === 'ArrowRight') {
        const next = triggers[currentIdx + 1];
        if (next) next.click();
      } else if (e.key === 'ArrowLeft') {
        const prev = triggers[currentIdx - 1];
        if (prev) prev.click();
      }
    });
  }

  /* ── Boot ── */
  function init() {
    initProgress();
    initNav();
    initParallax();
    initReveal();
    initLazyImages();
    initLightbox();
    initScrollHint();
    initDuoHeights();
    initLightboxKeyboard();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
