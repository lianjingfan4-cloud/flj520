/* ============================================================
   tessera-bg.js — 织色底纹 · Tessera weave underprint
   ------------------------------------------------------------
   把「织色 Tessera」的三件核心搬成一层很轻的底纹：
     1. 配方，不存图片 —— 一块低分辨率 Canvas 每次现算；
     2. 配色只从当前站点 CSS 变量来（--a1 / --a2 / --a3 / --fg / --bg），
        换色时重画，不自带任何固定壁纸色；
     3. 只取安静的母题：meridian（经纬斜笔）、topo（等高环）、flow（流场发丝）、
        再加一层自拟的 weave（把它们织在一起）。
   它不是壁纸、不是主题，也不挂到正文上：
     · 由 CSS 放在 .backdrop（z-index: 0）的最后一个子节点：
       backdrop 内部在 mesh / motif / vignette 之上；
       在 fog / dust（z:1）、grain（z:3）、正文（z:2）、nav（z:50）之下。
     · pointer-events: none; aria-hidden; 不动布局、不监听滚动、不注册 rAF 循环。
     · 页面没有 .backdrop（少数独立房间/信纸页）时不注入，保持原样。

   层级 / 开关（<html> 上的类，CSS 负责显隐；JS 也认外部改动）：
     html.weave-off      关        weave-on    → strong（别名）
     html.weave-soft     轻软（默认推荐）
     html.weave-medium   中
     html.weave-strong   明显
     html.off-weave      关（settings.js 习惯的 off-* 写法，也可用）
   CSS 里调 --weave-op；本文件不管颜色 / 透明度，只负责画。

   对外接口：
     window.TesseraBg = {
       enable(), disable(), setLevel('off'|'soft'|'medium'|'strong'),
       setPattern('weave'|'topo'|'meridian'|'flow'), setSeed(n), refresh(),
       level, pattern, seed, version, stats()
     }
     事件：document / window 上的 'tesseraweavechange'（detail: {level, pattern, seed}）
   可选配置（在本脚本执行前设置）：
     window.TESSERA_BG = { level:'soft', pattern:'weave', seed:4217 };
     优先级：<html> 上已有的 weave-* 类 > TESSERA_BG.level > 'soft'。
   ============================================================ */
