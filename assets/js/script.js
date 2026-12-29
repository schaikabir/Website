(function () {
  'use strict';

  var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hero background: crossfading excerpts of portfolio photos and video clips
  var heroImages = [
    'assets/img/gallery/dsc06241.jpg',
    'assets/img/gallery/dsc06655.jpg',
    'assets/img/gallery/dsc07348.jpg',
    'assets/img/gallery/dsc06202.jpg',
    'assets/img/gallery/dsc07191.jpg',
    'assets/img/gallery/f0f0582b.jpg',
    'assets/img/gallery/dsc08390.jpg',
    'assets/img/gallery/f3122044.jpg',
    'assets/img/gallery/3161eebb.jpg',
    'assets/img/gallery/dsc07121.jpg',
    'assets/img/gallery/2e32c588.jpg',
    'assets/img/gallery/color-grading.jpg',
    'assets/img/gallery/street-treats-haende.jpg',
    'assets/img/gallery/street-treats-becher.jpg'
  ];
  var heroVideoClips = [
    'assets/video/bg/bg-static.mp4',
    'assets/video/bg/bg-lagos.mp4',
    'assets/video/bg/bg-cinematic.mp4',
    'assets/video/bg/bg-showreel.mp4',
    'assets/video/bg/bg-reelalt.mp4',
    'assets/video/bg/bg-timeline.mp4',
    'assets/video/bg/bg-documentary.mp4',
    'assets/video/bg/bg-street-treats.mp4',
    'assets/video/bg/bg-sanfluence.mp4'
  ];
  var heroBg = document.getElementById('heroBg');
  if (heroBg) {
    var heroMedia = heroImages.map(function (src) { return { type: 'image', src: src }; });
    if (!prefersReducedMotion) {
      heroMedia = heroMedia.concat(heroVideoClips.map(function (src) { return { type: 'video', src: src }; }));
    }

    // Shared draw order: every slot pulls its next media item from this
    // single shuffled queue, so nothing shows in two slots at once.
    function shuffle(arr) {
      var a = arr.slice();
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
      }
      return a;
    }
    var drawQueue = shuffle(heroMedia);
    var drawIndex = 0;
    function nextMedia() {
      if (drawIndex >= drawQueue.length) {
        drawQueue = shuffle(heroMedia);
        drawIndex = 0;
      }
      return drawQueue[drawIndex++];
    }

    function renderMedia(layerEl, media) {
      layerEl.innerHTML = '';
      var el;
      if (media.type === 'video') {
        el = document.createElement('video');
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.preload = 'auto';
        el.src = media.src;
      } else {
        el = document.createElement('img');
        el.alt = '';
        el.src = media.src;
      }
      layerEl.appendChild(el);
      if (media.type === 'video') {
        var playPromise = el.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});
      }
    }

    function pauseLayerVideo(layerEl) {
      var v = layerEl.querySelector('video');
      if (v) v.pause();
    }

    var slots = Array.prototype.slice.call(heroBg.querySelectorAll('.hero-bg-slot')).filter(function (slot) {
      return slot.offsetParent !== null;
    });
    slots.forEach(function (slot, i) {
      var layers = slot.querySelectorAll('.hero-bg-layer');
      renderMedia(layers[0], nextMedia());
      slot._activeLayer = 0;

      setTimeout(function () {
        layers[0].classList.add('is-active');
      }, 200 + i * 150);

      if (prefersReducedMotion) return;

      setInterval(function () {
        var nextLayerIndex = slot._activeLayer === 0 ? 1 : 0;
        renderMedia(layers[nextLayerIndex], nextMedia());
        layers[nextLayerIndex].classList.add('is-active');
        layers[slot._activeLayer].classList.remove('is-active');
        pauseLayerVideo(layers[slot._activeLayer]);
        slot._activeLayer = nextLayerIndex;
      }, 6000 + i * 1400);
    });
  }

  // Video cards: play a muted preview on hover (pointer devices only)
  var canHoverPreview = window.matchMedia('(hover: hover)').matches && !prefersReducedMotion;
  if (canHoverPreview) {
    document.querySelectorAll('.video-card').forEach(function (card) {
      var preview = card.querySelector('.video-card-preview');
      if (!preview) return;

      card.addEventListener('mouseenter', function () {
        if (!preview.getAttribute('src')) {
          preview.setAttribute('src', preview.getAttribute('data-src'));
        }
        card.classList.add('is-previewing');
        var playPromise = preview.play();
        if (playPromise && playPromise.catch) playPromise.catch(function () {});
      });

      card.addEventListener('mouseleave', function () {
        card.classList.remove('is-previewing');
        preview.pause();
        preview.currentTime = 0;
      });
    });
  }

  // Touch devices (no hover): auto-play a tiny muted teaser on the featured banner while it is on screen
  var saveData = navigator.connection && navigator.connection.saveData;
  if (!canHoverPreview && !prefersReducedMotion && !saveData && 'IntersectionObserver' in window) {
    var featured = document.querySelector('.video-card.is-featured');
    var teaser = featured && featured.querySelector('.video-card-preview');
    if (teaser) {
      var teaserTimer = null;
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          clearTimeout(teaserTimer);
          if (entry.isIntersecting) {
            // short delay so the title card in the thumbnail can be read first
            teaserTimer = setTimeout(function () {
              if (!teaser.getAttribute('src')) {
                teaser.setAttribute('src', teaser.getAttribute('data-mobile-src') || teaser.getAttribute('data-src'));
              }
              featured.classList.add('is-previewing');
              var pp = teaser.play();
              if (pp && pp.catch) pp.catch(function () {});
            }, 1500);
          } else {
            featured.classList.remove('is-previewing');
            teaser.pause();
          }
        });
      }, { threshold: 0.6 }).observe(featured);
    }
  }

  // Scroll reveal: content blurs in as it enters the viewport (skipped for reduced motion)
  if (document.documentElement.classList.contains('js')) {
    var revealEls = Array.prototype.slice.call(document.querySelectorAll(
      '.work .eyebrow, .work .section-title, .work .section-sub, .video-card, .about-image, .about-text, .contact-inner'
    ));
    if ('IntersectionObserver' in window) {
      var cardIndex = 0;
      revealEls.forEach(function (el) {
        el.classList.add('reveal');
        if (el.classList.contains('video-card')) {
          el.style.setProperty('--reveal-delay', (el.classList.contains('is-featured') ? 0 : (cardIndex % 4) * 110) + 'ms');
          cardIndex++;
        } else if (el.classList.contains('section-title')) {
          el.style.setProperty('--reveal-delay', '80ms');
        } else if (el.classList.contains('section-sub')) {
          el.style.setProperty('--reveal-delay', '160ms');
        }
      });
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
      revealEls.forEach(function (el) { revealObserver.observe(el); });
    }
  }

  // Footer year
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Sticky header shadow/background on scroll
  var header = document.getElementById('siteHeader');
  function onScroll() {
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobile nav toggle
  var navToggle = document.getElementById('navToggle');
  var mobileNav = document.getElementById('mobileNav');
  navToggle.addEventListener('click', function () {
    var isOpen = mobileNav.classList.toggle('is-open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
    navToggle.setAttribute('aria-label', isOpen ? 'Menü schließen' : 'Menü öffnen');
  });
  mobileNav.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      mobileNav.classList.remove('is-open');
      navToggle.setAttribute('aria-expanded', 'false');
      navToggle.setAttribute('aria-label', 'Menü öffnen');
    });
  });

  // Video lightbox
  var lightbox = document.getElementById('lightbox');
  var lightboxVideo = document.getElementById('lightboxVideo');
  var lightboxTitle = document.getElementById('lightboxTitle');
  var lightboxDownload = document.getElementById('lightboxDownload');
  var lightboxClose = document.getElementById('lightboxClose');
  var lastFocused = null;

  function openLightbox(src, title) {
    lastFocused = document.activeElement;
    lightboxVideo.setAttribute('src', src);
    lightboxTitle.textContent = title || '';
    lightboxDownload.setAttribute('href', src);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lightboxVideo.pause();
    lightboxVideo.removeAttribute('src');
    lightboxVideo.load();
    if (lastFocused) lastFocused.focus();
  }

  document.querySelectorAll('.video-card').forEach(function (card) {
    card.addEventListener('click', function () {
      var meta = card.getAttribute('data-meta');
      var label = card.getAttribute('data-title') + (meta ? ' \u2014 ' + meta : '');
      openLightbox(card.getAttribute('data-video'), label);
    });
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', function (e) {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lightbox.classList.contains('is-open')) {
      closeLightbox();
    }
    // simple focus trap while lightbox is open
    if (e.key === 'Tab' && lightbox.classList.contains('is-open')) {
      var focusable = lightbox.querySelectorAll('button, a[href], video');
      var first = focusable[0];
      var last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  // Contact form: builds a mailto: link, nothing is sent to any server
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    var cfError = document.getElementById('cfError');
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var fields = ['cfName', 'cfEmail', 'cfMsg'].map(function (id) { return document.getElementById(id); });
      var ok = true;
      fields.forEach(function (f) {
        var valid = f.value.trim() !== '' && (f.type !== 'email' || /^\S+@\S+\.\S+$/.test(f.value.trim()));
        f.setAttribute('aria-invalid', valid ? 'false' : 'true');
        if (!valid) ok = false;
      });
      cfError.hidden = ok;
      if (!ok) { fields.filter(function (f) { return f.getAttribute('aria-invalid') === 'true'; })[0].focus(); return; }
      var subject = 'Anfrage über byschai.de von ' + fields[0].value.trim();
      var body = fields[2].value.trim() + '\n\n\u2014\n' + fields[0].value.trim() + '\n' + fields[1].value.trim();
      window.location.href = 'mailto:Kabir.Schai@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    });
  }
})();
