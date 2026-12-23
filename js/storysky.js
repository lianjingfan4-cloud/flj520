/* ============================================================
   storysky.js — 瀚海撷星：把 300 篇故事画成一张星图
   ------------------------------------------------------------
   以前是一条螺旋星链；现在是六个星座：
     · 每颗星 = 一篇故事
     · 星越大 = 这篇越长（星等）
     · 同一条标签的故事聚成一簇，簇内按角度连线
     · 打字/点标签 = 聚光灯：不相关的星暗下去
     · 流星每隔半分钟划一颗，点中它 = 随机一篇
     · 「存一张星图」把当前这张图导成 PNG
   ============================================================ */
(function () {
  'use strict';

  const STORIES = window.STORIES || [];
  const cv = document.getElementById('sky');
  const ctx = cv ? cv.getContext('2d') : null;
  const panel = document.getElementById('panel');
  const listEl = document.getElementById('list');
  const searchEl = document.getElementById('search');
  const tagBar = document.getElementById('tagBar');
  const countEl = document.getElementById('stCount');
  const tourBtn = document.getElementById('tourBtn');
  const mapBtn = document.getElementById('mapBtn');
  const LAST_KEY = 'nova-last-star';
  const TAG_EN = {
    '吃的': 'Food', '老屋': 'The old house', '钱': 'Money', '学校': 'School',
    '母亲': 'Mother', '物件': 'Things', '摩托': 'Motorbike', '动物': 'Animals',
    '奶奶': 'Grandmother', '高密': 'Gaomi', '父亲': 'Father', '天气': 'Weather',
    '生病': 'Illness', '潍坊': 'Weifang'
  };

  let W = 0, H = 0, dpr = 1;
  let stars = [];
  let hubs = [];
  let clusters = [];
  let meteors = [];
  let hover = -1, active = -1;
  let filter = '', activeTag = '';
  let mx = 0, my = 0;
  let touring = false, tourTimer = 0, tourCursor = 0;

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
  function tg(tag) { return en() ? (TAG_EN[tag] || tag) : tag; }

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
    if (activeTag && (s.tags || []).indexOf(activeTag) < 0) return false;
    if (!filter) return true;
    const hay = (s.t + ' ' + s.b + ' ' + (s.tags || []).join(' ')).toLowerCase();
    return hay.indexOf(filter) >= 0;
  }

  /* ---------- 布局：六簇 + 中间一团散星 ---------- */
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
        x: Math.max(6, Math.min(W - 6, x)),
        y: Math.max(6, Math.min(H - 6, y)),
        r: 1.05 + Math.min(2.5, Math.sqrt(len) * 0.125),
        len: len,
        tw: rand() * Math.PI * 2,
        tags: tags,
        hub: hub
      };
    });

    // 每簇：按绕簇心的角度排，连成星座
    clusters = hubs.concat([misc]);
    clusters.forEach(function (h) {
      const set = stars.filter(function (s) { return s.hub === h; });
      set.sort(function (a, b) {
        return Math.atan2(a.y - h.y, a.x - h.x) - Math.atan2(b.y - h.y, b.x - h.x);
      });
      h.stars = set;
    });
  }

  /* ---------- 画 ---------- */
  function paint(c, time, o) {
    o = o || {};
    if (!c) return;
    c.clearRect(0, 0, W, H);

    /* 星座连线：簇内相邻两颗，太长的弦不要 */
    c.lineWidth = 0.55;
    const maxChord = Math.min(W, H) * 0.24;
    clusters.forEach(function (h) {
      const set = h.stars || [];
      let links = 0;
      for (let i = 0; i < set.length; i++) {
        const a = set[i], b = set[(i + 1) % set.length];
        if (!b || set.length < 3) break;
        const dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy > maxChord * maxChord) continue;
        if (links++ > 34) break;
        const on = matches(STORIES[a.i]) || matches(STORIES[b.i]);
        c.strokeStyle = on ? 'rgba(124,243,255,' + (o.export ? 0.16 : 0.10 + (a.i === active || b.i === active ? 0.18 : 0)) + ')' : 'rgba(255,255,255,0.025)';
        c.beginPath();
        c.moveTo(a.x, a.y);
        c.lineTo(b.x, b.y);
        c.stroke();
      }
      // 簇心到最近三颗的辐条
      const near = set.slice().sort(function (a, b) {
        return (a.x - h.x) ** 2 + (a.y - h.y) ** 2 - ((b.x - h.x) ** 2 + (b.y - h.y) ** 2);
      }).slice(0, 3);
      near.forEach(function (s) {
        c.strokeStyle = 'rgba(124,243,255,0.07)';
        c.beginPath();
        c.moveTo(h.x, h.y);
        c.lineTo(s.x, s.y);
        c.stroke();
      });
    });

    /* 光标那团微光 */
    if (!o.export) {
      const g = c.createRadialGradient(mx, my, 0, mx, my, 130);
      g.addColorStop(0, 'rgba(124,243,255,0.09)');
      g.addColorStop(1, 'rgba(124,243,255,0)');
      c.fillStyle = g;
      c.fillRect(mx - 130, my - 130, 260, 260);
    }

    /* 簇名 */
    if (!o.export) {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = 'rgba(255,255,255,0.34)';
      c.font = '9px "JetBrains Mono", monospace';
      hubs.forEach(function (h) {
        c.fillText(('# ' + tg(h.tag)).toUpperCase(), h.x, h.y - 14);
        c.fillStyle = 'rgba(255,255,255,0.14)';
        c.beginPath();
        c.arc(h.x, h.y, 2.2, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.34)';
      });
    }

    /* 星星 */
    stars.forEach(function (s) {
      const on = matches(STORIES[s.i]);
      const isHover = s.i === hover;
      const isActive = s.i === active;
      const tw = 0.62 + 0.38 * Math.sin(time / 900 + s.tw);
      let rad = s.r * (isHover ? 2.0 : isActive ? 2.4 : 1) * (on ? 1 : 0.55);
      if (isActive) rad *= 1 + 0.12 * Math.sin(time / 260);

      if (!o.export && (isHover || isActive)) {
        const halo = c.createRadialGradient(s.x, s.y, 0, s.x, s.y, rad * 9);
        halo.addColorStop(0, 'rgba(124,243,255,' + (0.22 * tw + (isHover ? 0.18 : 0)) + ')');
        halo.addColorStop(1, 'rgba(124,243,255,0)');
        c.fillStyle = halo;
        c.beginPath();
        c.arc(s.x, s.y, rad * 9, 0, Math.PI * 2);
        c.fill();
      }

      c.beginPath();
      c.arc(s.x, s.y, rad, 0, Math.PI * 2);
      c.fillStyle = on ? COL.a1 : COL.dim;
      c.globalAlpha = on ? (0.45 + 0.55 * tw) : 0.14;
      c.fill();
      c.globalAlpha = 1;
    });

    /* 流星 */
    if (!o.export) {
      meteors.forEach(function (m) {
        const a = Math.sin(Math.PI * Math.min(1, m.life));
        const tailX = m.x - m.vx * 9, tailY = m.y - m.vy * 9;
        const g = c.createLinearGradient(m.x, m.y, tailX, tailY);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * a) + ')');
        g.addColorStop(1, 'rgba(124,243,255,0)');
        c.strokeStyle = g;
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(m.x, m.y);
        c.lineTo(tailX, tailY);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,' + a + ')';
        c.beginPath();
        c.arc(m.x, m.y, 1.7, 0, Math.PI * 2);
        c.fill();
      });
    }

    if (o.export) {
      c.textAlign = 'left';
      c.textBaseline = 'top';
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.font = '600 13px "JetBrains Mono", monospace';
      c.fillText('瀚海撷星 · ' + STORIES.length, 16, 14);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.font = '9px "JetBrains Mono", monospace';
      c.fillText('FAN LIANJING · STARS', 17, 34);
    }
  }

  function draw(time) {
    if (!ctx) return;
    paint(ctx, time, {});
    requestAnimationFrame(draw);
  }

  /* ---------- 交互 ---------- */
  function hit(x, y) {
    let best = -1, bd = 14 * 14;
    stars.forEach(function (s) {
      const d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
      const lim = Math.max(9, s.r * 2.6);
      if (d < lim * lim && d < bd) { bd = d; best = s.i; }
    });
    return best;
  }

  function hitMeteor(x, y) {
    for (let i = 0; i < meteors.length; i++) {
      const m = meteors[i];
      const d = (m.x - x) * (m.x - x) + (m.y - y) * (m.y - y);
      if (d < 26 * 26) return i;
    }
    return -1;
  }

  function localXY(e) {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  if (cv) {
    cv.addEventListener('pointermove', function (e) {
      const p = localXY(e);
      mx = p.x; my = p.y;
      hover = hit(p.x, p.y);
      cv.style.cursor = hover >= 0 || hitMeteor(p.x, p.y) >= 0 ? 'pointer' : 'crosshair';
    });
    cv.addEventListener('pointerleave', function () { hover = -1; });
    cv.addEventListener('click', function (e) {
      if (touring) stopTour();
      const p = localXY(e);
      if (hitMeteor(p.x, p.y) >= 0) { drawRandom(); return; }
      const i = hit(p.x, p.y);
      if (i >= 0) open(i);
    });
  }

  function open(i) {
    active = i;
    const s = STORIES[i];
    if (!s) return;
    const no = en() ? 'No. ' + (s.id || '').replace(/^p/, '') : '第 ' + String(i + 1).padStart(3, '0') + ' 颗';
    panel.innerHTML =
      '<p class="st-kicker">' + no + ' · ' +
      (s.tags || []).slice(0, 2).map(function (x) { return '#' + tg(x); }).join(' ') + '</p>' +
      '<h2 class="st-t">' + s.t + '</h2>' +
      '<p class="st-b">' + s.b + '</p>' +
      '<p class="st-meta">' + (s.tags || []).map(function (x) { return '#' + tg(x); }).join('  ') +
      '<span style="margin-left:auto">' + (s.b || '').length + ' ' + T('字', 'chars') + '</span></p>';
    panel.classList.remove('pool-in');
    void panel.offsetWidth;
    panel.classList.add('pool-in');
    try { localStorage.setItem(LAST_KEY, s.id); } catch (e) { }
    try { localStorage.setItem('nova-last-star-no', String(i + 1)); } catch (e) { }
    // 深链：把当前这篇写进地址，刷新 / 分享还停在这颗星
    try { history.replaceState(null, '', '?s=' + encodeURIComponent(s.id)); } catch (e) { }
    if (window.Site) window.Site.track('story:open', s.id);
    if (window.Arcade) window.Arcade.setBest('story', 1);
  }

  function filteredIndexes() {
    const out = [];
    STORIES.forEach(function (s, i) { if (matches(s)) out.push(i); });
    return out;
  }

  function drawRandom() {
    const pool = filteredIndexes();
    if (!pool.length) { if (window.Site) window.Site.toast(T('这个筛选下没有故事', 'No star answers that')); return; }
    const target = pool[Math.floor(Math.random() * pool.length)];
    let n = 0;
    const spin = setInterval(function () {
      active = pool[Math.floor(Math.random() * pool.length)];
      n++;
      if (n > 14) {
        clearInterval(spin);
        open(target);
      }
    }, 90);
  }

  /* ---------- 巡游 ---------- */
  function stepTour() {
    const pool = filteredIndexes();
    if (!pool.length) { stopTour(); return; }
    tourCursor = (tourCursor + 1) % pool.length;
    open(pool[tourCursor]);
  }
  function startTour() {
    touring = true;
    tourCursor = -1;
    if (tourBtn) { tourBtn.classList.add('on'); tourBtn.textContent = T('停止巡游', 'Halt'); }
    stepTour();
    tourTimer = setInterval(stepTour, 8000);
    if (window.Site) window.Site.toast(T('每 8 秒走一颗，碰一下屏幕就停', 'One star every eight seconds; touch to halt'));
  }
  function stopTour() {
    touring = false;
    clearInterval(tourTimer);
    if (tourBtn) { tourBtn.classList.remove('on'); tourBtn.textContent = T('巡游', 'Wander'); }
  }
  if (tourBtn) {
    tourBtn.addEventListener('click', function () {
      if (touring) stopTour(); else startTour();
    });
    ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) {
      document.addEventListener(ev, function () { if (touring) stopTour(); }, { passive: true, once: false });
    });
  }

  /* ---------- 流星 ---------- */
  function spawnMeteor() {
    if (reduce) return;
    const fromLeft = Math.random() < 0.5;
    const x = fromLeft ? -40 : W * (0.3 + Math.random() * 0.6);
    const y = fromLeft ? H * Math.random() * 0.5 : -30;
    const vx = fromLeft ? 5.2 : 4.4;
    const vy = fromLeft ? 3.4 : 3.8;
    meteors.push({ x: x, y: y, vx: vx, vy: vy, life: 0, speed: 0.008 + Math.random() * 0.006 });
  }
  function tickMeteors() {
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.life += m.speed;
      m.x += m.vx;
      m.y += m.vy;
      if (m.life >= 1 || m.x > W + 60 || m.y > H + 60) meteors.splice(i, 1);
    }
  }
  function loopMeteors() {
    setTimeout(function () {
      spawnMeteor();
      loopMeteors();
    }, 22000 + Math.random() * 26000);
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
      a.download = 'hanhai-stars-' + STORIES.length + '.png';
      a.href = c.toDataURL('image/png');
      a.click();
      if (window.Site) window.Site.toast(T('存下来了', 'The chart is saved'));
    });
  }

  /* ---------- 标签 / 搜索 / 列表 ---------- */
  function paintTags() {
    const tags = {};
    STORIES.forEach(function (s) { (s.tags || []).forEach(function (t) { tags[t] = (tags[t] || 0) + 1; }); });
    const top = Object.keys(tags).sort(function (a, b) { return tags[b] - tags[a]; }).slice(0, 8);
    tagBar.innerHTML = top.map(function (t) {
      return '<button class="st-tag' + (t === activeTag ? ' on' : '') + '" type="button" data-tag="' + t + '">' + tg(t) +
        ' <span style="opacity:.5">' + tags[t] + '</span></button>';
    }).join('');
  }

  if (tagBar) {
    tagBar.addEventListener('click', function (e) {
      const b = e.target.closest('.st-tag');
      if (!b) return;
      const t = b.getAttribute('data-tag');
      activeTag = activeTag === t ? '' : t;
      paintTags();
      paintList();
    });
  }

  function paintList() {
    const hits = STORIES.map(function (s, i) { return { s: s, i: i }; }).filter(function (o) { return matches(o.s); });
    listEl.innerHTML = hits.map(function (o) {
      return '<button class="st-item" type="button" data-i="' + o.i + '"><b>' + o.s.t + '</b>' +
        (o.s.tags || []).slice(0, 2).map(function (t) { return '#' + tg(t); }).join(' ') + '</button>';
    }).join('') || '<p class="st-empty">没有匹配的故事。</p>';
  }

  if (listEl) {
    listEl.addEventListener('click', function (e) {
      const b = e.target.closest('.st-item');
      if (!b) return;
      open(parseInt(b.getAttribute('data-i'), 10));
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    paintTags();
    paintList();
    requestAnimationFrame(draw);
    setTimeout(spawnMeteor, 9000);
    loopMeteors();
    setInterval(tickMeteors, 16);

    // 上次停在哪颗星
    let last = '';
    try { last = localStorage.getItem(LAST_KEY) || ''; } catch (e) { }
    if (last && panel) {
      const idx = STORIES.findIndex(function (s) { return s.id === last; });
      if (idx >= 0) {
        panel.innerHTML = '<p class="st-kicker">' + T('上次停在这儿', 'Thou stoppedst here') + '</p>' +
          '<h2 class="st-t">' + STORIES[idx].t + '</h2>' +
          '<p class="st-empty">' + T('接着读？或者按「抽一颗」换一颗。', 'Read on? Or draw another.') + '</p>' +
          '<p class="st-meta"><button class="st-aux" type="button" id="resumeBtn">' + T('接着读这一颗', 'Read this star') + '</button></p>';
        const rb = document.getElementById('resumeBtn');
        if (rb) rb.addEventListener('click', function () { open(idx); });
      }
    }

    // 深链：?s=p001 打开某篇 / ?tag=母亲 选标签 / ?q=玻璃 搜正文
    let qp = null;
    try { qp = new URLSearchParams(location.search); } catch (e) { }
    if (qp) {
      const qTag = qp.get('tag');
      const qText = qp.get('q');
      const qStory = qp.get('s');
      if (qTag) { activeTag = qTag; paintTags(); paintList(); }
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
    paintTags();
    paintList();
    if (active >= 0) open(active);
    if (tourBtn) tourBtn.textContent = touring ? T('停止巡游', 'Halt') : T('巡游', 'Wander');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* 给别处用的一个小接口（在场的物证、测试脚本都读这里） */
  window.StorySky = {
    stars: function () { return stars; },
    open: function (i) { open(i); },
    last: function () {
      try { return localStorage.getItem(LAST_KEY) || ''; } catch (e) { return ''; }
    }
  };
})();
