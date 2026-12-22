/* Hero motion driven by JavaScript (requestAnimationFrame).
   Takes over from the CSS animations on the water background, so the hero
   keeps moving even when CSS animations are paused by the browser
   (Low Power Mode, "Reduce Motion" hard-stop, etc.).
   Adds: a slow soft light beam from the top, and a light scroll parallax
   (bubbles speed up a little while you scroll and settle back after). */
(function () {
  var root = document.querySelector('.hero-bg--water');
  if (!root || !window.requestAnimationFrame) return;

  var layers = [].slice.call(root.querySelectorAll('.water-layer'));
  var ray = root.querySelector('.sun-ray');
  var bubbleEls = [].slice.call(root.querySelectorAll('.bubble'));

  function num(v, def) {
    var f = parseFloat(String(v || '').replace(/[^\d.\-]/g, ''));
    return isNaN(f) ? def : f;
  }

  layers.forEach(function (l) { l.style.animation = 'none'; });
  if (ray) ray.style.animation = 'none';

  var bubbles = bubbleEls.map(function (b) {
    var cs = b.style;
    b.style.animation = 'none';
    var dur = num(cs.getPropertyValue('--d'), 8);
    return {
      el: b,
      dur: dur,
      phase: (num(cs.getPropertyValue('--dl'), 0) / dur) % 1,
      dx: num(cs.getPropertyValue('--dx'), 12),
      mul: cs.getPropertyValue('--o') ? num(cs.getPropertyValue('--o'), 1) : 1
    };
  });

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var slow = reduce ? 1.6 : 1;

  var visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible = en.isIntersecting; });
    }, { rootMargin: '120px' }).observe(root);
  }

  // scroll: bubbles pick up a little speed while scrolling, then settle back
  var scrollY = window.pageYOffset || 0;
  var lastScrollY = scrollY;
  var boost = 0;
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || 0;
    var dy = Math.abs(y - lastScrollY);
    lastScrollY = y;
    scrollY = y;
    boost = Math.min(1.8, boost + dy / 25);
  }, { passive: true });

  var start = null;
  var prev = null;

  function frame(now) {
    requestAnimationFrame(frame);
    if (start === null) { start = now; prev = now; }
    var dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!visible || document.hidden) return;

    var t = (now - start) / 1000;
    var vh = window.innerHeight || 800;

    // slow decay of the scroll boost
    boost *= Math.pow(0.94, dt * 60);
    var speed = 1 + boost * 0.9;
    var parallax = scrollY * 0.28;

    // soft light beam from the top
    if (ray) {
      var rp = (2 * Math.PI * t) / (19 * slow);
      var rx = Math.sin(rp) * 9;            // % drift
      var rsc = 1 + 0.05 * (0.5 - 0.5 * Math.cos(rp * 1.0));
      var rop = 0.72 + 0.22 * (0.5 + 0.5 * Math.sin(rp + 1.1));
      ray.style.transform = 'translate3d(' + rx.toFixed(2) + '%,0,0) scale(' + rsc.toFixed(4) + ')';
      ray.style.opacity = rop.toFixed(3);
    }

    for (var i = 0; i < layers.length; i++) {
      var dur = (i === 0 ? 11 : 14) * slow;
      var p = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / dur + (i ? Math.PI : 0));
      var sc, tx, ty;
      if (i === 0) { sc = 1.06 + 0.12 * p; tx = -2.2 + 4.6 * p; ty = 1.6 - 4.2 * p; }
      else { sc = 1.22 - 0.15 * p; tx = 2.4 - 4.8 * p; ty = -1.6 + 3.8 * p; }
      layers[i].style.transform =
        'translate3d(' + tx.toFixed(2) + '%,' + ty.toFixed(2) + '%,0) scale(' + sc.toFixed(4) + ')';
    }

    for (var j = 0; j < bubbles.length; j++) {
      var b = bubbles[j];
      b.phase += (dt * speed) / (b.dur * slow);
      if (b.phase >= 1) b.phase -= 1;
      var q = b.phase;
      var y = -1.04 * vh * q + 0.10 * vh - parallax;
      var x = b.dx * Math.sin(2 * Math.PI * q);
      var s = 0.8 + 0.35 * q;
      var o;
      if (q < 0.1) o = (q / 0.1) * 0.85;
      else if (q > 0.88) o = 0.5 * (1 - (q - 0.88) / 0.12);
      else o = 0.85 - 0.35 * ((q - 0.1) / 0.78);
      o = o * b.mul;
      b.el.style.transform =
        'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(1) + 'px,0) scale(' + s.toFixed(3) + ')';
      b.el.style.opacity = Math.max(0, Math.min(1, o)).toFixed(3);
    }
  }
  requestAnimationFrame(frame);
})();
