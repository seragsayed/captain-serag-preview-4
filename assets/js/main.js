(function () {
  var nav = document.getElementById('nav');
  var onScroll = function () {
    if (window.scrollY > 24) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var items = document.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  items.forEach(function (el) { io.observe(el); });
})();

(function () {
  var v = document.getElementById('reelVideo');
  if (!v) return;
  var btn = document.getElementById('reelSound');
  var src = v.getAttribute('data-src');
  var started = false;

  function start() {
    if (started || !src) return;
    started = true;
    v.src = src;
    v.load();
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { start(); io.disconnect(); }
      });
    }, { rootMargin: '250px 0px', threshold: 0.1 });
    io.observe(v);
  } else {
    start();
  }

  if (btn) {
    btn.addEventListener('click', function () {
      start();
      var willUnmute = v.muted;
      v.muted = !willUnmute;
      if (willUnmute) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
      btn.setAttribute('aria-pressed', willUnmute ? 'true' : 'false');
      btn.setAttribute('aria-label', willUnmute ? 'كتم الصوت' : 'تشغيل الصوت');
    });
  }
})();

(function () {
  var row = document.querySelector('.nav-row');
  if (!row) return;
  var sync = function () {
    if (row.scrollWidth > row.clientWidth + 2) row.classList.add('is-scroll');
    else row.classList.remove('is-scroll');
  };
  sync();
  window.addEventListener('resize', sync, { passive: true });
  window.addEventListener('load', sync);
})();

(function () {
  var sw = document.querySelector('.lang-switch');
  if (sw) {
    sw.addEventListener('click', function () {
      try { localStorage.setItem('cs-lang', sw.getAttribute('data-lang')); } catch (e) {}
    });
  }
  try {
    var saved = localStorage.getItem('cs-lang');
    var isEn = document.documentElement.lang === 'en';
    if (saved === 'en' && !isEn) location.replace('en.html');
    else if (saved === 'ar' && isEn) location.replace('index.html');
  } catch (e) {}
})();

(function () {
  var root = document.documentElement;
  if (root) root.classList.add('no-copy');

  function isField(el) {
    return !!(el && el.closest && el.closest('input,textarea,select,[contenteditable="true"]'));
  }

  /* --- text selection / copy / cut / drag --- */
  ['selectstart', 'copy', 'cut', 'dragstart'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      if (isField(e.target)) return;
      e.preventDefault();
    }, true);
  });

  /* --- long-press menu (save image, copy, look up, translate) --- */
  document.addEventListener('contextmenu', function (e) {
    if (isField(e.target)) return;
    e.preventDefault();
  }, true);

  /* --- images: no drag, no save --- */
  document.querySelectorAll('img').forEach(function (img) {
    img.setAttribute('draggable', 'false');
    img.addEventListener('dragstart', function (e) { e.preventDefault(); });
  });

  /* --- pinch zoom (iOS Safari ignores user-scalable=no) --- */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
    document.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
  });
  document.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  }, { passive: false });

  /* --- double-tap zoom --- */
  var lastTap = 0;
  document.addEventListener('touchend', function (e) {
    var now = Date.now();
    var t = e.target;
    var interactive = t && t.closest && t.closest('a,button,input,textarea,select,label,video');
    if (!interactive && now - lastTap <= 320) e.preventDefault();
    lastTap = now;
  }, { passive: false });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); }, { passive: false });

  /* --- desktop ctrl/cmd zoom --- */
  document.addEventListener('wheel', function (e) {
    if (e.ctrlKey || e.metaKey) e.preventDefault();
  }, { passive: false });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0', '_'].indexOf(e.key) > -1) e.preventDefault();
  }, true);
})();
