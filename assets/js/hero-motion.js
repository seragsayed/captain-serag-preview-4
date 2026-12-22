/* Hero motion driven by JavaScript (requestAnimationFrame).
   Takes over from the CSS animations on the water background, so the hero
   keeps moving even when CSS animations are paused by the browser
   (Low Power Mode, "Reduce Motion" hard-stop, etc.).

   Motion rules:
   - the water texture flows in ONE direction only: straight up, constant
     speed, seamless loop (the tile is a mirrored double, so it repeats with
     no seam and no jump).
   - no horizontal movement of the water at all.
   - bubbles rise upward with a very small sideways wobble.
   - a soft light beam from the top drifts slowly downward.
   - light scroll link: bubbles pick up a little speed while scrolling and
     settle back afterwards. */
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

  // --- water: seamless upward scroll, measured in pixels of the tile ---
  var IMG = 'assets/img/water-seamless.jpg';
  var natW = 620, natH = 2176;
  var probe = new Image();
  probe.onload = function () {
    natW = probe.naturalWidth || natW;
    natH = probe.naturalHeight || natH;
    measure();
  };
  probe.src = IMG;

  var layerState = layers.map(function (l, i) {
    l.style.backgroundPosition = 'center top';
    return { el: l, tile: 0, off: i ? 820 : 0, speed: i ? 26 : 40 }; // px per second, upward
  });

  function measure() {
    var vh = window.innerHeight || 800;
    layerState.forEach(function (s) {
      var w = s.el.offsetWidth || window.innerWidth * 1.2;
      // one half of the mirrored tile fills exactly one screen height, so the
      // texture keeps the same scale it had before (full photo, not zoomed)
      var renderedW = natW * 2 * vh / natH;
      if (!renderedW || !isFinite(renderedW)) renderedW = w;
      s.el.style.backgroundSize = (renderedW / w * 100).toFixed(2) + '% auto';
      s.tile = renderedW * (natH / natW);           // = 2 * vh
      s.el.style.height = Math.round(vh + s.tile + 40) + 'px';
      s.off = s.off % s.tile;
    });
  }
  measure();
  window.addEventListener('resize', measure);

  var bubbles = bubbleEls.map(function (b) {
    var cs = b.style;
    b.style.animation = 'none';
    var dur = num(cs.getPropertyValue('--d'), 8);
    return {
      el: b,
      dur: dur,
      phase: (num(cs.getPropertyValue('--dl'), 0) / dur) % 1,
      dx: num(cs.getPropertyValue('--dx'), 12) * 0.6, // very small sideways wobble
      mul: cs.getPropertyValue('--o') ? num(cs.getPropertyValue('--o'), 1) : 1
    };
  });

  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var slow = reduce ? 1.7 : 1;

  var visible = true;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { visible = en.isIntersecting; });
    }, { rootMargin: '120px' }).observe(root);
  }

  // light scroll link: a short speed boost while the page is scrolling
  var scrollY = window.pageYOffset || 0;
  var lastScrollY = scrollY;
  var boost = 0;
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset || 0;
    var dy = Math.abs(y - lastScrollY);
    lastScrollY = y;
    scrollY = y;
    boost = Math.min(1.6, boost + dy / 25);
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

    boost *= Math.pow(0.94, dt * 60);
    var speed = 1 + boost * 0.9;
    var parallax = scrollY * 0.28;

    // soft light beam: slow downward drift, only a whisper of sideways sway
    if (ray) {
      var rp = (2 * Math.PI * t) / (24 * slow);
      var rx = Math.sin(rp) * 2.5;
      var ry = (0.5 - 0.5 * Math.cos(rp)) * 3.5;
      var rsc = 1 + 0.06 * (0.5 - 0.5 * Math.cos(rp));
      var rop = 0.7 + 0.22 * (0.5 + 0.5 * Math.sin(rp + 1.1));
      ray.style.transform = 'translate3d(' + rx.toFixed(2) + '%,' + ry.toFixed(2) + '%,0) scale(' + rsc.toFixed(4) + ')';
      ray.style.opacity = rop.toFixed(3);
    }

    // water: up only, constant speed, wraps after exactly one tile
    for (var i = 0; i < layerState.length; i++) {
      var s = layerState[i];
      s.off = (s.off + (s.speed / slow) * dt) % s.tile;
      s.el.style.transform = 'translate3d(0,' + (-s.off).toFixed(1) + 'px,0)';
    }

    // bubbles: always rising
    for (var j = 0; j < bubbles.length; j++) {
      var b = bubbles[j];
      b.phase += (dt * speed) / (b.dur * slow);
      if (b.phase >= 1) b.phase -= 1;
      var q = b.phase;
      var y = -1.04 * vh * q + 0.10 * vh - parallax;
      var x = b.dx * Math.sin(2 * Math.PI * q);
      var sc = 0.8 + 0.35 * q;
      var o;
      if (q < 0.1) o = (q / 0.1) * 0.85;
      else if (q > 0.88) o = 0.5 * (1 - (q - 0.88) / 0.12);
      else o = 0.85 - 0.35 * ((q - 0.1) / 0.78);
      o = o * b.mul;
      b.el.style.transform =
        'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ')';
      b.el.style.opacity = Math.max(0, Math.min(1, o)).toFixed(3);
    }
  }
  requestAnimationFrame(frame);
})();