(function () {
  'use strict';

  if (window.TesseraBg && window.TesseraBg.version) return;

  var VERSION = '1.0.0';
  var DEFAULT_LEVEL = 'soft';
  var DEFAULT_PATTERN = 'weave';
  var DEFAULT_SEED = 4217;
  var LEVELS = ['off', 'soft', 'medium', 'strong'];
  var PATTERNS = ['weave', 'topo', 'meridian', 'flow'];
  var ALIAS = {
    off: 'off', none: 'off', false: 'off',
    soft: 'soft', low: 'soft', subtle: 'soft', default: 'soft',
    medium: 'medium', mid: 'medium',
    strong: 'strong', on: 'strong', high: 'strong', true: 'strong'
  };
  var LEVEL_CLASS = { off: 'weave-off', soft: 'weave-soft', medium: 'weave-medium', strong: 'weave-strong' };
  var WEAVE_CLASSES = ['weave-off', 'weave-soft', 'weave-medium', 'weave-strong', 'weave-on', 'off-weave'];
  var ROOT_ATTRS = ['class', 'data-palette', 'data-mode', 'data-style', 'data-family', 'data-theme'];

  var root = document.documentElement;
  var state = {
    booted: false,
    level: 'off',
    lastOn: DEFAULT_LEVEL,
    pattern: DEFAULT_PATTERN,
    seed: DEFAULT_SEED,
    wrap: null,
    canvas: null,
    ctx: null,
    host: null,
    probe: null,
    w: 0,
    h: 0,
    dpr: 1,
    raf: 0,
    resizeTimer: 0,
    idleId: 0,
    idleTimer: 0,
    dirty: true,
    observer: null,
    bootConfig: null,
    lastStats: {}
  };

  /* ============================================================
     一、小工具
     ============================================================ */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function normLevel(v) {
    if (typeof v === 'boolean') return v ? 'strong' : 'off';
    var k = String(v == null ? '' : v).toLowerCase();
    return ALIAS[k] || null;
  }
  function normPattern(v) {
    var k = String(v == null ? '' : v).toLowerCase();
    return PATTERNS.indexOf(k) >= 0 ? k : null;
  }
  function normSeed(v) {
    var n = Number(v);
    if (!isFinite(n)) return DEFAULT_SEED;
    n = Math.floor(Math.abs(n)) % 1000000007;
    return n === 0 ? 1 : n;
  }
  function readConfig() {
    var raw = window.TESSERA_BG;
    if (!raw || typeof raw !== 'object') raw = {};
    return {
      level: normLevel(raw.level),
      pattern: normPattern(raw.pattern),
      seed: raw.seed == null ? null : normSeed(raw.seed)
    };
  }
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function mix(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function rgba(c, a) {
    return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' +
      clamp(a == null ? 1 : a, 0, 1).toFixed(3) + ')';
  }
  function luminance(c) {
    function lin(v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
  }

  /* ============================================================
     二、从当前 CSS 变量读颜色（不存任何壁纸色）
     ============================================================ */
  function parseColor(s) {
    if (!s) return null;
    s = String(s).trim();
    var m = /^rgba?\(([^)]+)\)$/i.exec(s);
    if (m) {
      var p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
      if (p.length >= 3 && isFinite(p[0])) return [p[0], p[1], p[2], p.length > 3 && isFinite(p[3]) ? p[3] : 1];
    }
    var h = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (h) {
      var v = h[1];
      if (v.length === 3 || v.length === 4) v = v.split('').map(function (x) { return x + x; }).join('');
      if (v.length === 6 || v.length === 8) {
        return [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), v.length === 8 ? parseInt(v.slice(6, 8), 16) / 255 : 1];
      }
    }
    var c = /^color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\s*\)$/i.exec(s);
    if (c) return [parseFloat(c[1]) * 255, parseFloat(c[2]) * 255, parseFloat(c[3]) * 255, c[4] == null ? 1 : parseFloat(c[4])];
    return null;
  }

  var normCanvas = null;
  function normalizeThroughCanvas(raw) {
    try {
      if (!normCanvas) normCanvas = document.createElement('canvas');
      normCanvas.width = 1; normCanvas.height = 1;
      var c = normCanvas.getContext('2d');
      c.fillStyle = '#000';
      c.fillStyle = raw;
      return parseColor(c.fillStyle);
    } catch (e) { return null; }
  }

  function ensureProbe() {
    if (state.probe && state.probe.isConnected) return state.probe;
    var p = document.createElement('span');
    p.setAttribute('aria-hidden', 'true');
    p.style.cssText = 'position:fixed;left:-9999px;top:0;width:0;height:0;overflow:hidden;visibility:hidden;pointer-events:none;color:transparent;';
    (state.host || document.body || root).appendChild(p);
    state.probe = p;
    return p;
  }

  function readToken(token, fallback) {
    var raw = '';
    try { raw = getComputedStyle(root).getPropertyValue(token).trim(); } catch (e) { }
    if (!raw) return fallback;
    var probe = ensureProbe();
    var got = '';
    try {
      probe.style.color = raw;
      got = getComputedStyle(probe).color;
    } catch (e) { }
    var c = parseColor(got) || normalizeThroughCanvas(raw);
    if (!c || c.length < 3 || !isFinite(c[0])) return fallback;
    return [c[0], c[1], c[2]];
  }

  var FALLBACK = {
    light: { bg: [239, 231, 217], fg: [22, 19, 15], a1: [192, 58, 36], a2: [47, 75, 70], a3: [139, 127, 104] },
    dark: { bg: [5, 7, 15], fg: [230, 236, 255], a1: [75, 107, 255], a2: [111, 140, 255], a3: [185, 199, 255] }
  };

  function readPalette() {
    var mode = String(root.getAttribute('data-mode') || '').toLowerCase();
    var guessLight = mode === 'light';
    // 先读 bg 以判断亮暗；没有 data-mode 时靠亮度推断
    var bg = readToken('--bg', guessLight ? FALLBACK.light.bg : FALLBACK.dark.bg);
    var light = mode === 'light' ? true : (mode === 'dark' ? false : luminance(bg) > 0.48);
    var F = light ? FALLBACK.light : FALLBACK.dark;
    var fg = readToken('--fg', F.fg);
    var a1 = readToken('--a1', F.a1);
    var a2 = readToken('--a2', F.a2);
    var a3 = readToken('--a3', F.a3);
    return { bg: bg, fg: fg, a1: a1, a2: a2, a3: a3, light: light };
  }

  /* 每一套色里现场推出来的“线色”：墨 + 三支彩 */
  function tones(P) {
    var ink = P.fg;
    return {
      ink: ink,
      a1: P.a1,
      a2: P.a2,
      a3: P.a3,
      line: mix(ink, P.a1, 0.24),
      line2: mix(ink, P.a2, 0.28),
      neutral: mix(ink, P.bg, 0.12)
    };
  }

  /* ============================================================
     三、画法：全部是确定性的（同视口 + 同种子 = 同一张底纹）
     ============================================================ */
  function xFade(ctx, W, color, alpha) {
    var g = ctx.createLinearGradient(-0.07 * W, 0, 1.07 * W, 0);
    g.addColorStop(0, rgba(color, 0));
    g.addColorStop(0.13, rgba(color, alpha));
    g.addColorStop(0.84, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    return g;
  }
  function lineFade(ctx, x0, y0, x1, y1, color, alpha) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, rgba(color, 0));
    g.addColorStop(0.16, rgba(color, alpha));
    g.addColorStop(0.82, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    return g;
  }
  function strokeCurve(ctx, path, style, width) {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  function curvePath(fn, W, x0, x1, steps) {
    var p = new Path2D();
    for (var i = 0; i <= steps; i++) {
      var x = x0 + (x1 - x0) * i / steps;
      var y = fn(x);
      if (i === 0) p.moveTo(x, y); else p.lineTo(x, y);
    }
    return p;
  }

  /* 一条横向起伏的发丝/绸带：y = base + slopeH·H·((x-W/2)/W) + 两道低频波 */
  function makeStrand(W, H, rng, opt) {
    var base = H * opt.y;
    var slopeH = opt.slopeH || 0;
    var amp = H * (opt.ampH || 0.05);
    var f1 = opt.f1 == null ? (0.52 + rng() * 0.7) : opt.f1;
    var f2 = opt.f2 == null ? (1.55 + rng() * 1.05) : opt.f2;
    var ph1 = rng() * Math.PI * 2;
    var ph2 = rng() * Math.PI * 2;
    var a1 = amp * (0.74 + rng() * 0.52);
    var a2 = amp * (0.2 + rng() * 0.3);
    return function (x) {
      var t = (x - W * 0.5) / W;
      return base + slopeH * H * t
        + a1 * Math.sin(Math.PI * 2 * f1 * (x / W) + ph1)
        + a2 * Math.sin(Math.PI * 2 * f2 * (x / W) + ph2);
    };
  }

  /* 把一条曲线加成“绸带”：中间浓、两缘淡的三层描边，不用 blur */
  function ribbon(ctx, fn, W, color, alpha, width) {
    var path = curvePath(fn, W, -0.06 * W, 1.06 * W, 60);
    var layers = [[1, 0.46, 0.48], [0.64, 0.34, 0.32], [0.32, 0.2, 0.2]];
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      strokeCurve(ctx, path, xFade(ctx, W, color, alpha * l[1]), width * l[0]);
    }
  }

  /* 等高环：不规则同心圈（topo / seal） */
  function drawSeal(ctx, o, cfg) {
    var W = o.W, H = o.H, rng = o.rng, t = o.t;
    var cx = cfg.cx * W + (cfg.dx || 0) * W;
    var cy = cfg.cy * H + (cfg.dy || 0) * H;
    var R = cfg.R;
    var rings = cfg.rings;
    var rot = cfg.rot == null ? -0.16 : cfg.rot;
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var ph = [rng() * 6.28, rng() * 6.28, rng() * 6.28, rng() * 6.28];
    var driftX = (rng() - 0.5) * R * 0.14, driftY = (rng() - 0.5) * R * 0.14;
    var strength = cfg.strength == null ? 1 : cfg.strength;
    var steps = o.coarse ? 68 : 96;
    for (var i = 0; i < rings; i++) {
      var tr = rings === 1 ? 0.5 : i / (rings - 1);
      var rr = R * (0.14 + 0.86 * Math.pow(tr, 0.92));
      var p = new Path2D();
      for (var n = 0; n <= steps; n++) {
        var a = (n / steps) * Math.PI * 2;
        var wob = 1 + 0.105 * Math.sin(3 * a + ph[0]) + 0.058 * Math.sin(5 * a + ph[1])
          + 0.034 * Math.sin(2 * a + ph[2]) + 0.018 * Math.sin(7 * a + ph[3]);
        var lx = Math.cos(a) * rr * 1.3 * wob + driftX * tr;
        var ly = Math.sin(a) * rr * 0.86 * wob + driftY * tr;
        var x = cx + lx * cr - ly * sr;
        var y = cy + lx * sr + ly * cr;
        if (n === 0) p.moveTo(x, y); else p.lineTo(x, y);
      }
      p.closePath();
      var col = i % 4 === 0 ? t.a1 : (i % 4 === 2 ? t.a2 : t.line);
      var alpha = (0.3 + 0.17 * (1 - tr)) * strength;
      if (i === rings - 1) alpha *= 0.82;
      if (o.coarse) alpha *= 0.9;
      strokeCurve(ctx, p, rgba(col, alpha), (i % 4 === 0 ? 1.05 : 0.72) + (1 - tr) * 0.34);
      o.stats.strokes++;
    }
    // 一个很小的圆心 + 十字刻度，像地图上的高程点（很淡）
    var bead = cfg.bead == null ? 0.34 : cfg.bead;
    if (bead > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, 1.15, 0, Math.PI * 2);
      ctx.fillStyle = rgba(t.a1, bead * strength);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy); ctx.lineTo(cx + 5, cy);
      ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5);
      ctx.strokeStyle = rgba(mix(t.a1, t.ink, 0.25), bead * 0.7 * strength);
      ctx.lineWidth = 0.7;
      ctx.stroke();
      o.stats.strokes += 2;
    }
    // 沿外圈散几颗小结点
    var dots = cfg.dots == null ? 3 : cfg.dots;
    for (var k = 0; k < dots; k++) {
      var aa = rng() * Math.PI * 2;
      var rk = R * (0.36 + rng() * 0.62);
      var px = cx + Math.cos(aa) * rk * 1.3 * cr - Math.sin(aa) * rk * 0.86 * sr;
      var py = cy + Math.cos(aa) * rk * 1.3 * sr + Math.sin(aa) * rk * 0.86 * cr;
      ctx.beginPath();
      ctx.arc(px, py, 0.9 + rng() * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = rgba(k % 3 === 0 ? t.a3 : (k % 2 ? t.a1 : t.line2), (0.36 + rng() * 0.22) * strength);
      ctx.fill();
      o.stats.dots++;
    }
  }

  /* 默认「织纹」：color washes（绸带）+ 经纬发丝 + 等高印章 + 结点 */
  function drawWeave(ctx, o) {
    var W = o.W, H = o.H, P = o.P, rng = o.rng, t = o.t, coarse = o.coarse;
    var D = Math.min(W, H);
    var lightK = P.light ? 0.92 : 1;
    var strokes = o.stats.strokes;

    /* 1 · 4 条很淡的色带（warp 的底） */
    var bands = [
      { y: 0.275, slopeH: -0.15, ampH: 0.072, w: 0.092, col: t.a1, alpha: 0.16 * lightK },
      { y: 0.49, slopeH: -0.085, ampH: 0.064, w: 0.058, col: t.a2, alpha: 0.15 * lightK },
      { y: 0.70, slopeH: -0.11, ampH: 0.056, w: 0.08, col: t.neutral, alpha: 0.085 * lightK },
      { y: 0.875, slopeH: -0.055, ampH: 0.05, w: 0.045, col: t.a3, alpha: 0.13 * lightK }
    ];
    var bandFns = [];
    bands.forEach(function (b) {
      var fn = makeStrand(W, H, rng, b);
      bandFns.push({ fn: fn, b: b });
      ribbon(ctx, fn, W, b.col, b.alpha, Math.max(18, b.w * D));
      o.stats.strokes += 3;
    });

    /* 2 · 色带的两条“布边”发丝 + 几条自己走的经线 */
    bandFns.forEach(function (entry, idx) {
      var fn = entry.fn, b = entry.b;
      var half = b.w * D * 0.56;
      for (var side = -1; side <= 1; side += 2) {
        var off = side * half;
        var f2 = function (x) { return fn(x) + off; };
        var accented = (idx + (side > 0 ? 1 : 0)) % 3 === 0;
        var col = accented ? mix(b.col, t.ink, 0.18) : mix(t.ink, b.col, 0.34);
        var alpha = accented ? 0.34 : 0.25;
        var path = curvePath(f2, W, -0.06 * W, 1.06 * W, 60);
        strokeCurve(ctx, path, xFade(ctx, W, col, alpha), 0.62 + rng() * 0.32);
        o.stats.strokes++;
      }
    });

    var freeWarps = coarse ? 4 : 7;
    for (var i = 0; i < freeWarps; i++) {
      var b2 = {
        y: 0.06 + rng() * 0.88,
        slopeH: -(0.02 + rng() * 0.15),
        ampH: 0.026 + rng() * 0.05
      };
      var fn2 = makeStrand(W, H, rng, b2);
      var p2 = curvePath(fn2, W, -0.05 * W, 1.05 * W, 58);
      var ac = i === 1 || (i === 3 && !coarse);
      var col2 = ac ? (i === 1 ? t.a2 : t.a1) : mix(t.ink, t.a2, 0.22 + rng() * 0.2);
      strokeCurve(ctx, p2, xFade(ctx, W, col2, ac ? 0.3 : 0.2 + rng() * 0.14), 0.52 + rng() * 0.36);
      o.stats.strokes++;
    }

    /* 3 · 纬线：近乎竖着的小弧，穿过经线，把画面“织”起来 */
    var weftCount = coarse ? 4 : 7;
    for (var j = 0; j < weftCount; j++) {
      var x0 = W * (0.07 + rng() * 0.86);
      var y0 = H * (0.08 + rng() * 0.5);
      var len = H * (0.24 + rng() * 0.36);
      var dx = len * (0.08 + rng() * 0.16) * (rng() < 0.3 ? -1 : 1);
      var bend = W * (0.006 + rng() * 0.018);
      var fph = rng() * 6.28;
      var ff = 1.2 + rng() * 0.9;
      var wpath = new Path2D();
      var steps = 20;
      for (var s = 0; s <= steps; s++) {
        var tt = s / steps;
        var xx = x0 + dx * tt + bend * Math.sin(Math.PI * ff * tt + fph) - bend * Math.sin(fph);
        var yy = y0 + len * tt;
        if (s === 0) wpath.moveTo(xx, yy); else wpath.lineTo(xx, yy);
      }
      var wcol = j % 3 === 0 ? (j % 2 ? t.a2 : t.a3) : mix(t.ink, t.a1, 0.26);
      var walpha = j % 3 === 0 ? 0.3 : 0.17 + rng() * 0.1;
      strokeCurve(ctx, wpath, lineFade(ctx, x0, y0, x0 + dx, y0 + len, wcol, walpha), 0.58 + rng() * 0.5);
      o.stats.strokes++;
    }

    /* 4 · 等高环印章（topo 的母题）：偏右上，像纸上的水印 */
    drawSeal(ctx, o, {
      cx: coarse ? 0.68 : 0.735,
      cy: coarse ? 0.22 : 0.335,
      R: Math.min(W * (coarse ? 0.34 : 0.31), H * 0.415),
      rings: coarse ? 6 : 8,
      rot: -0.2,
      strength: 1,
      dots: coarse ? 2 : 3
    });

    /* 5 · 结粒（织物的结点；不铺满） */
    var knots = coarse ? 3 : 6;
    for (var k = 0; k < knots; k++) {
      var kx = W * (0.1 + rng() * 0.82);
      var ky = H * (0.12 + rng() * 0.72);
      ctx.beginPath();
      ctx.arc(kx, ky, 0.8 + rng() * 1.05, 0, Math.PI * 2);
      ctx.fillStyle = rgba(k % 3 === 0 ? t.a3 : (k % 2 ? t.a1 : t.line), 0.38 + rng() * 0.22);
      ctx.fill();
      o.stats.dots++;
    }
    o.stats.strokes += 0;
  }

  /* 只留等高环：两簇一大一小，宣纸上的一枚水印 */
  function drawTopo(ctx, o) {
    var W = o.W, H = o.H, P = o.P, coarse = o.coarse;
    var lightK = P.light ? 0.94 : 1;
    drawSeal(ctx, o, {
      cx: coarse ? 0.68 : 0.70,
      cy: coarse ? 0.23 : 0.37,
      R: Math.min(W * (coarse ? 0.34 : 0.36), H * 0.44),
      rings: coarse ? 7 : 11,
      rot: -0.17,
      strength: lightK,
      dots: coarse ? 2 : 4
    });
    drawSeal(ctx, o, {
      cx: coarse ? 0.16 : 0.17,
      cy: coarse ? 0.79 : 0.82,
      R: Math.min(W * (coarse ? 0.2 : 0.2), H * 0.27),
      rings: coarse ? 4 : 6,
      rot: 0.28,
      strength: 0.64 * lightK,
      bead: 0.22,
      dots: 1
    });
    var knots = coarse ? 2 : 4;
    var rng = o.rng;
    for (var i = 0; i < knots; i++) {
      ctx.beginPath();
      ctx.arc(W * (0.1 + rng() * 0.82), H * (0.1 + rng() * 0.8), 0.8 + rng() * 1.0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(i % 2 ? o.t.a1 : o.t.a2, 0.3 + rng() * 0.18);
      ctx.fill();
      o.stats.dots++;
    }
  }

  /* 经纬斜笔（Tessera meridian）：宽窄不一的斜向笔触，宽者像绸带，细者如发丝 */
  function drawMeridian(ctx, o) {
    var W = o.W, H = o.H, P = o.P, rng = o.rng, t = o.t, coarse = o.coarse;
    var D = Math.min(W, H);
    var lightK = P.light ? 0.92 : 1;
    var count = coarse ? 11 : 19;
    var cols = [t.a1, t.a2, t.ink, t.a1, t.line2, t.a3, t.ink, t.a2];
    var roll = rng;
    for (var i = 0; i < count; i++) {
      var y0 = -0.12 + rng() * 1.24;
      var kind = roll();
      var width;
      if (kind < 0.18) width = D * (0.028 + rng() * 0.036);
      else if (kind < 0.52) width = 4 + rng() * 9;
      else width = 0.58 + rng() * 0.9;
      var col = i % 7 === 0 ? t.a1 : cols[Math.floor(rng() * cols.length)];
      var alpha = kind < 0.18 ? 0.1 + rng() * 0.06 : (kind < 0.52 ? 0.12 + rng() * 0.08 : 0.22 + rng() * 0.22);
      alpha *= lightK;
      var fn = makeStrand(W, H, rng, {
        y: y0,
        slopeH: (rng() < 0.85 ? -1 : 1) * (0.42 + rng() * 0.32),
        ampH: 0.012 + rng() * 0.03,
        f1: 0.35 + rng() * 0.35
      });
      if (width > 18) ribbon(ctx, fn, W, col, alpha, width);
      else {
        var p = curvePath(fn, W, -0.07 * W, 1.07 * W, 60);
        strokeCurve(ctx, p, xFade(ctx, W, col, alpha), width);
      }
      o.stats.strokes++;
    }
    // 极细的随行发丝
    var extra = coarse ? 4 : 9;
    for (var e = 0; e < extra; e++) {
      var fn2 = makeStrand(W, H, rng, {
        y: rng() * 1.05 - 0.02,
        slopeH: -(0.36 + rng() * 0.34),
        ampH: 0.008 + rng() * 0.022,
        f1: 0.4 + rng() * 0.4
      });
      var p2 = curvePath(fn2, W, -0.07 * W, 1.07 * W, 58);
      strokeCurve(ctx, p2, xFade(ctx, W, e % 4 === 0 ? t.a3 : mix(t.ink, t.a2, 0.3), 0.18 + rng() * 0.13), 0.5 + rng() * 0.34);
      o.stats.strokes++;
    }
    // 一两枚很小的结点
    var knots = coarse ? 1 : 3;
    for (var k = 0; k < knots; k++) {
      ctx.beginPath();
      ctx.arc(W * (0.25 + rng() * 0.55), H * (0.2 + rng() * 0.55), 0.9 + rng() * 1.0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(k === 0 ? t.a1 : t.a2, 0.32 + rng() * 0.18);
      ctx.fill();
      o.stats.dots++;
    }
  }

  /* 流场（Tessera flow）：顺着看不见的风长出来的短线与发丝 */
  function drawFlow(ctx, o) {
    var W = o.W, H = o.H, P = o.P, rng = o.rng, t = o.t, coarse = o.coarse;
    var lightK = P.light ? 0.92 : 1;
    // 两条很淡的“气流”
    for (var w = 0; w < (coarse ? 2 : 3); w++) {
      var fn = makeStrand(W, H, rng, {
        y: 0.2 + w * 0.24 + rng() * 0.06,
        slopeH: -0.12 + rng() * 0.16,
        ampH: 0.07 + rng() * 0.035
      });
      ribbon(ctx, fn, W, w === 0 ? t.a1 : (w === 1 ? t.a2 : t.neutral), (w === 2 ? 0.085 : 0.13) * lightK, Math.min(W, H) * (w === 2 ? 0.07 : 0.052));
      o.stats.strokes += 3;
    }
    var seed = o.seed | 0;
    function angAt(x, y) {
      var u = x / W, v = y / H;
      return -0.35 + 1.05 * Math.sin(u * 5.6 + v * 2.1 + seed * 0.017)
        + 0.55 * Math.sin(v * 7.4 - u * 2.6 + 1.3 + seed * 0.011)
        + 0.28 * Math.sin((u + v) * 11.0 + 0.7);
    }
    var count = coarse ? 34 : 76;
    for (var i = 0; i < count; i++) {
      var x = W * (0.04 + rng() * 0.92);
      var y = H * (0.06 + rng() * 0.88);
      var steps = 10 + Math.floor(rng() * 20);
      var len = (7 + rng() * 9) * (coarse ? 0.9 : 1);
      var p = new Path2D();
      p.moveTo(x, y);
      for (var s = 0; s < steps; s++) {
        var a = angAt(x, y);
        x += Math.cos(a) * len;
        y += Math.sin(a) * len;
        p.lineTo(x, y);
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break;
      }
      var col = i % 9 === 0 ? t.a1 : (i % 11 === 0 ? t.a2 : (i % 13 === 0 ? t.a3 : mix(t.ink, t.a2, 0.26 + rng() * 0.22)));
      var alpha = (i % 9 === 0 ? 0.32 : 0.13 + rng() * 0.16) * lightK;
      strokeCurve(ctx, p, rgba(col, alpha), 0.45 + rng() * 0.55);
      o.stats.strokes++;
    }
    // 少量结点
    var knots = coarse ? 3 : 7;
    for (var k = 0; k < knots; k++) {
      var kx = W * (0.08 + rng() * 0.84), ky = H * (0.1 + rng() * 0.78);
      ctx.beginPath();
      ctx.arc(kx, ky, 0.8 + rng() * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = rgba(k % 2 ? t.a1 : t.a2, 0.32 + rng() * 0.2);
      ctx.fill();
      o.stats.dots++;
    }
  }

  var DRAW = { weave: drawWeave, topo: drawTopo, meridian: drawMeridian, flow: drawFlow };

  /* ============================================================
     四、图层与绘制
     ============================================================ */
  function ensureLayer() {
    if (state.wrap && state.wrap.isConnected) return state.wrap;
    var host = document.querySelector('.backdrop');
    if (!host) return null;             // 独立页没有 .backdrop：保持原样，不硬盖
    var old = host.querySelector(':scope > .tessera-bg');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.className = 'tessera-bg';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.setAttribute('data-tessera-bg', '');
    var cv = document.createElement('canvas');
    cv.className = 'tessera-bg__canvas';
    cv.setAttribute('aria-hidden', 'true');
    wrap.appendChild(cv);
    host.appendChild(wrap);
    state.wrap = wrap;
    state.canvas = cv;
    state.host = host;
    try { state.ctx = cv.getContext('2d', { alpha: true }); } catch (e) { state.ctx = null; }
    return wrap;
  }

  function paint() {
    state.raf = 0;
    state.dirty = false;
    if (state.level === 'off') return null;
    var wrap = ensureLayer();
    if (!wrap || !state.ctx || !state.host) return null;
    var host = state.host;
    var W = Math.round(host.clientWidth || window.innerWidth || 0);
    var H = Math.round(host.clientHeight || window.innerHeight || 0);
    if (W < 40 || H < 40) return null;

    var coarse = W < 720 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    var dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.35 : 1.5);
    var cap = coarse ? 950000 : 2600000;
    if (W * H * dpr * dpr > cap) dpr = Math.sqrt(cap / (W * H));
    dpr = Math.max(1, dpr);
    var bw = Math.max(1, Math.round(W * dpr));
    var bh = Math.max(1, Math.round(H * dpr));
    var cv = state.canvas;
    if (cv.width !== bw) cv.width = bw;
    if (cv.height !== bh) cv.height = bh;
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';

    var ctx = state.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, bw, bh);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    var P = readPalette();
    var t = tones(P);
    var rng = mulberry32((state.seed ^ 0x9e3779b9) >>> 0);
    var stats = { strokes: 0, dots: 0 };
    var started = (window.performance && performance.now) ? performance.now() : Date.now();
    var fn = DRAW[state.pattern] || DRAW.weave;
    try {
      fn(ctx, { W: W, H: H, P: P, t: t, rng: rng, seed: state.seed, coarse: coarse, stats: stats });
    } catch (e) {
      if (window.console && console.warn) console.warn('[TesseraBg] draw failed:', e);
    }
    var ended = (window.performance && performance.now) ? performance.now() : Date.now();

    state.w = W; state.h = H; state.dpr = dpr;
    state.lastStats = {
      pattern: state.pattern,
      level: state.level,
      seed: state.seed,
      viewport: W + 'x' + H,
      dpr: Math.round(dpr * 100) / 100,
      backing: bw + 'x' + bh,
      pixels: bw * bh,
      coarse: coarse,
      light: P.light,
      palette: root.getAttribute('data-palette') || '',
      mode: root.getAttribute('data-mode') || '',
      strokes: stats.strokes,
      dots: stats.dots,
      drawMs: Math.round((ended - started) * 100) / 100
    };
    wrap.setAttribute('data-pattern', state.pattern);
    wrap.setAttribute('data-palette', root.getAttribute('data-palette') || '');
    return state.lastStats;
  }

  function schedulePaint() {
    if (state.level === 'off') return;
    state.dirty = true;
    if (state.raf) return;
    state.raf = (window.requestAnimationFrame || function (f) { return setTimeout(f, 16); })(function () {
      state.raf = 0;
      if (state.level !== 'off') paint();
    });
  }

  /* ============================================================
     五、类名 / 外部状态 / 监听
     ============================================================ */
  function readLevelFromRoot() {
    var cl = root.classList;
    if (!cl) return null;
    if (cl.contains('weave-off') || cl.contains('off-weave')) return 'off';
    if (cl.contains('weave-strong') || cl.contains('weave-on')) return 'strong';
    if (cl.contains('weave-medium')) return 'medium';
    if (cl.contains('weave-soft')) return 'soft';
    return null;
  }
  function writeLevelClass(level) {
    for (var i = 0; i < WEAVE_CLASSES.length; i++) root.classList.remove(WEAVE_CLASSES[i]);
    root.classList.add(LEVEL_CLASS[level] || LEVEL_CLASS.soft);
  }
  function emit() {
    var detail = { level: state.level, pattern: state.pattern, seed: state.seed };
    try { document.dispatchEvent(new CustomEvent('tesseraweavechange', { detail: detail, bubbles: true })); } catch (e) { }
    try { window.dispatchEvent(new CustomEvent('tesseraweavechange', { detail: detail })); } catch (e) { }
  }

  function setLevel(level) {
    var next = normLevel(level);
    if (!next) return state.level;
    if (state.level === next && LEVEL_CLASS[next] && root.classList.contains(LEVEL_CLASS[next]) && !root.classList.contains('weave-on') && !root.classList.contains('off-weave')) {
      if (next !== 'off') schedulePaint();
      return state.level;
    }
    state.level = next;
    if (next !== 'off') state.lastOn = next;
    writeLevelClass(next);
    if (next === 'off') {
      if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
      state.dirty = true;
    } else {
      state.dirty = true;
      schedulePaint();
    }
    emit();
    return state.level;
  }

  function setPattern(name) {
    var next = normPattern(name);
    if (!next) return state.pattern;
    if (next === state.pattern) return state.pattern;
    state.pattern = next;
    if (state.wrap) state.wrap.setAttribute('data-pattern', next);
    state.dirty = true;
    if (state.level !== 'off') schedulePaint();
    emit();
    return state.pattern;
  }

  function setSeed(v) {
    var next = normSeed(v);
    if (next === state.seed) return state.seed;
    state.seed = next;
    state.dirty = true;
    if (state.level !== 'off') schedulePaint();
    emit();
    return state.seed;
  }

  function refresh() {
    state.dirty = true;
    if (state.level === 'off') return null;
    if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
    return paint();
  }

  function onChange() {
    state.dirty = true;
    if (state.level !== 'off') schedulePaint();
  }

  function onResize() {
    if (state.resizeTimer) clearTimeout(state.resizeTimer);
    state.resizeTimer = setTimeout(function () {
      state.resizeTimer = 0;
      var host = state.host || document.querySelector('.backdrop');
      if (!host) return;
      var W = host.clientWidth || window.innerWidth;
      var H = host.clientHeight || window.innerHeight;
      if (Math.abs(W - state.w) < 2 && Math.abs(H - state.h) < 2) return;
      state.dirty = true;
      if (state.level !== 'off') schedulePaint();
    }, 180);
  }

  function startObserver() {
    if (state.observer || !window.MutationObserver) return;
    state.observer = new MutationObserver(function (mutations) {
      var rootLevel = readLevelFromRoot();
      if (rootLevel !== state.level) {
        if (rootLevel === null) {
          // 外部把 weave-* 全摘掉了（例如 settings 打开开关）：回到上一次的强度
          var fallback = state.lastOn || (state.bootConfig && state.bootConfig.level) || DEFAULT_LEVEL;
          state.level = fallback === 'off' ? 'soft' : fallback;
          state.lastOn = state.level;
          writeLevelClass(state.level);
          state.dirty = true;
          if (state.level !== 'off') schedulePaint();
          emit();
          return;
        }
        state.level = rootLevel;
        if (rootLevel !== 'off') state.lastOn = rootLevel;
        state.dirty = true;
        if (rootLevel === 'off') {
          if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
        } else {
          schedulePaint();
        }
        emit();
        return;
      }
      // 只关心颜色/风格属性，class 的其它变动（菜单、光标…）不重画
      var repaint = false;
      for (var i = 0; i < mutations.length; i++) {
        var a = mutations[i].attributeName;
        if (a && a !== 'class') { repaint = true; break; }
      }
      if (repaint) onChange();
    });
    state.observer.observe(root, { attributes: true, attributeFilter: ROOT_ATTRS });
  }

  function idle(fn) {
    if (window.requestIdleCallback) {
      state.idleId = window.requestIdleCallback(function () { state.idleId = 0; fn(); }, { timeout: 900 });
    } else {
      state.idleTimer = setTimeout(function () { state.idleTimer = 0; fn(); }, 90);
    }
  }

  function boot() {
    if (state.booted) return;
    state.booted = true;
    state.bootConfig = readConfig();
    state.pattern = state.bootConfig.pattern || DEFAULT_PATTERN;
    state.seed = state.bootConfig.seed == null ? DEFAULT_SEED : state.bootConfig.seed;

    var fromClass = readLevelFromRoot();
    var initial = fromClass || state.bootConfig.level || DEFAULT_LEVEL;
    state.level = initial;
    if (initial !== 'off') state.lastOn = initial;
    writeLevelClass(initial);

    startObserver();
    window.addEventListener('lookchange', onChange, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && state.dirty && state.level !== 'off') schedulePaint();
    });

    // 首次绘制放在空闲时段：开场/首屏图片优先
    if (initial !== 'off') {
      idle(function () {
        if (state.level === 'off') return;
        if (!state.wrap) ensureLayer();
        if (state.dirty || !state.lastStats.pattern) paint();
      });
    }
  }

  function init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
      boot();
    }
  }

  /* ============================================================
     六、对外接口
     ============================================================ */
  var api = {
    version: VERSION,
    enable: function () {
      if (!state.booted && document.body) boot();
      if (state.level === 'off') setLevel(state.lastOn || DEFAULT_LEVEL);
      else schedulePaint();
      return state.level;
    },
    disable: function () {
      if (!state.booted && document.body) boot();
      return setLevel('off');
    },
    setLevel: function (level) {
      if (!state.booted && document.body) boot();
      return setLevel(level);
    },
    setPattern: function (name) {
      if (!state.booted && document.body) boot();
      return setPattern(name);
    },
    setSeed: function (v) {
      if (!state.booted && document.body) boot();
      return setSeed(v);
    },
    refresh: function () {
      if (!state.booted && document.body) boot();
      return refresh();
    },
    stats: function () {
      var s = {};
      for (var k in state.lastStats) if (Object.prototype.hasOwnProperty.call(state.lastStats, k)) s[k] = state.lastStats[k];
      s.level = state.level;
      s.pattern = state.pattern;
      s.seed = state.seed;
      s.mounted = !!(state.wrap && state.wrap.isConnected);
      s.available = !!document.querySelector('.backdrop');
      return s;
    }
  };
  Object.defineProperty(api, 'level', { get: function () { return state.level; }, enumerable: true });
  Object.defineProperty(api, 'pattern', { get: function () { return state.pattern; }, enumerable: true });
  Object.defineProperty(api, 'seed', { get: function () { return state.seed; }, enumerable: true });

  window.TesseraBg = api;
  init();
})();
