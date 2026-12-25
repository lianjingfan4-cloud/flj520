/* ============================================================
   storysky.js — 瀚海撷星：把 300 篇故事画成一片会动的星空
   ------------------------------------------------------------
   每颗星 = 一篇故事；星越大 = 这一篇越长；同一簇的星之间牵着淡淡的线。
   · 星会缓慢呼吸、游移，星尘在底下慢慢飘，偶尔一颗流星划过（只是好看，不碍事）。
   · 「抽一颗」：一颗亮流星在星海里盘桓几圈，落在随机一颗星上，右边就会翻开那篇。
     （原来单独的「巡游」已并进来，不再有按钮。）
   · 搜索：找一句话、一个词，对不上的星会暗下去。
   · 下面：三百个题目排成几行，一行往左、一行往右，慢慢流动。
   ============================================================ */
(function () {
  'use strict';

  const STORIES = window.STORIES || [];
  const cv = document.getElementById('sky');
  const ctx = cv ? cv.getContext('2d') : null;
  const panel = document.getElementById('panel');
  const listEl = document.getElementById('list');
  const searchEl = document.getElementById('search');
  const countEl = document.getElementById('stCount');
  const drawBtn = document.getElementById('drawBtn');
  const mapBtn = document.getElementById('mapBtn');
  const LAST_KEY = 'nova-last-star';

  let W = 0, H = 0, dpr = 1;
  let stars = [];
  let hubs = [];
  let clusters = [];
  let dust = [];
  let meteors = [];
  let hover = -1, active = -1;
  let filter = '';
  let mx = 0, my = 0;
  let cometAnim = null;
  let drawBusy = false;

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAGS = [];
  const HUB_N = 6;

  /* ---------- 小工具 ---------- */
  function css(name, fallback) {
    const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    return v || fallback;
  }
  const COL = { a1: '#7cf3ff', fg: '#ffffff', dim: '#8899aa' };
  function refreshColors() {
    COL.a1 = css('--a1', '#7cf3ff');
    COL.fg = css('--fg', '#ffffff');
    COL.dim = css('--fg-faint', '#8899aa');
  }
  function en() { return document.documentElement.getAttribute('lang') === 'en'; }
  function T(zh, other) { return en() ? other : zh; }

  /* 把主题变量（可能是 #rgb / #rrggbb / rgb()）变成 rgba() 字符串 */
  function rgba(c, a) {
    c = String(c || '').trim();
    let r = 255, g = 255, b = 255;
    let m = c.match(/^#([0-9a-f]{3})$/i);
    if (m) {
      r = parseInt(m[1][0] + m[1][0], 16); g = parseInt(m[1][1] + m[1][1], 16); b = parseInt(m[1][2] + m[1][2], 16);
    } else if ((m = c.match(/^#([0-9a-f]{6})$/i))) {
      r = parseInt(m[1].slice(0, 2), 16); g = parseInt(m[1].slice(2, 4), 16); b = parseInt(m[1].slice(4, 6), 16);
    } else if ((m = c.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i))) {
      r = +m[1]; g = +m[2]; b = +m[3];
    }
    return 'rgba(' + Math.round(r) + ',' + Math.round(g) + ',' + Math.round(b) + ',' + a + ')';
  }

  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a += 0x6D2B79F5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function matches(s) {
    if (!filter) return true;
    const hay = (s.t + ' ' + s.b + ' ' + (s.tags || []).join(' ')).toLowerCase();
    return hay.indexOf(filter) >= 0;
  }

  /* ---------- 布局：六簇 + 中间一团散星（分组只用于构图，不再显示分类） ---------- */
  function computeTags() {
    const n = {};
    STORIES.forEach(function (s) { (s.tags || []).forEach(function (t) { n[t] = (n[t] || 0) + 1; }); });
    TAGS.length = 0;
    Object.keys(n).sort(function (a, b) { return n[b] - n[a]; })
      .slice(0, HUB_N)
      .forEach(function (t) { TAGS.push({ tag: t, n: n[t] }); });
  }

  function layout() {
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(320, rect.width);
    H = Math.max(240, rect.height);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    computeTags();
    const k = TAGS.length || 1;
    const cx = W / 2, cy = H / 2;
    const RX = Math.min(W, H) * 0.36, RY = Math.min(W, H) * 0.29;

    hubs = TAGS.map(function (t, i) {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / k;
      return { tag: t.tag, n: t.n, x: cx + Math.cos(ang) * RX, y: cy + Math.sin(ang) * RY, count: 0 };
    });
    const misc = { tag: '', n: 0, x: cx, y: cy, count: 0, misc: true };

    stars = STORIES.map(function (s, i) {
      const tags = (s.tags || []).filter(function (t) { return TAGS.some(function (x) { return x.tag === t; }); });
      const rand = rng(i * 2654435761 + 17);
      let hub = misc;
      if (tags.length) hub = hubs.filter(function (h) { return h.tag === tags[0]; })[0] || misc;
      hub.count++;
      const spread = Math.min(W, H) * (hub.misc ? 0.30 : 0.105);
      const rr = spread * (0.18 + 0.82 * Math.sqrt(rand()));
      const ang = rand() * Math.PI * 2;
      let x = hub.x + Math.cos(ang) * rr * (hub.misc ? 1.5 : 1);
      let y = hub.y + Math.sin(ang) * rr * 0.78;
      if (tags[1]) {
        const h2 = hubs.filter(function (h) { return h.tag === tags[1]; })[0];
        if (h2) { x += (h2.x - x) * 0.1; y += (h2.y - y) * 0.1; }
      }
      const len = (s.b || '').length;
      return {
        i: i,
        x: Math.max(8, Math.min(W - 8, x)),
        y: Math.max(8, Math.min(H - 8, y)),
        cx: x, cy: y,
        r: 1.05 + Math.min(2.5, Math.sqrt(len) * 0.125),
        len: len,
        tw: rand() * Math.PI * 2,
        drift: 0.55 + rand() * 1.1,
        hub: hub
      };
    });

    clusters = hubs.concat([misc]);
    clusters.forEach(function (h) {
      const set = stars.filter(function (s) { return s.hub === h; });
      set.sort(function (a, b) {
        return Math.atan2(a.y - h.y, a.x - h.x) - Math.atan2(b.y - h.y, b.x - h.x);
      });
      h.stars = set;
    });

    // 星尘（只是气氛，不参与点击）
    const dr = rng(20261223);
    dust = [];
    const dn = Math.round(Math.min(120, Math.max(48, W * H / 8000)));
    for (let i = 0; i < dn; i++) {
      dust.push({
        x: dr() * W, y: dr() * H,
        r: 0.35 + dr() * 1.05,
        a: 0.12 + dr() * 0.38,
        ph: dr() * Math.PI * 2,
        sp: 0.15 + dr() * 0.55,
        amp: 4 + dr() * 16
      });
    }
  }

  function starPos(s, time) {
    // 很慢的游移，让星图像在呼吸（拖得太远会显得晕，3px 以内）
    s.cx = s.x + Math.sin(time * 0.00011 + s.tw) * 2.6 * s.drift;
    s.cy = s.y + Math.cos(time * 0.00009 + s.tw * 1.3) * 2.0 * s.drift;
    return s;
  }

  /* ---------- 抽一颗的流星路径 ---------- */
  function cometPos(anim, t) {
    // 从外圈起跑，绕着整片星海转 turns 圈，半径越收越小，最后正好落在目标星上。
    const target = stars[anim.target];
    if (!target) return { x: W / 2, y: H / 2 };
    const cx = W / 2, cy = H / 2;
    const tx = target.x - cx, ty = (target.y - cy) / 0.72;
    const angEnd = Math.atan2(ty, tx);
    const rEnd = Math.hypot(tx, ty);
    const k = 1 - Math.pow(1 - t, 1.55);
    const ang = angEnd + anim.turns * Math.PI * 2 * (1 - k);
    const R0 = Math.min(W * 0.46, H * 0.68);
    const r = rEnd + (R0 - rEnd) * (1 - k);
    return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r * 0.72 };
  }

  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---------- 画 ---------- */
  function paint(c, time, o) {
    o = o || {};
    if (!c) return;
    c.clearRect(0, 0, W, H);

    const A = COL.a1, F = COL.fg;

    /* 1. 深空底色与流动的星云（只在屏幕上看；导出时是干净底） */
    if (!o.export) {
      const bgGlow = c.createRadialGradient(W * 0.5, H * 0.52, 0, W * 0.5, H * 0.52, Math.max(W, H) * 0.68);
      bgGlow.addColorStop(0, rgba(A, 0.10));
      bgGlow.addColorStop(0.55, rgba(A, 0.035));
      bgGlow.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = bgGlow;
      c.fillRect(0, 0, W, H);
    }

    // 星云团：绕着每簇慢慢旋，带来“星海在流”的感觉
    if (!o.export) {
      c.globalCompositeOperation = 'lighter';
      hubs.forEach(function (h, i) {
        const ax = h.x + Math.sin(time * 0.00021 + i * 1.7) * 12;
        const ay = h.y + Math.cos(time * 0.00017 + i * 2.1) * 9;
        const rr = Math.min(W, H) * 0.27;
        const gr = c.createRadialGradient(ax, ay, 0, ax, ay, rr);
        gr.addColorStop(0, rgba(A, 0.055 + 0.012 * Math.sin(time * 0.0005 + i)));
        gr.addColorStop(0.5, rgba(A, 0.022));
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gr;
        c.fillRect(ax - rr, ay - rr, rr * 2, rr * 2);
      });
      c.globalCompositeOperation = 'source-over';

      /* 星尘：缓慢上浮 / 飘荡 */
      dust.forEach(function (d) {
        const dx = d.x + Math.sin(time * 0.00013 * d.sp + d.ph) * d.amp;
        const dy = ((d.y - time * 0.0025 * d.sp) % H + H) % H;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.0004 * d.sp + d.ph));
        c.globalAlpha = d.a * tw;
        c.fillStyle = i_dustColor(d, time);
        c.beginPath();
        c.arc(dx, dy, d.r, 0, Math.PI * 2);
        c.fill();
      });
      c.globalAlpha = 1;
    }

    /* 2. 星座连线 */
    c.lineWidth = 0.6;
    const maxChord = Math.min(W, H) * 0.24;
    clusters.forEach(function (h) {
      const set = h.stars || [];
      let links = 0;
      for (let i = 0; i < set.length; i++) {
        const a = starPos(set[i], time), b = starPos(set[(i + 1) % set.length], time);
        if (!b || set.length < 3) break;
        const dx = a.cx - b.cx, dy = a.cy - b.cy;
        if (dx * dx + dy * dy > maxChord * maxChord) continue;
        if (links++ > 34) break;
        const on = matches(STORIES[a.i]) || matches(STORIES[b.i]);
        const lit = a.i === active || b.i === active || a.i === hover || b.i === hover;
        c.strokeStyle = on
          ? rgba(A, (o.export ? 0.16 : 0.09) + (lit ? 0.16 : 0) + 0.025 * Math.sin(time * 0.0007 + i))
          : 'rgba(255,255,255,0.024)';
        c.beginPath();
        c.moveTo(a.cx, a.cy);
        c.lineTo(b.cx, b.cy);
        c.stroke();
      }
      // 簇心到最近三颗的细辐条
      const near = set.slice().sort(function (a, b) {
        return (a.x - h.x) ** 2 + (a.y - h.y) ** 2 - ((b.x - h.x) ** 2 + (b.y - h.y) ** 2);
      }).slice(0, 3);
      near.forEach(function (s) {
        starPos(s, time);
        c.strokeStyle = rgba(A, 0.06);
        c.beginPath();
        c.moveTo(h.x, h.y);
        c.lineTo(s.cx, s.cy);
        c.stroke();
      });
    });

    /* 3. 光标附近一团微光 */
    if (!o.export) {
      const g = c.createRadialGradient(mx, my, 0, mx, my, 140);
      g.addColorStop(0, rgba(A, 0.085));
      g.addColorStop(1, rgba(A, 0));
      c.fillStyle = g;
      c.fillRect(mx - 140, my - 140, 280, 280);
    }

    /* 4. 星星 */
    stars.forEach(function (s) {
      starPos(s, time);
      const on = matches(STORIES[s.i]);
      const isHover = s.i === hover;
      const isActive = s.i === active;
      const tw = 0.6 + 0.4 * Math.sin(time / 900 + s.tw);
      let rad = s.r * (isHover ? 2.0 : isActive ? 2.35 : 1) * (on ? 1 : 0.5);
      if (isActive) rad *= 1 + 0.12 * Math.sin(time / 260);

      if (!o.export && (isHover || isActive)) {
        const halo = c.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, rad * 10);
        halo.addColorStop(0, rgba(A, 0.25 * tw + (isHover ? 0.16 : 0)));
        halo.addColorStop(0.45, rgba(A, 0.07));
        halo.addColorStop(1, rgba(A, 0));
        c.fillStyle = halo;
        c.beginPath();
        c.arc(s.cx, s.cy, rad * 10, 0, Math.PI * 2);
        c.fill();
      }

      c.beginPath();
      c.arc(s.cx, s.cy, rad, 0, Math.PI * 2);
      c.fillStyle = on ? A : COL.dim;
      c.globalAlpha = on ? (0.42 + 0.58 * tw) : 0.13;
      c.fill();
      c.globalAlpha = 1;

      // 亮一些的星带一枚很小的十字星芒
      if (on && s.r > 1.75 && !o.export) {
        c.globalAlpha = 0.16 + 0.2 * tw;
        c.strokeStyle = A;
        c.lineWidth = 0.6;
        const q = s.r * 3.4;
        c.beginPath(); c.moveTo(s.cx - q, s.cy); c.lineTo(s.cx + q, s.cy);
        c.moveTo(s.cx, s.cy - q); c.lineTo(s.cx, s.cy + q);
        c.stroke();
        c.globalAlpha = 1;
      }
    });

    /* 5. 偶偶自己划过的流星（只是好看，不参与点击） */
    if (!o.export) {
      meteors.forEach(function (m) {
        const a = Math.sin(Math.PI * Math.min(1, m.life));
        const tailX = m.x - m.vx * 10, tailY = m.y - m.vy * 10;
        const g = c.createLinearGradient(m.x, m.y, tailX, tailY);
        g.addColorStop(0, rgba(F, 0.85 * a));
        g.addColorStop(0.45, rgba(A, 0.42 * a));
        g.addColorStop(1, rgba(A, 0));
        c.strokeStyle = g;
        c.lineWidth = 1.5;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(m.x, m.y);
        c.lineTo(tailX, tailY);
        c.stroke();
        c.fillStyle = rgba(F, a);
        c.beginPath();
        c.arc(m.x, m.y, 1.5, 0, Math.PI * 2);
        c.fill();
      });
    }

    /* 6. 抽一颗时：一颗亮流星在星海里盘桓、绕圈，最后落在目标星上 */
    if (cometAnim && !o.export) {
      const t = cometAnim.t === undefined ? 0 : cometAnim.t;
      if (t > 0) {
        c.globalCompositeOperation = 'lighter';
        // 轨迹上的亮点
        c.lineCap = 'round';
        c.lineJoin = 'round';
        const N = 26;
        for (let k = 0; k < N; k++) {
          const tk = Math.max(0, t - k * 0.011);
          if (t - tk <= 0) continue;
          const p0 = cometPos(cometAnim, Math.max(0, tk - 0.006));
          const p1 = cometPos(cometAnim, tk);
          const fade = Math.pow(1 - k / N, 1.4);
          c.strokeStyle = rgba(k < 4 ? F : A, 0.62 * fade);
          c.lineWidth = Math.max(0.6, 3.2 * fade * (0.5 + 0.5 * t));
          c.beginPath();
          c.moveTo(p0.x, p0.y);
          c.lineTo(p1.x, p1.y);
          c.stroke();
        }
        // 散落的碎光
        for (let k = 0; k < 12; k++) {
          const tk = Math.max(0, t - 0.018 - k * 0.017);
          const pp = cometPos(cometAnim, tk);
          const ang = k * 2.4 + t * 20;
          const off = (1 + k * 0.5) * (0.6 + 0.4 * Math.sin(time * 0.01 + k));
          c.fillStyle = rgba(k % 3 ? A : F, 0.32 * (1 - k / 14));
          c.beginPath();
          c.arc(pp.x + Math.cos(ang) * off * 2.2, pp.y + Math.sin(ang) * off * 1.6, 0.7 + 0.5 * (1 - k / 12), 0, Math.PI * 2);
          c.fill();
        }
        // 流星头
        const p = cometPos(cometAnim, t);
        const hg = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 34);
        hg.addColorStop(0, rgba(F, 0.96));
        hg.addColorStop(0.22, rgba(A, 0.72));
        hg.addColorStop(0.55, rgba(A, 0.22));
        hg.addColorStop(1, rgba(A, 0));
        c.fillStyle = hg;
        c.beginPath();
        c.arc(p.x, p.y, 34, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = rgba(F, 1);
        c.beginPath();
        c.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        c.fill();
        c.globalCompositeOperation = 'source-over';

        // 快落上去时，目标星也亮一下
        const target = stars[cometAnim.target];
        if (target && t > 0.82) {
          const k = (t - 0.82) / 0.18;
          c.strokeStyle = rgba(A, 0.5 * k);
          c.lineWidth = 1.2;
          c.beginPath();
          c.arc(target.cx, target.cy, 6 + 18 * k, 0, Math.PI * 2);
          c.stroke();
        }
      }
    }

    if (o.export) {
      c.textAlign = 'left';
      c.textBaseline = 'top';
      const T1 = T('瀚海撷星 · ' + STORIES.length + ' 颗星', 'GATHERING STARS · ' + STORIES.length);
      c.fillStyle = rgba('#ffffff', 0.62);
      c.font = '600 13px "JetBrains Mono", monospace';
      c.fillText(T1, 16, 14);
      c.fillStyle = rgba('#ffffff', 0.3);
      c.font = '9px "JetBrains Mono", monospace';
      c.fillText('FAN LIANJING · STARS', 16, 36);
    }
  }
  // 星尘的颜色在 paint 里会用到；放外面避免闭包问题
  function i_dustColor(d, time) {
    return (d.ph % 5 < 1.3) ? rgba(COL.fg, 0.55) : rgba(COL.a1, 0.65);
  }

  function draw(time) {
    if (!ctx) return;
    // 推进入抽一颗的进度
    if (cometAnim) {
      const t = Math.min(1, (time - cometAnim.t0) / cometAnim.dur);
      cometAnim.t = t;
      if (t >= 1 && !cometAnim.done) {
        cometAnim.done = true;
        finishDraw();
      }
    }
    paint(ctx, time, {});
    requestAnimationFrame(draw);
  }

  /* ---------- 交互 ---------- */
  function hit(x, y) {
    let best = -1, bd = 15 * 15;
    stars.forEach(function (s) {
      const d = (s.cx - x) * (s.cx - x) + (s.cy - y) * (s.cy - y);
      const lim = Math.max(10, s.r * 2.8);
      if (d < lim * lim && d < bd) { bd = d; best = s.i; }
    });
    return best;
  }

  function localXY(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  if (cv) {
    cv.addEventListener('pointermove', function (e) {
      const p = localXY(e);
      mx = p.x; my = p.y;
      hover = drawBusy ? -1 : hit(p.x, p.y);
      cv.style.cursor = hover >= 0 ? 'pointer' : 'crosshair';
    });
    cv.addEventListener('pointerleave', function () { hover = -1; });
    cv.addEventListener('click', function (e) {
      if (drawBusy) return;
      const p = localXY(e);
      const i = hit(p.x, p.y);
      if (i >= 0) open(i);
    });
  }

  /* ------------------------------------------------------------
     每日 5 篇故事（2026-12-25）
     · 匿名访客每天可以打开 5 篇不同的故事（第一次打开算一篇；同一天重读已读过的免费）。
     · 读满以后，再点星 / 抽一颗 / 点题目 / 点索引，都会先翻开「借钥帖」而不是故事。
     · 星图、300 个题目、搜索、索引都还在，不受额度影响；只是「新打开一篇」要过门。
     · 主人 / 无限制 / 被批准的访客按 AccessKit 的额度放行。
     ------------------------------------------------------------ */
  let gateBusy = false;

  function seenToday(sid) {
    const st = window.AccessKit && window.AccessKit.status();
    return !!(sid && st && st.seen && st.seen.stories && st.seen.stories.indexOf(sid) >= 0);
  }
  function canOpenStory(i) {
    const s = STORIES[i];
    if (!s) return false;
    const st = window.AccessKit && window.AccessKit.status();
    if (!st) return false;
    if (st.unlimited || st.admin) return true;
    if (seenToday(s.id)) return true;
    return !!(st.remaining && st.remaining.stories > 0);
  }
  function openGateStories() {
    if (window.AccessKit) window.AccessKit.openGate('stories', { mode: 'stories' });
  }
  function reportDeniedStory(s) {
    if (s && window.AccessKit && window.AccessKit.reportDenied) {
      window.AccessKit.reportDenied('story_open', { storyId: s.id, title: s.t });
    }
  }
  function open(i, opts) {
    const s = STORIES[i];
    if (!s) return Promise.resolve(false);
    if (!window.AccessKit) { showStory(i); return Promise.resolve(true); }
    if (!window.AccessKit.status()) {
      return window.AccessKit.ready.then(function () { return open(i, opts); });
    }
    const st = window.AccessKit.status();
    if (st.unlimited || st.admin || seenToday(s.id)) { showStory(i); return Promise.resolve(true); }
    if (!st.remaining || st.remaining.stories <= 0) {
      reportDeniedStory(s);
      openGateStories();
      return Promise.resolve(false);
    }
    if (gateBusy) return Promise.resolve(false);
    gateBusy = true;
    return window.AccessKit.use('stories', { storyId: s.id, title: s.t, path: location.pathname }).then(function (res) {
      gateBusy = false;
      if (res.allowed) { showStory(i); return true; }
      if (res.error === 'limit') { openGateStories(); return false; }
      if (res.error === 'rate_limited') {
        if (window.Site) window.Site.toast(res.message || '翻得有点快，歇一会儿再读。');
        return false;
      }
      if (window.Site) window.Site.toast(res.message || '星图暗了一下，稍后再点。');
      return false;
    });
  }

  function showStory(i) {
    active = i;
    const s = STORIES[i];
    if (!s) return;
    const no = en() ? 'No. ' + String(i + 1).padStart(3, '0') : '第 ' + String(i + 1).padStart(3, '0') + ' 颗';
    panel.innerHTML =
      '<p class="st-kicker">' + no + ' <span class="st-readtime">' + (s.b || '').length + ' ' + T('字', 'chars') + '</span></p>' +
      '<h2 class="st-t">' + s.t + '</h2>' +
      '<p class="st-b">' + s.b + '</p>' +
      '<p class="st-meta"><span>' + T('瀚海撷星', 'Gathering Stars') + '</span><span style="margin-left:auto">' + T('第 ' + String(i + 1).padStart(3, '0') + ' 颗 / 共 ' + STORIES.length + ' 颗', 'No. ' + (i + 1) + ' of ' + STORIES.length) + '</span></p>';
    panel.classList.remove('pool-in');
    void panel.offsetWidth;
    panel.classList.add('pool-in');
    try { localStorage.setItem(LAST_KEY, s.id); } catch (e) { }
    try { localStorage.setItem('nova-last-star-no', String(i + 1)); } catch (e) { }
    // 深链：把当前这篇写进地址，刷新 / 分享还停在这颗星
    try { history.replaceState(null, '', '?s=' + encodeURIComponent(s.id)); } catch (e) { }
    if (window.Site) window.Site.track('story:open', s.id);
    if (window.Arcade) window.Arcade.setBest('story', 1);
    syncPills();
  }

  function openId(sid, opts) {
    const i = STORIES.findIndex(function (s) { return s.id === sid; });
    if (i < 0) return false;
    const p = open(i);
    if (p && typeof p.then === 'function') {
      p.then(function (ok) {
        if (!ok || (opts && opts.scroll === false)) return;
        const stage = document.querySelector('.st-stage');
        const target = window.matchMedia('(max-width: 940px)').matches ? panel : stage;
        if (target) {
          const y = target.getBoundingClientRect().top + window.scrollY - 80;
          window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
        }
      });
    } else if (!opts || opts.scroll !== false) {
      const stage = document.querySelector('.st-stage');
      const target = window.matchMedia('(max-width: 940px)').matches ? panel : stage;
      if (target) {
        const y = target.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    return true;
  }

  function filteredIndexes() {
    const out = [];
    STORIES.forEach(function (s, i) { if (matches(s)) out.push(i); });
    return out;
  }

  /* ---------- 抽一颗：流星盘桓几圈 → 落在一颗星上 ---------- */
  function setBusy(on) {
    drawBusy = on;
    if (drawBtn) {
      drawBtn.classList.toggle('busy', on);
      drawBtn.disabled = on;
      drawBtn.setAttribute('aria-busy', on ? 'true' : 'false');
    }
  }

  function finishDraw() {
    const anim = cometAnim;
    if (!anim) { setBusy(false); return; }
    open(anim.target);
    // 让流星余光再停一小会儿，然后收掉
    setTimeout(function () {
      if (cometAnim === anim) cometAnim = null;
      setBusy(false);
    }, reduce ? 0 : 520);
    // 右边翻开的那篇若在手机屏幕外，滚过去
    if (window.matchMedia('(max-width: 940px)').matches && anim.fromButton) {
      setTimeout(function () {
        const y = panel.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      }, 120);
    }
  }

  function drawRandom() {
    if (drawBusy) return;
    if (window.AccessKit && !window.AccessKit.status()) {
      window.AccessKit.ready.then(function () { drawRandom(); });
      return;
    }
    const pool = filteredIndexes();
    if (!pool.length) {
      if (window.Site) window.Site.toast(T('照这个条件，一颗星也没找到。换一个词再试试。', 'No star answers under this filter. Try another word.'));
      return;
    }
    let target = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1) {
      let guard = 0;
      while (target === active && guard++ < 8) target = pool[Math.floor(Math.random() * pool.length)];
    }
    if (window.AccessKit && !canOpenStory(target)) {
      reportDeniedStory(STORIES[target]);
      openGateStories();
      return;
    }
    if (reduce) {
      open(target);
      return;
    }
    setBusy(true);
    hover = -1;
    if (searchEl && document.activeElement === searchEl) searchEl.blur();
    cometAnim = {
      t0: performance.now(),
      dur: 2500,
      turns: 2.35 + Math.random() * 0.45,
      target: target,
      t: 0,
      done: false,
      fromButton: true
    };
    if (window.Site) window.Site.track('story:draw', STORIES[target] && STORIES[target].id);
  }

  if (drawBtn) drawBtn.addEventListener('click', drawRandom);

  /* ---------- 偶偶一颗流星自己划过 ---------- */
  function spawnMeteor() {
    if (reduce) return;
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -40 : W * (0.3 + Math.random() * 0.6);
    const y = fromLeft ? H * Math.random() * 0.45 : -30;
    const vx = fromLeft ? 5.0 : 4.2;
    const vy = fromLeft ? 3.1 : 3.5;
    meteors.push({ x: x, y: y, vx: vx, vy: vy, life: 0, speed: 0.008 + Math.random() * 0.006 });
  }
  function tickMeteors() {
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += m.speed;
      m.x += m.vx;
      m.y += m.vy;
      if (m.life >= 1 || m.x > W + 80 || m.y > H + 80) meteors.splice(i, 1);
    }
  }
  function loopMeteors() {
    setTimeout(function () {
      spawnMeteor();
      loopMeteors();
    }, 8000 + Math.random() * 11000);
  }

  /* ---------- 存一张星图 ---------- */
  if (mapBtn) {
    mapBtn.addEventListener('click', function () {
      const scale = 2;
      const c = document.createElement('canvas');
      c.width = Math.round(W * scale);
      c.height = Math.round(H * scale);
      const g = c.getContext('2d');
      g.fillStyle = css('--bg', '#05060c');
      g.fillRect(0, 0, c.width, c.height);
      g.save();
      g.scale(scale, scale);
      paint(g, 0, { export: true });
      g.restore();
      const a = document.createElement('a');
      a.download = T('瀚海撷星-' + STORIES.length + '颗星.png', 'hanhai-stars-' + STORIES.length + '.png');
      a.href = c.toDataURL('image/png');
      a.click();
      if (window.Site) window.Site.toast(T('存好了，这张星图已经下载下来了。', 'Saved. The chart has been downloaded.'));
    });
  }

  /* ---------- 下面：三百个题目，排成几行，一行左、一行右地流动 ---------- */
  function pillHTML(o, clone) {
    const no = String(o.i + 1).padStart(3, '0');
    return '<button type="button" class="st-pill" data-i="' + o.i + '"' + (clone ? ' tabindex="-1"' : '') + '><i>' + no + '</i>' + o.s.t + '</button>';
  }

  function paintList() {
    if (!listEl) return;
    const hits = [];
    STORIES.forEach(function (s, i) { if (matches(s)) hits.push({ s: s, i: i }); });
    if (!hits.length) {
      listEl.innerHTML = '<p class="st-empty">' + T('按这个条件，一篇也没对上。换个词再试试。', 'No story answers to that. Try another word.') + '</p>';
      return;
    }
    if (hits.length <= 40) {
      listEl.innerHTML = '<div class="st-hits">' + hits.map(function (o) { return pillHTML(o, false); }).join('') + '</div>';
    } else {
      const rows = 8;
      const buckets = [];
      for (let r = 0; r < rows; r++) buckets.push([]);
      hits.forEach(function (o, k) { buckets[k % rows].push(o); });
      listEl.innerHTML = buckets.map(function (b, r) {
        const set = b.map(function (o) { return pillHTML(o, false); }).join('');
        const setClone = b.map(function (o) { return pillHTML(o, true); }).join('');
        // 原来的流动速度是每颗约 1.35 秒（最短 38 秒一圈）；用户说太快，放慢到三分之一：
        // 每颗约 4.05 秒，最短 114 秒一圈。要再调速度只改这里。
        const dur = Math.max(114, Math.round(b.length * 4.05));
        return '<div class="st-mq-row' + (r % 2 ? ' rev' : '') + '">' +
          '<div class="st-mq-track" style="--dur:' + dur + 's">' +
            '<div class="st-mq-set">' + set + '</div>' +
            '<div class="st-mq-set" aria-hidden="true">' + setClone + '</div>' +
          '</div></div>';
      }).join('');
    }
    syncPills();
  }

  function syncPills() {
    if (!listEl) return;
    Array.prototype.forEach.call(listEl.querySelectorAll('.st-pill'), function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-i'), 10) === active);
    });
  }

  if (listEl) {
    listEl.addEventListener('click', function (e) {
      const b = e.target.closest('.st-pill');
      if (!b) return;
      const i = parseInt(b.getAttribute('data-i'), 10);
      if (isNaN(i)) return;
      open(i);
      const stage = document.querySelector('.st-stage');
      if (stage) {
        const y = stage.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      }
    });
  }

  if (searchEl) {
    searchEl.addEventListener('input', function () {
      filter = searchEl.value.trim().toLowerCase();
      paintList();
    });
  }

  /* ---------- 启动 ---------- */
  function countText() {
    if (!countEl) return;
    countEl.textContent = STORIES.length + T(' 颗星', ' stars');
  }

  function boot() {
    countText();
    layout();
    refreshColors();
    paintList();
    requestAnimationFrame(draw);
    loopMeteors();
    let lastTick = 0;
    setInterval(function () {
      const now = performance.now();
      if (now - lastTick > 30) { tickMeteors(); lastTick = now; }
    }, 30);

    // 上次停在哪颗星
    let last = '';
    try { last = localStorage.getItem(LAST_KEY) || ''; } catch (e) { }
    if (last && panel) {
      const idx = STORIES.findIndex(function (s) { return s.id === last; });
      if (idx >= 0 && !/[?&]s=/.test(location.search)) {
        panel.innerHTML = '<p class="st-kicker">' + T('上回翻到这儿', 'Thou stoppedst here last') + '</p>' +
          '<h2 class="st-t">' + STORIES[idx].t + '</h2>' +
          '<p class="st-empty">' + T('接着读这一颗？或者点「抽一颗」，让星图再替你挑一篇。', 'Read on? Or let the chart draw another for thee.') + '</p>' +
          '<p class="st-meta"><button class="st-aux" type="button" id="resumeBtn">' + T('接着读这一颗', 'Read this star') + '</button></p>';
        const rb = document.getElementById('resumeBtn');
        if (rb) rb.addEventListener('click', function () { open(idx); });
      }
    }

    // 深链：?s=p001 打开某篇 / ?q=玻璃 搜正文
    let qp = null;
    try { qp = new URLSearchParams(location.search); } catch (e) { }
    if (qp) {
      const qText = qp.get('q');
      const qStory = qp.get('s');
      if (qText) { filter = qText.trim().toLowerCase(); if (searchEl) searchEl.value = qText.trim(); paintList(); }
      if (qStory) {
        const si = STORIES.findIndex(function (s) { return s.id === qStory; });
        if (si >= 0) {
          open(si);
          setTimeout(function () {
            if (window.matchMedia('(max-width: 940px)').matches && panel) {
              const y = panel.getBoundingClientRect().top + window.scrollY - 84;
              window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
            } else {
              const stage = document.querySelector('.st-stage');
              if (stage) {
                const y = stage.getBoundingClientRect().top + window.scrollY - 84;
                if (window.scrollY > y + 20) window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
              }
            }
          }, 220);
        }
      }
    }
  }

  window.addEventListener('resize', function () { layout(); });
  document.addEventListener('langchange', function () {
    countText();
    refreshColors();
    if (active >= 0) showStory(active);
    paintList();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 给别处用的一个小接口 */
  window.StorySky = {
    stars: function () { return stars; },
    open: function (i) { open(i); },
    openId: function (id, opts) { return openId(id, opts); },
    draw: function () { drawRandom(); },
    search: function (q) {
      if (searchEl) searchEl.value = q || '';
      filter = String(q || '').trim().toLowerCase();
      paintList();
      const stage = document.querySelector('.st-stage');
      if (stage) {
        const y = stage.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
      }
    },
    last: function () {
      try { return localStorage.getItem(LAST_KEY) || ''; } catch (e) { return ''; }
    },
    quota: function () { return window.AccessKit ? window.AccessKit.status() : null; },
    canOpen: function (i) { return canOpenStory(i); }
  };
})();
