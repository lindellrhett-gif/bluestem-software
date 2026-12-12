/* Inner pages (services, work): a short prairie strip on top, then the page goes into the soil.
   Needs prairie.js (window.Prairie). The canvas can set data-seed to vary the grass per page. */
(function () {
  'use strict';
  var y = document.getElementById('y');
  if (y) y.textContent = new Date().getFullYear();
  document.documentElement.style.setProperty('--grain', 'url(' + Prairie.grainURL() + ')');

  var canvas = document.getElementById('scene'), seed = +(canvas.getAttribute('data-seed') || 16);
  var scene = Prairie.mount(canvas, function (w, h) {
    if (w < 980) return {
      seed: seed, horizon: 1 - 96 / h, sun: { x: 0.78, y: 1 - 190 / h, r: 0.06 }, clouds: { from: 0.4, to: 1, n: 3, y0: 1 - 214 / h, y1: 1 - 168 / h },
      elevator: { x: 0.62, size: 0.06 }, trees: [[0.36, 0.5], [0.86, 1]],
      stalks: [{ from: -0.12, to: 0.5, count: 34, min: 0.16, max: 0.34, ramp: 0.55, rise: 'left', dir: 1 }]
    };
    return {
      seed: seed, horizon: 1 - 120 / h, sun: { x: w < 1180 ? 0.2 : 0.3, y: 0.4, r: 0.12 }, clouds: { from: 0.02, to: w < 1180 ? 0.34 : 0.46, n: 5 },
      elevator: { x: 0.9, size: 0.09 }, trees: [[0.42, 0.52], [0.62, 0.8]],
      stalks: [{ from: -0.05, to: 0.4, count: 38, min: 0.46, max: 1.12, ramp: 0.62, rise: 'left', dir: 1 }]
    };
  });

  /* the same pause choice as the homepage */
  var motion = document.getElementById('motion'), still = false;
  try { still = localStorage.getItem('bluestem-wind') === 'off'; } catch (e) {}
  function setStill(on) { still = on; scene.setPaused(on); motion.textContent = on ? 'Play wind' : 'Pause wind'; }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    motion.hidden = false;
    if (still) setStill(true);
    motion.addEventListener('click', function () {
      setStill(!still);
      try { localStorage.setItem('bluestem-wind', still ? 'off' : 'on'); } catch (e) {}
    });
  }

  /* nav turns navy once the soil reaches it */
  var nav = document.getElementById('nav'), under = document.getElementById('under');
  var theme = document.querySelector('meta[name="theme-color"]'), wasDark = null, queued = false;
  function sync() {
    queued = false;
    var dark = under.getBoundingClientRect().top <= nav.offsetHeight + 2;
    if (dark !== wasDark) { wasDark = dark; nav.classList.toggle('dark', dark); theme.setAttribute('content', dark ? '#142346' : '#fbf3e4'); }
    nav.classList.toggle('stuck', window.scrollY > 6);
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(sync); } }, { passive: true });
  window.addEventListener('resize', sync);
  sync();
})();
