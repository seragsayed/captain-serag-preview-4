/* Hero motion driven by JavaScript (requestAnimationFrame).
   The water photo and the light are STATIC — only the bubbles move.
   This also keeps working when the browser pauses CSS animations
   (Low Power Mode, "Reduce Motion" hard-stop, etc.). */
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

  // freeze the background completely: no CSS animation on the water or the light
  layers.forEach(function (l) { l.style.animation = 'none'; l.style.transform = 'none'; });
  if (ray) { ray.style.animation = 'none'; ray.style.transform = 'none'; }

  // ~65% of the previous speed: calmer, still clearly moving from the first second
  var SPEED = 1.55;

  var bubbles = bubbleEls.map(function (b) {
    var cs = b.style;
    b.style.animation = 'none';
    var dur = num(cs.getPropertyValue('--d'), 8) * SPEED;
    return {
      el: b,
      dur: dur,
      phase: (num(cs.getPropertyValue('--dl'), 0) * SPEED / dur) % 1,
      dx: num(cs.getPropertyValue('--dx'), 12) * 0.6,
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

  var prev = null;
  function frame(now) {
    requestAnimationFrame(frame);
    if (prev === null) { prev = now; return; }
    var dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!visible || document.hidden) return;

    var vh = window.innerHeight || 800;

    for (var j = 0; j < bubbles.length; j++) {
      var b = bubbles[j];
      b.phase += dt / (b.dur * slow);
      if (b.phase >= 1) b.phase -= 1;
      var q = b.phase;
      var y = -1.04 * vh * q + 0.10 * vh;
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
