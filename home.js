/* Homepage behavior: the prairie strip, the roots that grow as you scroll, and the app rows.
   Needs prairie.js (window.Prairie). */
(function () {
  'use strict';
  var clamp = Prairie.clamp;
  document.getElementById('y').textContent = new Date().getFullYear();
  document.documentElement.style.setProperty('--grain', 'url(' + Prairie.grainURL() + ')');

  /* prairie strip: the tall clump on the left is the plant whose roots run down the page */
  var scene = Prairie.mount(document.getElementById('scene'), function (w, h) {
    if (w < 980) return {
      seed: 16, horizon: 1 - 112 / h, sun: { x: 0.3, y: 1 - 226 / h, r: 0.07 }, clouds: { from: 0.3, to: 1, n: 4, y0: 1 - 262 / h, y1: 1 - 200 / h },
      elevator: { x: 0.8, size: 0.07 }, trees: [[0.5, 0.74], [0.88, 1]],
      stalks: [{ from: -0.12, to: 0.56, count: 42, min: 0.2, max: 0.47, ramp: 0.55, rise: 'left', dir: 1 }]
    };
    return {
      seed: 16, horizon: 1 - 140 / h, sun: { x: w < 1180 ? 0.18 : 0.31, y: 0.36, r: 0.14 }, clouds: { from: 0.02, to: w < 1180 ? 0.34 : 0.5, n: 6 },
      elevator: { x: 0.87, size: 0.1 }, trees: [[0.42, 0.52], [0.6, 0.8], [0.9, 1]],
      stalks: [{ from: -0.05, to: 0.44, count: 42, min: 0.5, max: 1.22, ramp: 0.62, rise: 'left', dir: 1 }]
    };
  });

  /* the grass never stops on its own, so give people a way to stop it; the choice is remembered */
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

  /* ---------- roots and soil ruler ---------- */
  var under = document.getElementById('under'), svg = document.getElementById('roots'), foot = document.getElementById('foot');
  var nav = document.getElementById('nav'), NS = 'http://www.w3.org/2000/svg', paths = [];
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var theme = document.querySelector('meta[name="theme-color"]'), wasDark = null;

  function add(d, width, color, opacity, y0, y1) {
    var p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color);
    p.setAttribute('stroke-width', width.toFixed(2)); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('opacity', opacity);
    svg.appendChild(p);
    /* the dash is pushed back a little further than the path is long, so an undrawn root shows no round cap */
    var len = p.getTotalLength(), pad = width + 1;
    p.style.strokeDasharray = len.toFixed(1) + ' ' + (len + pad * 2 + 2).toFixed(1);
    paths.push({ el: p, len: len + pad, y0: y0, y1: y1, last: -1 });
  }
  function smoothPath(pts) {
    var d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1), i;
    for (i = 1; i < pts.length - 1; i++) d += ' Q' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + ((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1) + ' ' + ((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1);
    return d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + pts[pts.length - 1][1].toFixed(1);
  }

  function build() {
    var W = under.clientWidth, full = under.clientHeight, narrow = W < 760, R = Prairie.rng(77), i, y;
    var H = full - foot.offsetHeight - 14;            /* roots and ruler stop above the footer */
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    paths = [];
    var ur = under.getBoundingClientRect(), rr = under.querySelector('.rail').getBoundingClientRect();
    var cx = rr.left - ur.left + rr.width / 2;
    var zl = narrow ? 22 : Math.max(64, rr.left - ur.left - 26), zr = rr.right - ur.left + (narrow ? 4 : 30);

    /* soil ruler: a tick every half foot, ten feet at the bottom of the page */
    var ft = H / 10.06, g = document.createElementNS(NS, 'g');
    for (var dft = 0.5; dft <= 10; dft += 0.5) {
      var major = dft % 1 === 0, ty = Math.round(dft * ft) + 0.5;
      var ln = document.createElementNS(NS, 'line');
      ln.setAttribute('x1', 0); ln.setAttribute('x2', major ? 18 : 9); ln.setAttribute('y1', ty); ln.setAttribute('y2', ty);
      ln.setAttribute('stroke', 'rgba(251,243,228,' + (major ? 0.6 : 0.3) + ')'); ln.setAttribute('stroke-width', 1.5);
      g.appendChild(ln);
      if (major) {
        var tx = document.createElementNS(NS, 'text');
        tx.setAttribute('x', narrow ? 3 : 26); tx.setAttribute('y', narrow ? ty - 7 : ty + 4);
        tx.textContent = dft + ' ft'; g.appendChild(tx);
      }
    }
    svg.appendChild(g);

    /* sod: short roots under the whole grass line */
    for (var x = 6; x < W; x += 9 + R() * 16) {
      var near = Math.exp(-Math.pow((x - cx) / (narrow ? 70 : 240), 2));
      var sl = 12 + R() * 34 + near * 60, sx = (R() - 0.5) * 16;
      add('M' + x.toFixed(1) + ' 0 q' + (sx * 0.2).toFixed(1) + ' ' + (sl * 0.5).toFixed(1) + ' ' + sx.toFixed(1) + ' ' + sl.toFixed(1), 0.9 + near * 0.8, '#e9c98f', 0.3 + near * 0.3, 0, sl);
    }

    /* main roots: the middle ones go deepest */
    var n = narrow ? 3 : 6, depths = narrow ? [0.6, 0.99, 0.34] : [0.3, 0.52, 0.99, 0.76, 0.42, 0.2];
    var cols = ['#f3e4c6', '#e9c98f', '#dd9a5c'];
    /* on a narrow rail the fan and the meander shrink, so no root runs flat against the edge of its zone */
    var half = (zr - zl) / 2, zc = narrow ? cx : (zl + zr) / 2, fan = narrow ? 13 : Math.min(46, half * 0.29), sway = narrow ? 1 : Math.min(1, half / 160);
    for (i = 0; i < n; i++) {
      var slot = i - (n - 1) / 2, depth = depths[i] * H;
      var x0 = cx + slot * (narrow ? 5 : 7), xe = clamp(zc + slot * fan, zl + 4, zr - 4);
      var amp = (narrow ? 6 + R() * 6 : 22 + R() * 26) * sway, f = 0.0028 + R() * 0.0032, ph = R() * 6.28, f2 = 0.009 + R() * 0.006, ph2 = R() * 6.28, pts = [];
      for (y = 0; y <= depth; y += 34) {
        var t = y / depth;
        pts.push([clamp(x0 + (xe - x0) * Math.pow(t, 0.5) + (amp * Math.sin(y * f + ph) + amp * 0.32 * Math.sin(y * f2 + ph2)) * Math.min(1, y / 240) * (1 - 0.3 * t), zl, zr), y]);
      }
      for (var c = 0; c < pts.length - 1; c += 6) {
        var seg = pts.slice(c, c + 7);
        add(smoothPath(seg), (narrow ? 2.6 : 3.8) * (1 - 0.68 * c / pts.length), cols[0], 0.92, seg[0][1], seg[seg.length - 1][1]);
      }
      for (var k = 2; k < pts.length - 1; k += 1 + Math.floor(R() * 2.3)) {
        var p0 = pts[k], tt = p0[1] / depth, side = R() < 0.5 ? -1 : 1;
        if (p0[0] - zl < 24) side = 1;
        if (zr - p0[0] < 24 && narrow) side = -1;
        var len = (narrow ? 12 + R() * 22 : 34 + R() * 120) * (1 - 0.45 * tt), th = 0.3 + R() * 0.85;
        var ex = clamp(p0[0] + side * len * Math.cos(th), narrow ? zl : Math.max(62, zl - 22), zr + (narrow ? 8 : 46)), ey = Math.min(p0[1] + len * Math.sin(th) + 8, H);
        var qx = p0[0] + side * len * 0.5, qy = p0[1] + len * 0.1, col = cols[1 + (R() < 0.35 ? 1 : 0)];
        add('M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' Q' + qx.toFixed(1) + ' ' + qy.toFixed(1) + ' ' + ex.toFixed(1) + ' ' + ey.toFixed(1), 1.5 - 0.5 * tt, col, 0.62, p0[1], ey);
        var nh = Math.floor(R() * 2.6);
        for (var hh = 0; hh < nh; hh++) {
          var u = 0.4 + R() * 0.6, hx = (1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * qx + u * u * ex, hy = (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * qy + u * u * ey;
          var hl = 8 + R() * 22, hd = side * hl * (R() - 0.25);
          add('M' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ' q' + (hd * 0.2).toFixed(1) + ' ' + (hl * 0.5).toFixed(1) + ' ' + hd.toFixed(1) + ' ' + hl.toFixed(1), 0.85, col, 0.42, hy, hy + hl);
        }
      }
    }
    grow();
  }

  /* draw each root as far as the bottom of the window has reached */
  function grow() {
    var top = under.getBoundingClientRect().top, front = window.innerHeight * 0.92 - top;
    var dark = top <= nav.offsetHeight + 2;
    if (dark !== wasDark) { wasDark = dark; nav.classList.toggle('dark', dark); theme.setAttribute('content', dark ? '#142346' : '#fbf3e4'); }
    nav.classList.toggle('stuck', window.scrollY > 6);
    for (var i = 0; i < paths.length; i++) {
      var p = paths[i], pr = reduce ? 1 : clamp((front - p.y0) / Math.max(60, p.y1 - p.y0), 0, 1);
      if (pr !== p.last) { p.last = pr; p.el.style.strokeDashoffset = (p.len * (1 - pr)).toFixed(1); }
    }
  }

  var queued = false, timer = 0, lastW = 0, lastH = 0;
  window.addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; grow(); }); }
  }, { passive: true });
  function rebuild() {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (under.clientWidth === lastW && Math.abs(under.clientHeight - lastH) < 4) return;
      lastW = under.clientWidth; lastH = under.clientHeight; build();
    }, 140);
  }
  build(); lastW = under.clientWidth; lastH = under.clientHeight;
  if (window.ResizeObserver) new ResizeObserver(rebuild).observe(under); else window.addEventListener('resize', rebuild);

  /* apps: one row open at a time, and the phone preview follows the open or hovered row */
  var rows = [].slice.call(document.querySelectorAll('#acc .row')), shots = [].slice.call(document.getElementById('preview').children), current = 0;
  function show(i) { shots.forEach(function (s, j) { s.classList.toggle('on', j === i); if (j === i) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true'); }); }
  function open(i) {
    current = i;
    rows.forEach(function (r, j) {
      r.classList.toggle('open', j === i);
      r.querySelector('.row-head').setAttribute('aria-expanded', j === i ? 'true' : 'false');
    });
    show(i);
  }
  rows.forEach(function (r, i) {
    var head = r.querySelector('.row-head');
    head.addEventListener('click', function () { open(i); });
    head.addEventListener('mouseenter', function () { show(i); });
    head.addEventListener('mouseleave', function () { show(current); });
  });

  /* contact form: sends to Formspree without leaving the page. Without JavaScript the form posts the normal way. */
  var form = document.getElementById('contact-form');
  if (form && window.fetch && window.FormData) {
    var send = document.getElementById('f-send'), status = document.getElementById('f-status'), done = document.getElementById('contact-sent');
    var sendLabel = send.innerHTML, busy = false, mailUs = 'email rhett@bluestemsoftware.com.';
    var checks = {
      name: function (v) { return v ? '' : 'Enter your name.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address, like name@example.com.'; },
      message: function (v) { return v ? '' : 'Tell us a little about what you need.'; }
    };
    var names = Object.keys(checks);
    form.noValidate = true;                      /* errors are shown next to each field instead of in browser bubbles */

    function mark(name, msg) {
      var input = form.elements[name], err = document.getElementById('e-' + name);
      if (msg) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', 'e-' + name); }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
      err.textContent = msg; err.hidden = !msg;
      return !msg;
    }
    function check(name) { return mark(name, checks[name](form.elements[name].value.trim())); }
    function focusFirstError() { var bad = form.querySelector('[aria-invalid="true"]'); if (bad) bad.focus(); return !bad; }
    function setBusy(on) { busy = on; send.disabled = on; send.innerHTML = on ? 'Sending\u2026' : sendLabel; }
    function fail(msg) { setBusy(false); status.textContent = msg; }

    names.forEach(function (name) {
      form.elements[name].addEventListener('input', function () { if (this.getAttribute('aria-invalid')) check(name); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      status.textContent = '';
      names.forEach(check);
      if (!focusFirstError()) return;
      setBusy(true);
      var ctl = window.AbortController ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctl) ctl.abort(); }, 15000);
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' }, signal: ctl ? ctl.signal : undefined })
        .then(function (res) {
          clearTimeout(timer);
          if (res.ok) { setBusy(false); form.reset(); form.hidden = true; done.hidden = false; done.focus(); return; }
          return res.text().then(function (body) {
            var data = {}, fieldError = false;
            try { data = JSON.parse(body); } catch (err) {}
            (data.errors || []).forEach(function (er) { if (checks[er.field]) { fieldError = true; mark(er.field, checks[er.field]('')); } });
            if (fieldError) { setBusy(false); focusFirstError(); }
            else if (/captcha/i.test(body)) form.submit();       /* Formspree wants its own check page: hand the form over to it */
            else if (res.status === 429) fail('Too many messages came in at once. Wait a minute and try again, or ' + mailUs);
            else fail('That did not send. Try again, or ' + mailUs);
          });
        })
        .catch(function () { clearTimeout(timer); fail('That did not send. Check your connection and try again, or ' + mailUs); });
    });
  }
})();
