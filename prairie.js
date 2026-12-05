/* Bluestem prairie scene.
   One canvas: a printed sky, sun, hills, grain elevator and field, with big bluestem
   in front that moves in the wind and leans away from the pointer. No dependencies. */
(function (root) {
  'use strict';

  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function parse(c) { var n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function mixHex(a, b, t) {
    var p = parse(a), q = parse(b);
    var r = Math.round(p[0] + (q[0] - p[0]) * t), g = Math.round(p[1] + (q[1] - p[1]) * t), bl = Math.round(p[2] + (q[2] - p[2]) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  /* ---------- palettes ---------- */
  var P = {
    fall: {
      sky0: '#fdf3e1', sky1: '#f8dcae', sun: '#ee6c2d', halo: 0.14, cloud: '#8fa9c9', cloudA: 0.6,
      hills: ['#a9bcd6', '#7693bf', '#40629a'], tree: '#1b3562',
      elev: ['#f8eedb', '#8fa5c5', '#1b3562'],
      field: ['#f4c263', '#eba232'], fstroke: ['#d9761f', '#fadb8f'],
      stem: ['#15305a', '#c2501d', '#e3a03a'], head: ['#c9541f', '#a13c17', '#e37a31'],
      blade: ['#15305a', '#c9541f', '#e9a53a', '#f4c768', '#2a4f86'],
      stars: 0, lamp: 0
    },
    dusk: {
      sky0: '#f6c48a', sky1: '#ee7f3a', sun: '#d8401c', halo: 0.3, cloud: '#7a6f9e', cloudA: 0.55,
      hills: ['#8c7fae', '#5d5c96', '#34407a'], tree: '#141f45',
      elev: ['#f0c9a0', '#5a5f93', '#141f45'],
      field: ['#d98a36', '#b9621f'], fstroke: ['#8f3d16', '#f0b25a'],
      stem: ['#101c3e', '#8a3212', '#b9701f'], head: ['#8a3212', '#6b2410', '#b85420'],
      blade: ['#101c3e', '#8a3212', '#b9701f', '#d99a3e', '#1c2f5e'],
      stars: 0.12, lamp: 0.5
    },
    night: {
      sky0: '#0a142c', sky1: '#1d3360', sun: '#b7381a', halo: 0, cloud: '#3a4f7e', cloudA: 0.5,
      hills: ['#22386a', '#182b55', '#111f43'], tree: '#080f24',
      elev: ['#5b7099', '#2a3c66', '#080f24'],
      field: ['#1a2c55', '#12203f'], fstroke: ['#0d1830', '#31497a'],
      stem: ['#070d1f', '#5a2a16', '#8a6a3a'], head: ['#9a5a2a', '#6e3a1c', '#c9a26a'],
      blade: ['#070d1f', '#3d2416', '#5d5330', '#7c7146', '#1a2d58'],
      stars: 1, lamp: 1
    },
    spring: {
      sky0: '#f8f6e6', sky1: '#e2efd6', sun: '#f4a53a', halo: 0.14, cloud: '#9fbfd0', cloudA: 0.55,
      hills: ['#b5cdd2', '#86b0b0', '#4f8a86'], tree: '#1f4d4a',
      elev: ['#f8f1de', '#93b3b8', '#1f4d4a'],
      field: ['#c3dc86', '#8fc15a'], fstroke: ['#5c9a3e', '#e2efa6'],
      stem: ['#1f4d4a', '#4f8f3c', '#86b84f'], head: ['#6aa84a', '#4f8f3c', '#a9cf6a'],
      blade: ['#1f4d4a', '#4f8f3c', '#86b84f', '#b9d977', '#2f6a66'],
      stars: 0, lamp: 0
    },
    summer: {
      sky0: '#fbf4df', sky1: '#f3e6ba', sun: '#f08a2c', halo: 0.14, cloud: '#93b0cc', cloudA: 0.55,
      hills: ['#a8c0d2', '#739bb8', '#3f6f93'], tree: '#173f4f',
      elev: ['#f8eedb', '#8fa9bf', '#173f4f'],
      field: ['#b5c66a', '#8faa46'], fstroke: ['#5d7d33', '#dbe08f'],
      stem: ['#1d4c63', '#2f6f77', '#7fa24a'], head: ['#7b3f5f', '#5c2f4b', '#a05a6f'],
      blade: ['#1d4c63', '#2f6f77', '#7fa24a', '#b3c765', '#3a6f8f'],
      stars: 0, lamp: 0
    },
    winter: {
      sky0: '#f4f5f6', sky1: '#dde6ef', sun: '#f2b98a', halo: 0.1, cloud: '#a9b9cc', cloudA: 0.5,
      hills: ['#c3cfde', '#9fb2ca', '#6f89ab'], tree: '#27406a',
      elev: ['#fbfaf6', '#a3b4ca', '#27406a'],
      field: ['#f3f6f9', '#e2eaf2'], fstroke: ['#b5c5d8', '#ffffff'],
      stem: ['#7d6240', '#a57c48', '#c79c62'], head: ['#b98a52', '#94703f', '#d6b07a'],
      blade: ['#7d6240', '#a57c48', '#c79c62', '#dcc08e', '#5c6f8f'],
      stars: 0, lamp: 0
    }
  };

  function blend(A, B, t) {
    var o = {}, k;
    for (k in A) {
      var x = A[k], y = B[k];
      if (typeof x === 'number') o[k] = x + (y - x) * t;
      else if (Array.isArray(x)) o[k] = x.map(function (c, i) { return mixHex(c, y[i], t); });
      else o[k] = mixHex(x, y, t);
    }
    return o;
  }

  /* ---------- paper grain ---------- */
  var grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    var s = 160, g = document.createElement('canvas');
    g.width = g.height = s;
    var x = g.getContext('2d'), im = x.createImageData(s, s), R = rng(5);
    for (var i = 0; i < s * s; i++) {
      var dark = R() < 0.55;
      im.data[i * 4] = dark ? 40 : 255; im.data[i * 4 + 1] = dark ? 30 : 250; im.data[i * 4 + 2] = dark ? 20 : 235;
      im.data[i * 4 + 3] = Math.floor(R() * R() * (dark ? 70 : 90));
    }
    x.putImageData(im, 0, 0);
    grainTile = g;
    return g;
  }

  /* ---------- defaults ---------- */
  var DEF = {
    palette: P.fall,
    seed: 11,
    sky: true,
    horizon: 0.74,
    sun: { x: 0.61, y: 0.3, r: 0.125 },
    moon: null,                      // { x, y, r, a }
    clouds: { from: 0.42, to: 1.02, n: 7 },
    hills: true,
    trees: [[0, 0.13], [0.165, 0.2], [0.275, 0.41], [0.44, 0.47]],
    elevator: { x: 0.235, size: 0.11 },
    field: true,
    stalks: [{ from: 0.47, to: 1.05, count: 46, min: 0.56, max: 1.3, ramp: 0.56, rise: 'right', dir: 1, bias: 0.8 }],
    tufts: { density: 1, height: 1 },
    grow: 1,
    wind: 1,
    particles: 'seeds',              // 'seeds' | 'snow' | null
    grain: 0.55
  };

  function merge(a, b) {
    var o = {}, k;
    for (k in a) o[k] = a[k];
    for (k in b) {
      var v = b[k];
      if (v && typeof v === 'object' && !Array.isArray(v) && k !== 'palette' && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = merge(a[k], v);
      else o[k] = v;
    }
    return o;
  }

  /* ---------- scene ---------- */
  function Scene(canvas, opts) {
    var self = this;
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.optsFn = typeof opts === 'function' ? opts : function () { return opts || {}; };
    this.over = {};
    this.bg = document.createElement('canvas');
    this.bctx = this.bg.getContext('2d');
    this.t = 0; this.last = 0; this.raf = 0;
    this.px = -9999; this.py = -9999; this.pvx = 0; this.lastPx = null;
    this.visible = true;
    this.reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.w = 0; this.h = 0;

    this._move = function (e) {
      var r = canvas.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (self.lastPx !== null) self.pvx = clamp(self.pvx * 0.6 + (x - self.lastPx) * 0.8, -60, 60);
      self.lastPx = x; self.px = x; self.py = y;
    };
    this._leave = function () { self.px = -9999; self.py = -9999; self.lastPx = null; };
    root.addEventListener('pointermove', this._move, { passive: true });
    root.addEventListener('pointerdown', this._move, { passive: true });
    document.addEventListener('pointerleave', this._leave);

    this._tick = function (now) {
      self.raf = 0;
      if (!self.visible) return;
      var dt = Math.min(0.05, (now - (self.last || now)) / 1000);
      self.last = now;
      self.t += dt;
      self.draw(dt);
      if (!self.reduce && !self.paused) self.raf = requestAnimationFrame(self._tick);
    };

    if (root.ResizeObserver) {
      this.ro = new ResizeObserver(function () { self.resize(); });
      this.ro.observe(canvas);
    } else root.addEventListener('resize', function () { self.resize(); });
    if (root.IntersectionObserver) {
      this.io = new IntersectionObserver(function (en) {
        self.visible = en[0].isIntersecting;
        if (self.visible) self.start();
      }, { rootMargin: '80px' });
      this.io.observe(canvas);
    }
    this.resize();
    this.start();
  }

  Scene.prototype.start = function () {
    if (this.raf || !this.w) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this._tick);
  };

  /* Stop or resume the ambient motion: the hook for a pause control. */
  Scene.prototype.setPaused = function (on) {
    this.paused = !!on;
    if (!this.paused) this.start();
  };

  Scene.prototype.resize = function () {
    var r = this.c.getBoundingClientRect();
    var w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) return;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    var d = Math.min(root.devicePixelRatio || 1, 2);
    if (w * h * d * d > 4.6e6) d = Math.max(1, Math.sqrt(4.6e6 / (w * h)));
    this.dpr = d;
    this.c.width = Math.round(w * d); this.c.height = Math.round(h * d);
    this.unit = clamp(h / 760, 0.62, 1.25);
    this.compute(true);
  };

  Scene.prototype.compute = function (relayout) {
    this.o = merge(merge(DEF, this.optsFn(this.w, this.h) || {}), this.over);
    if (relayout) this.layout();
    this.renderBg();
    if (!this.raf) this.draw(0);
  };

  /* Change options after mount. Pass true as second argument when grass placement changes. */
  Scene.prototype.update = function (partial, relayout) {
    for (var k in partial) this.over[k] = partial[k];
    if (!this.w) return;
    this.compute(!!relayout);
  };

  Scene.prototype.layout = function () {
    var o = this.o, w = this.w, h = this.h, U = this.unit, R = rng(o.seed), i, g;
    var groups = o.stalks ? (Array.isArray(o.stalks) ? o.stalks : [o.stalks]) : [];
    var stalks = [];
    for (g = 0; g < groups.length; g++) {
      var G = groups[g];
      var count = Math.max(3, Math.round(G.count * clamp(w / 1440, 0.42, 1.15)));
      var dir = G.dir || 1, ramp = G.ramp == null ? 0.5 : G.ramp;
      for (i = 0; i < count; i++) {
        var u = R(), pos = G.bias ? Math.pow(u, G.bias) : u;
        var rp = G.rise === 'left' ? 1 - pos : G.rise === 'none' ? 1 : pos;
        var depth = R() < 0.4 ? 0 : 1;
        var len = h * (G.min + (G.max - G.min) * R()) * ((1 - ramp) + ramp * Math.pow(rp, 0.9)) * (depth ? 1 : 0.84);
        var nb = 30, jit = new Float32Array(nb * 6);
        for (var j = 0; j < jit.length; j++) jit[j] = R();
        var S = {
          x: (G.from + (G.to - G.from) * pos) * w, base: h + 8, len: len,
          lean: dir * (0.05 + R() * 0.2) * (G.lean || 1), curve: dir * (0.16 + R() * 0.42),
          depth: depth, ph: R() * 6.28, flex: 0.85 + R() * 0.7,
          sw: (depth ? 2.7 + R() * 1.6 : 1.8 + R() * 0.9) * U,
          t0: 0.5 + R() * 0.14, barb: (depth ? 17 + R() * 13 : 11 + R() * 8) * U,
          droop: dir * (0.12 + R() * 0.3),
          side: [], leaves: [], jit: jit, b: 0, v: 0, tx: 0, ty: 0
        };
        var rs = R(), rh = R();
        if (depth) { S.sc = rs < 0.6 ? 0 : rs < 0.86 ? 1 : 2; S.hc = rh < 0.44 ? 0 : rh < 0.64 ? 1 : rh < 0.76 ? 2 : 3; if (S.hc === 3) S.sc = 0; }
        else { S.sc = rs < 0.5 ? 2 : 1; S.hc = rh < 0.6 ? 2 : 0; }
        var ns = R() < 0.2 ? 0 : R() < 0.55 ? 1 : 2;
        for (j = 0; j < ns; j++) S.side.push({ off: (j ? -1 : 1) * dir * (0.2 + R() * 0.28), k: 0.55 + R() * 0.35, curve: dir * (0.1 + R() * 0.5) });
        var nl = 1 + Math.floor(R() * 2.4);
        for (j = 0; j < nl; j++) {
          var sd = R() < 0.62 ? dir : -dir;
          S.leaves.push({ i: 1 + Math.floor(R() * 5), len: len * (0.15 + R() * 0.2), off: sd * (0.3 + R() * 0.5), droop: sd * (0.5 + R() * 0.9), w: (3 + R() * 4.5) * U, c: Math.floor(R() * 5) });
        }
        stalks.push(S);
      }
    }
    stalks.sort(function (a, b) { return a.depth - b.depth; });
    this.stalks = stalks;

    var T = o.tufts || { density: 0 }, blades = [];
    var n = Math.min(520, Math.round(w / 3.1 * (T.density || 0)));
    var cw = [0.26, 0.5, 0.74, 0.9, 1];           // navy, rust, gold, light, blue
    for (i = 0; i < n; i++) {
      var x = (R() * 1.06 - 0.03) * w, tall = R() < 0.24, near = 1;
      for (g = 0; g < groups.length; g++) if (x > groups[g].from * w && x < groups[g].to * w) near = 1.35;
      var cr = R(), ci = 0;
      while (cr > cw[ci]) ci++;
      blades.push({
        x: x, y: h + 6, len: h * (tall ? 0.13 + R() * 0.19 : 0.035 + R() * 0.1) * (T.height || 1) * near,
        a: (R() - 0.36) * 0.55, curve: (R() - 0.3) * 0.95, w: (2.4 + R() * 4.6) * U, c: ci, ph: R() * 6.28,
        front: R() < 0.5, flex: 0.6 + R() * 0.8
      });
    }
    this.blades = blades;

    var parts = [], np = o.particles ? Math.round(clamp(w / 34, 12, 46) * (o.particles === 'snow' ? 2.4 : 1)) : 0;
    for (i = 0; i < np; i++) parts.push({ x: R() * w, y: R() * h, s: 0.8 + R() * 1.7, v: 0.5 + R(), ph: R() * 6.28, c: R() });
    this.parts = parts;
  };

  /* ---------- static layers ---------- */
  function streak(c, seed, cx, cy, len, th, color, alpha, solid) {
    var R = rng(seed), n = 7 + Math.floor(R() * 5);
    c.strokeStyle = color; c.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      var yy = cy + (R() - 0.5) * th * 1.7;
      var k = Math.max(0.18, 1 - Math.abs(yy - cy) / (th * 0.95));
      var half = len * 0.5 * k * (0.55 + R() * 0.45), off = (R() - 0.5) * len * 0.22;
      c.globalAlpha = solid ? alpha : alpha * (0.4 + R() * 0.6);
      c.lineWidth = th * (0.2 + R() * 0.34);
      c.beginPath(); c.moveTo(cx + off - half, yy); c.lineTo(cx + off + half, yy); c.stroke();
    }
    c.globalAlpha = 1;
  }

  function elevator(c, x, y, H, p) {
    var lit = p.elev[0], shade = p.elev[1], roof = p.elev[2];
    function poly(col, pts) {
      c.fillStyle = col; c.beginPath();
      for (var i = 0; i < pts.length; i += 2) c[i ? 'lineTo' : 'moveTo'](x + pts[i] * H, y - pts[i + 1] * H);
      c.closePath(); c.fill();
    }
    /* bins on the left */
    poly(lit, [-0.66, 0, -0.66, 0.25, -0.49, 0.25, -0.49, 0]);
    poly(shade, [-0.55, 0, -0.55, 0.25, -0.49, 0.25, -0.49, 0]);
    poly(roof, [-0.68, 0.25, -0.575, 0.33, -0.47, 0.25]);
    poly(lit, [-0.46, 0, -0.46, 0.31, -0.28, 0.31, -0.28, 0]);
    poly(shade, [-0.34, 0, -0.34, 0.31, -0.28, 0.31, -0.28, 0]);
    poly(roof, [-0.48, 0.31, -0.37, 0.4, -0.26, 0.31]);
    /* annex on the right */
    poly(shade, [0.17, 0, 0.17, 0.36, 0.64, 0.36, 0.64, 0]);
    poly(lit, [0.17, 0, 0.17, 0.36, 0.4, 0.36, 0.4, 0]);
    poly(roof, [0.14, 0.36, 0.4, 0.5, 0.67, 0.36]);
    /* drive shed */
    poly(shade, [-0.2, 0, -0.33, 0, -0.33, 0.16, -0.2, 0.25]);
    /* tower, shoulders, headhouse */
    poly(lit, [-0.2, 0, -0.2, 0.68, 0.2, 0.68, 0.2, 0]);
    poly(shade, [0.07, 0, 0.07, 0.68, 0.2, 0.68, 0.2, 0]);
    poly(roof, [-0.22, 0.68, -0.11, 0.8, 0.11, 0.8, 0.22, 0.68]);
    poly(lit, [-0.1, 0.8, -0.1, 0.93, 0.1, 0.93, 0.1, 0.8]);
    poly(shade, [0.03, 0.8, 0.03, 0.93, 0.1, 0.93, 0.1, 0.8]);
    poly(roof, [-0.13, 0.93, 0, 1, 0.13, 0.93]);
    /* window */
    poly(roof, [-0.11, 0.46, -0.11, 0.53, -0.05, 0.53, -0.05, 0.46]);
    if (p.lamp > 0.02) {
      var gx = x - 0.08 * H, gy = y - 0.495 * H, gr = c.createRadialGradient(gx, gy, 0, gx, gy, H * 0.5);
      gr.addColorStop(0, 'rgba(255,200,104,' + 0.5 * p.lamp + ')'); gr.addColorStop(1, 'rgba(255,200,104,0)');
      c.fillStyle = gr; c.fillRect(gx - H * 0.5, gy - H * 0.5, H, H);
      c.globalAlpha = p.lamp;
      poly('#ffd27a', [-0.11, 0.46, -0.11, 0.53, -0.05, 0.53, -0.05, 0.46]);
      poly('#ffd27a', [0.25, 0.14, 0.25, 0.2, 0.3, 0.2, 0.3, 0.14]);
      c.globalAlpha = 1;
    }
  }

  Scene.prototype.renderBg = function () {
    var o = this.o, p = o.palette, w = this.w, h = this.h, d = this.dpr, c = this.bctx, U = this.unit, i, x;
    var bw = Math.round(w * d), bh = Math.round(h * d);
    if (this.bg.width !== bw || this.bg.height !== bh) { this.bg.width = bw; this.bg.height = bh; }
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    var hz = o.horizon * h, R = rng(o.seed + 31);

    if (o.sky) {
      var g = c.createLinearGradient(0, 0, 0, hz);
      g.addColorStop(0, p.sky0); g.addColorStop(1, p.sky1);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (p.stars > 0.01) {
        var RS = rng(o.seed + 99), ns = Math.round(clamp(w / 9, 50, 170));
        c.fillStyle = '#fbf0d9';
        for (i = 0; i < ns; i++) {
          var sx0 = RS() * w, sy0 = RS() * hz * 0.92, rr = 0.5 + RS() * 1.1, al = 0.35 + RS() * 0.65;
          c.globalAlpha = p.stars * al;
          c.beginPath(); c.arc(sx0, sy0, rr * U, 0, 6.2832); c.fill();
        }
        c.globalAlpha = 1;
      }
    }

    var sun = o.sun, sx = 0, sy = 0, sr = 0, bands = [];
    if (sun) {
      sx = sun.x * w; sy = sun.y * h; sr = Math.min(sun.r * h, w * 0.2);
      var by = [0.12, 0.38, 0.6, 0.84], bx = [0.5, -0.3, 0.4, -0.1], bl = [2.7, 3.3, 2.5, 3], bt = [0.1, 0.13, 0.1, 0.12];
      if (sun.bands !== false) for (i = 0; i < 4; i++) bands.push([o.seed * 7 + i, sx + sr * bx[i], sy + sr * by[i], sr * bl[i], sr * bt[i]]);
    }
    if (o.sky && o.clouds) {
      var C = o.clouds;
      for (i = 0; i < C.n; i++) {
        var cy0 = C.y0 == null ? 0.16 : C.y0, cy1 = C.y1 == null ? o.horizon - 0.14 : C.y1;
        var cx = (C.from + (C.to - C.from) * R()) * w, cy = h * (cy0 + R() * (cy1 - cy0));
        streak(c, o.seed * 13 + i, cx, cy, w * (0.07 + R() * 0.15), h * (0.012 + R() * 0.016), p.cloud, p.cloudA);
      }
      for (i = 0; i < bands.length; i++) streak(c, bands[i][0], bands[i][1], bands[i][2], bands[i][3], bands[i][4], p.cloud, p.cloudA);
    }
    if (o.moon && o.moon.a > 0.01) {
      var m = o.moon, mx = m.x * w, my = m.y * h, mr = m.r * h;
      var mg = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 3.2);
      mg.addColorStop(0, 'rgba(246,234,210,' + 0.16 * m.a + ')'); mg.addColorStop(1, 'rgba(246,234,210,0)');
      c.fillStyle = mg; c.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
      c.globalAlpha = m.a; c.fillStyle = '#f6ead2';
      c.beginPath(); c.arc(mx, my, mr, 0, 6.2832); c.fill();
      c.fillStyle = '#e3d3b4';
      c.beginPath(); c.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.2, 0, 6.2832); c.arc(mx + mr * 0.25, my + mr * 0.35, mr * 0.14, 0, 6.2832); c.fill();
      c.globalAlpha = 1;
    }
    if (sun) {
      if (p.halo > 0.01) {
        var hg = c.createRadialGradient(sx, sy, sr * 0.8, sx, sy, sr * 2.6), sc = parse(p.sun);
        hg.addColorStop(0, 'rgba(' + sc[0] + ',' + sc[1] + ',' + sc[2] + ',' + p.halo + ')');
        hg.addColorStop(1, 'rgba(' + sc[0] + ',' + sc[1] + ',' + sc[2] + ',0)');
        c.fillStyle = hg; c.fillRect(sx - sr * 2.6, sy - sr * 2.6, sr * 5.2, sr * 5.2);
      }
      c.fillStyle = p.sun; c.beginPath(); c.arc(sx, sy, sr, 0, 6.2832); c.fill();
      if (o.sky && o.clouds) {
        c.save(); c.beginPath(); c.arc(sx, sy, sr + 0.5, 0, 6.2832); c.clip();
        for (i = 0; i < bands.length; i++) {
          var skyAt = mixHex(p.sky0, p.sky1, clamp(bands[i][2] / hz, 0, 1));
          streak(c, bands[i][0], bands[i][1], bands[i][2], bands[i][3], bands[i][4], skyAt, 1, true);
        }
        c.restore();
      }
    }

    if (o.hills) {
      var hy = [0.1, 0.066, 0.034], ha = [0.022, 0.018, 0.012], ph = [0.6, 2.4, 4.1];
      for (i = 0; i < 3; i++) {
        c.fillStyle = p.hills[i]; c.beginPath(); c.moveTo(0, h);
        for (x = 0; x <= w + 8; x += 8) {
          var f = x / w * 6.2832;
          c.lineTo(x, hz - hy[i] * h - ha[i] * h * (0.55 * Math.sin(f * 0.8 + ph[i]) + 0.3 * Math.sin(f * 1.9 + ph[i] * 2.3) + 0.15 * Math.sin(f * 4.3 + ph[i] * 0.7)));
        }
        c.lineTo(w, h); c.closePath(); c.fill();
      }
    }
    if (o.trees) {
      c.fillStyle = p.tree;
      for (i = 0; i < o.trees.length; i++) {
        var x0 = o.trees[i][0] * w, x1 = o.trees[i][1] * w;
        c.fillRect(x0, hz - 5 * U, x1 - x0, 8 * U);
        for (x = x0; x < x1; x += (5 + R() * 8) * U) {
          var tr = (6 + R() * 11) * U;
          c.beginPath(); c.ellipse(x, hz - tr * 0.7, tr * 0.8, tr, 0, 0, 6.2832); c.fill();
        }
      }
    }
    if (o.elevator) elevator(c, o.elevator.x * w, hz + 1, Math.max(44, o.elevator.size * h), p);

    if (o.field) {
      var fg = c.createLinearGradient(0, hz, 0, h);
      fg.addColorStop(0, p.field[0]); fg.addColorStop(1, p.field[1]);
      c.fillStyle = fg; c.fillRect(0, hz, w, h - hz);
      c.lineCap = 'round';
      for (i = 0; i < 5; i++) {
        c.strokeStyle = p.fstroke[i % 2]; c.globalAlpha = 0.16;
        c.lineWidth = (10 + R() * 22) * U;
        var yb = hz + (h - hz) * (0.12 + R() * 0.8), xb = R() * w * 0.7;
        c.beginPath(); c.moveTo(xb, yb); c.quadraticCurveTo(xb + w * 0.2, yb - 8 * U, xb + w * (0.3 + R() * 0.3), yb + 4 * U); c.stroke();
      }
      var K = 24, pass, k;
      for (pass = 0; pass < 2; pass++) {
        c.strokeStyle = p.fstroke[pass];
        for (k = 0; k < K; k++) {
          var fr = (k + R()) / K, yy = hz + 2 + (h - hz) * Math.pow(fr, 1.7), s = 0.3 + fr * 1.25;
          var cnt = Math.round(w / (22 * s + 12));
          c.lineWidth = (1.2 + R() * 1.8) * s * U;
          c.globalAlpha = pass ? 0.7 : 0.5;
          c.beginPath();
          for (var q = 0; q < cnt; q++) {
            var xs = R() * w, L = (8 + R() * 34) * s * U, yq = yy + (R() - 0.5) * 8 * s;
            c.moveTo(xs, yq); c.lineTo(xs + L, yq - L * 0.035);
          }
          c.stroke();
        }
      }
      c.globalAlpha = 1;
      /* scattered brush in the middle distance */
      var nbush = Math.round(clamp(w / 90, 5, 16));
      for (i = 0; i < nbush; i++) {
        var bf = 0.06 + R() * 0.42, bxx = R() * w, byy = hz + (h - hz) * bf, bs = (0.5 + bf * 2.2) * U, bp = new Path2D();
        for (k = 0; k < 7; k++) blade(bp, bxx + (R() - 0.5) * 26 * bs, byy, (10 + R() * 16) * bs, (R() - 0.4) * 0.9, (R() - 0.4) * 0.8, (2.5 + R() * 2.5) * bs);
        c.fillStyle = R() < 0.6 ? p.blade[4] : p.blade[0]; c.globalAlpha = 0.85; c.fill(bp);
      }
      c.globalAlpha = 1;
    }

    if (o.grain) {
      c.globalAlpha = o.grain;
      c.fillStyle = c.createPattern(grain(), 'repeat');
      c.fillRect(0, 0, w, h);
      c.globalAlpha = 1;
    }
  };

  /* ---------- moving layers ---------- */
  function windAt(x, t) {
    return 0.05 * Math.sin(t * 0.8 + x * 0.0045) + 0.03 * Math.sin(t * 1.9 + x * 0.012 + 1.7) +
      0.17 * Math.pow(Math.max(0, Math.sin(t * 0.33 - x * 0.0021)), 5);
  }
  function blade(path, x, y, len, a, curve, bw) {
    var cx = x + Math.sin(a) * len * 0.5, cy = y - Math.cos(a) * len * 0.5, a2 = a + curve;
    var tx = cx + Math.sin(a2) * len * 0.55, ty = cy - Math.cos(a2) * len * 0.55;
    var dx = tx - x, dy = ty - y, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d * bw * 0.5, ny = dx / d * bw * 0.5;
    path.moveTo(x - nx * 0.6, y - ny * 0.6);
    path.quadraticCurveTo(cx - nx, cy - ny, tx, ty);
    path.quadraticCurveTo(cx + nx, cy + ny, x + nx * 0.6, y + ny * 0.6);
    path.closePath();
  }
  function raceme(stem, head, x, y, a, len, bendTotal, segs, per, barb, jit, jo) {
    var seg = len / segs, bi = jo, i, k;
    stem.moveTo(x, y);
    for (i = 0; i < segs; i++) {
      var a1 = a + bendTotal / segs, nx = x + seg * Math.sin(a1), ny = y - seg * Math.cos(a1);
      stem.lineTo(nx, ny);
      for (k = 0; k < per; k++) {
        var f = (k + 0.5) / per, u = (i + f) / segs, bx = x + (nx - x) * f, by = y + (ny - y) * f;
        var bl = barb * (0.3 + 0.7 * Math.sin(3.1416 * Math.pow(u, 0.75)));
        var sp = 0.52 * (1 - 0.5 * u);
        var j1 = jit[bi % jit.length], j2 = jit[(bi + 1) % jit.length]; bi += 2;
        var al = a1 - sp * (0.75 + 0.5 * j1), ar = a1 + sp * (0.75 + 0.5 * j2);
        var l1 = bl * (0.55 + 0.9 * j2), l2 = bl * (0.55 + 0.9 * j1);
        head.moveTo(bx, by); head.lineTo(bx + l1 * Math.sin(al), by - l1 * Math.cos(al));
        head.moveTo(bx, by); head.lineTo(bx + l2 * Math.sin(ar), by - l2 * Math.cos(ar));
      }
      x = nx; y = ny; a = a1;
    }
    return [x, y];
  }

  Scene.prototype.draw = function (dt) {
    var o = this.o, p = o.palette, w = this.w, h = this.h, c = this.ctx, d = this.dpr, t = this.t, U = this.unit;
    var i, j, S, B, wind = o.wind, grow = o.grow, px = this.px, py = this.py, pvx = this.pvx;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    c.drawImage(this.bg, 0, 0, w, h);
    c.lineCap = 'round'; c.lineJoin = 'round';

    var fills = [[], []], n = p.blade.length;
    for (i = 0; i < n; i++) { fills[0].push(new Path2D()); fills[1].push(new Path2D()); }
    var RP = 110 * U;
    for (i = 0; i < this.blades.length; i++) {
      B = this.blades[i];
      var len = B.len * (0.45 + 0.55 * grow);
      var sway = windAt(B.x, t + B.ph * 0.3) * wind * B.flex * 1.6;
      if (py > B.y - len * 1.2) { var q0 = (px - B.x) / RP; sway += -q0 * Math.exp(-q0 * q0) * 0.9; }
      blade(fills[B.front ? 1 : 0][B.c], B.x, B.y, len, B.a + sway * 0.5, B.curve + sway, B.w);
    }
    for (i = 0; i < n; i++) { c.fillStyle = p.blade[i]; c.fill(fills[0][i]); }

    /* stalks: two passes (back, front); per pass, stems and heads bucketed by color */
    var N0 = 10, stalks = this.stalks, idx = 0;
    for (var pass = 0; pass < 2; pass++) {
      var stemThin = [new Path2D(), new Path2D(), new Path2D()], stemThick = [new Path2D(), new Path2D(), new Path2D()];
      var heads = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], leaf = [];
      for (i = 0; i < n; i++) leaf.push(new Path2D());
      var swSum = 0, cnt = 0;
      for (; idx < stalks.length && stalks[idx].depth === pass; idx++) {
        S = stalks[idx];
        var L = S.len * grow;
        if (L < 8) continue;
        var target = windAt(S.x, t + S.ph * 0.5) * wind;
        if (py > S.ty && py < S.base) {
          var tp = clamp((S.base - py) / (S.base - S.ty + 1), 0, 1);
          var q = (px - (S.x + (S.tx - S.x) * tp)) / RP, e = Math.exp(-q * q);
          target += -q * e * 0.55 * (0.4 + tp);
          S.v += pvx * 0.012 * e * (0.3 + tp);
        }
        if (dt > 0) { S.v += ((target - S.b) * 26 - S.v * 3.4) * dt; S.b += S.v * dt; S.b = clamp(S.b, -0.9, 0.9); }
        else S.b = target;
        var bend = S.b * S.flex, x = S.x, y = S.base, seg = L * S.t0 / N0, a = S.lean;
        var thin = stemThin[S.sc], thick = stemThick[S.sc];
        thin.moveTo(x, y); thick.moveTo(x, y);
        for (j = 1; j <= N0; j++) {
          a = S.lean + (S.curve + bend) * Math.pow(j / N0 * S.t0, 1.35);
          x += seg * Math.sin(a); y -= seg * Math.cos(a);
          thin.lineTo(x, y);
          if (j <= 6) thick.lineTo(x, y);
          for (var li = 0; li < S.leaves.length; li++) {
            var lf = S.leaves[li];
            if (lf.i === j) blade(leaf[lf.c], x, y, lf.len * grow, a + lf.off, lf.droop + bend * 0.6, lf.w);
          }
        }
        var rest = (S.curve + bend) * (1 - Math.pow(S.t0, 1.35)) + S.droop + bend * 0.5;
        var hl = L * (1 - S.t0), head = heads[S.hc];
        var tip = raceme(thin, head, x, y, a, hl, rest, 8, 4, S.barb * (0.5 + 0.5 * grow), S.jit, 0);
        for (j = 0; j < S.side.length; j++) {
          var sd = S.side[j];
          raceme(thin, head, x, y, a + sd.off, hl * sd.k, sd.curve + bend * 0.7, 6, 4, S.barb * 0.85 * (0.5 + 0.5 * grow), S.jit, 60 + j * 40);
        }
        S.tx = tip[0]; S.ty = tip[1];
        swSum += S.sw; cnt++;
      }
      var sw = cnt ? swSum / cnt : 2;
      c.globalAlpha = pass ? 1 : 0.9;
      for (i = 0; i < n; i++) { c.fillStyle = p.blade[i]; c.fill(leaf[i]); }
      for (i = 0; i < 3; i++) {
        c.strokeStyle = p.stem[i];
        c.lineWidth = sw * 0.62; c.stroke(stemThin[i]);
        c.lineWidth = sw; c.stroke(stemThick[i]);
      }
      for (i = 0; i < 4; i++) { c.strokeStyle = i < 3 ? p.head[i] : p.stem[0]; c.lineWidth = (pass ? 2.3 : 1.7) * U; c.stroke(heads[i]); }
      c.globalAlpha = 1;
    }
    for (i = 0; i < n; i++) { c.fillStyle = p.blade[i]; c.fill(fills[1][i]); }

    /* drifting seed or snow */
    if (this.parts.length) {
      var snow = o.particles === 'snow', pp = new Path2D(), P0;
      for (i = 0; i < this.parts.length; i++) {
        P0 = this.parts[i];
        if (dt > 0) {
          if (snow) { P0.y += (18 + 26 * P0.v) * dt; P0.x += (10 * wind + 14 * Math.sin(t * 0.9 + P0.ph)) * dt; }
          else { P0.x += (16 + 30 * P0.v) * wind * dt; P0.y += Math.sin(t * 0.7 + P0.ph) * 9 * dt - 2 * dt; }
          if (P0.x > w + 10) { P0.x = -10; P0.y = Math.random() * h; }
          if (P0.y > h + 10) { P0.y = -10; P0.x = Math.random() * w; }
          if (P0.y < -12) P0.y = h * 0.9;
        }
        pp.moveTo(P0.x + P0.s * U, P0.y);
        pp.arc(P0.x, P0.y, P0.s * U * (snow ? 1.25 : 1), 0, 6.2832);
      }
      c.globalAlpha = snow ? 0.9 : 0.6;
      c.fillStyle = snow ? '#ffffff' : p.blade[3];
      c.fill(pp);
      c.globalAlpha = 1;
    }
    this.pvx *= 0.86;
  };

  Scene.prototype.destroy = function () {
    cancelAnimationFrame(this.raf);
    if (this.ro) this.ro.disconnect();
    if (this.io) this.io.disconnect();
    root.removeEventListener('pointermove', this._move);
    root.removeEventListener('pointerdown', this._move);
    document.removeEventListener('pointerleave', this._leave);
  };

  /* Run fn(0..1 eased) over ms; returns a cancel function. */
  function tween(ms, fn) {
    var t0 = performance.now(), id = 0, reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || ms <= 0) { fn(1); return function () {}; }
    (function step(now) {
      var k = clamp((now - t0) / ms, 0, 1);
      fn(ease(k));
      if (k < 1) id = requestAnimationFrame(step);
    })(t0);
    return function () { cancelAnimationFrame(id); };
  }

  root.Prairie = {
    palettes: P, blend: blend, mix: mixHex, tween: tween, clamp: clamp, rng: rng,
    mount: function (canvas, opts) { return new Scene(canvas, opts); },
    grainURL: function () { return grain().toDataURL('image/png'); }
  };
})(window);
