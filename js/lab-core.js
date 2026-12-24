/* ============================================================
   lab-core.js — 项目试玩场：统一外壳 + 17 个动手小实验的注册与路由
   ------------------------------------------------------------
   每个条目文件调用 Lab.register({...})；mount(root, Lab) 里自由建 DOM/Canvas。
   页面：me/lab.html#<id>；无 hash 显示全部实验索引。
   ============================================================ */
(function () {
  'use strict';
  /* 轻量目录（lab-meta.js）先到；真正的实验代码 lab-*.js 只在点到对应实验时按需加载。
     这样首页只下一条小目录，不用为看目录先搬 800KB 的实验代码。 */
  const ENTRIES = [];
  if (Array.isArray(window.LAB_META)) {
    window.LAB_META.forEach(function (m) { ENTRIES.push(Object.assign({}, m)); });
  }

  function h(tag, attrs) {
    const el = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function (k) {
      const v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') {
        Object.keys(v).forEach(function (s) {
          const name = /[A-Z]/.test(s) ? s.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); }) : s;
          el.style.setProperty(name, v[s]);
        });
      } else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k in el && k !== 'list' && k !== 'form') { try { el[k] = v; } catch (_) { el.setAttribute(k, v); } }
      else el.setAttribute(k, v);
    });
    for (let i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }

  function add(el, child) {
    if (child == null || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { add(el, c); }); return; }
    if (child.nodeType) el.appendChild(child);
    else el.appendChild(document.createTextNode(String(child)));
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(msg) {
    if (window.Site && typeof window.Site.toast === 'function') window.Site.toast(msg);
    else if (window.Site && typeof window.Site.modal === 'function') window.Site.modal({ title: '提示', html: '<p>' + esc(msg) + '</p>' });
  }

  // Canvas with devicePixelRatio; returns ctx; logical CSS size passed separately.
  function canvas(w, hgt) {
    const c = document.createElement('canvas');
    c.className = 'lab-canvas';
    c.style.width = '100%';
    c.style.maxWidth = w + 'px';
    c.style.aspectRatio = w + ' / ' + hgt;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.round(w * dpr);
    c.height = Math.round(hgt * dpr);
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    c._w = w; c._h = hgt;
    return c;
  }

  function cssVar(name, fallback) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fallback || '';
    } catch (_) { return fallback || ''; }
  }

  function btn(label, fn, cls) {
    return h('button', { type: 'button', class: 'lab-btn' + (cls ? ' ' + cls : ''), text: label, onclick: fn });
  }

  function slider(opts) {
    const wrap = h('label', { class: 'lab-control' });
    const head = h('span', { class: 'lab-control-head' });
    const name = h('span', { class: 'lab-control-name', text: opts.label || '' });
    const val = h('b', { class: 'lab-control-val', text: opts.format ? opts.format(opts.value) : String(opts.value) });
    head.appendChild(name); head.appendChild(val);
    const input = h('input', { type: 'range', min: opts.min, max: opts.max, step: opts.step || 1, value: opts.value, 'aria-label': opts.label || '' });
    input.addEventListener('input', function () {
      const v = Number(input.value);
      val.textContent = opts.format ? opts.format(v) : String(v);
      if (opts.onInput) opts.onInput(v);
    });
    wrap.appendChild(head); wrap.appendChild(input);
    wrap.getValue = function () { return Number(input.value); };
    wrap.setValue = function (v) { input.value = v; val.textContent = opts.format ? opts.format(v) : String(v); if (opts.onInput) opts.onInput(Number(input.value)); };
    return wrap;
  }

  const Lab = {
    entries: ENTRIES,
    h: h, add: add, clamp: clamp, esc: esc, toast: toast, canvas: canvas, cssVar: cssVar, btn: btn, slider: slider,
    register: function (entry) {
      if (!entry || !entry.id) return;
      const old = ENTRIES.find(function (x) { return x.id === entry.id; });
      if (old) Object.assign(old, entry);
      else ENTRIES.push(entry);
    },
    // tiny seeded RNG for reproducible experiments
    rng: function (seed) {
      let s = (seed >>> 0) || 1;
      return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
    },
    // draw helper: run callback on next animation frame(s), auto-cancel on route change
    onFrame: function (fn) {
      let stop = false, raf = 0;
      const tick = function (t) { if (stop) return; if (fn(t) === false) return; raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      return { stop: function () { stop = true; cancelAnimationFrame(raf); } };
    },
    sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  };
  window.Lab = Lab;

  /* ---------------- app shell ---------------- */
  const homeEl = document.getElementById('labHome');
  const stageEl = document.getElementById('labStage');
  const navEl = document.getElementById('labNav');
  const emptyEl = document.getElementById('labEmpty');
  let current = null, cancel = null;

  function sortedEntries() {
    return ENTRIES.slice().sort(function (a, b) { return (a.n || 99) - (b.n || 99); });
  }

  function renderNav(activeId) {
    if (!navEl) return;
    navEl.innerHTML = '';
    sortedEntries().forEach(function (e) {
      const a = h('a', { class: 'lab-chip' + (e.id === activeId ? ' on' : ''), href: '#' + e.id, 'aria-current': e.id === activeId ? 'true' : null });
      a.appendChild(h('i', { text: String(e.n || '').padStart(2, '0') }));
      a.appendChild(document.createTextNode(e.name));
      navEl.appendChild(a);
    });
  }

  function renderHome() {
    current = null;
    renderNav('');
    if (homeEl) {
      homeEl.hidden = false;
      homeEl.innerHTML = '';
      const grid = h('div', { class: 'lab-grid' });
      sortedEntries().forEach(function (e) {
        const a = h('a', { class: 'lab-card', href: '#' + e.id });
        a.appendChild(h('p', { class: 'lab-card-top' }, h('i', { text: '#' + String(e.n || '').padStart(2, '0') }), h('span', { text: e.repo || 'Project' })));
        a.appendChild(h('h2', { text: e.name }));
        a.appendChild(h('p', { class: 'lab-card-lede', text: e.short || '' }));
        a.appendChild(h('span', { class: 'lab-card-go', text: '动手试试 →' }));
        grid.appendChild(a);
      });
      if (!ENTRIES.length) {
        homeEl.appendChild(h('p', { class: 'lab-empty', text: '试验场还在收拾，等一下再来。' }));
        return;
      }
      homeEl.appendChild(grid);
      homeEl.appendChild(h('p', { class: 'lab-foot', html: '还有 40 个项目已经是独立网页、回放或游戏——在 <a href="projects.html">项目总表</a> 里点每张卡上的「马上体验」就能直接打开。' }));
    }
    if (stageEl) stageEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    document.title = '项目试玩场 · 范连璟';
  }

  function findByHash() {
    let id = '';
    try { id = decodeURIComponent((location.hash || '').replace(/^#/, '')); } catch (_) {}
    if (!id) { try { id = new URLSearchParams(location.search).get('p') || ''; } catch (_) {} }
    return sortedEntries().find(function (e) { return e.id === id; });
  }

  function destroyCurrent() {
    if (cancel) { try { cancel(); } catch (_) {} cancel = null; }
    if (stageEl) stageEl.innerHTML = '';
    if (current && typeof current.destroy === 'function') { try { current.destroy(); } catch (_) {} }
    current = null;
  }

  const loadingFiles = {};
  function loadEntryFile(file) {
    if (loadingFiles[file]) return loadingFiles[file];
    loadingFiles[file] = new Promise(function (resolve, reject) {
      const core = document.querySelector('script[src*="lab-core.js"]');
      let q = '';
      if (core && core.getAttribute('src').indexOf('?') >= 0) q = '?' + core.getAttribute('src').split('?')[1];
      const s = document.createElement('script');
      s.src = 'js/' + file + q;
      s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { delete loadingFiles[file]; reject(new Error('file load failed: ' + file)); };
      document.head.appendChild(s);
    });
    return loadingFiles[file];
  }

  function renderEntry(e) {
    destroyCurrent();
    current = e;
    if (homeEl) homeEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    if (stageEl) {
      stageEl.hidden = false;
      stageEl.innerHTML = '';
      const head = h('header', { class: 'lab-entry-head' });
      head.appendChild(h('div', { class: 'lab-entry-top' }, h('span', { class: 'lab-entry-n', text: 'PROJECT ' + String(e.n || '').padStart(2, '0') }), h('span', { class: 'lab-entry-repo', text: e.repo || '' })));
      head.appendChild(h('h2', { class: 'lab-entry-title', text: e.name }));
      if (e.lede) head.appendChild(h('p', { class: 'lab-entry-lede', text: e.lede }));
      const links = h('p', { class: 'lab-entry-links' });
      links.appendChild(h('a', { href: 'lab.html', text: '← 全部 17 个实验' }));
      links.appendChild(h('a', { href: 'projects.html?q=' + encodeURIComponent(e.name), text: '在项目总表里看它 →' }));
      if (e.source) links.appendChild(h('a', { href: e.source, text: e.sourceLabel || '看说明 →' }));
      head.appendChild(links);
      stageEl.appendChild(head);
      const body = h('div', { class: 'lab-body' });
      stageEl.appendChild(body);
      if (e.hint) stageEl.appendChild(h('p', { class: 'lab-entry-hint', text: '玩法：' + e.hint }));
      if (typeof e.mount !== 'function') {
        if (!e.file) {
          body.appendChild(h('p', { class: 'lab-empty', text: '这个小实验的入口没登记，回试玩场换一个吧。' }));
          if (navEl) renderNav(e.id);
          document.title = e.name + ' · 项目试玩场 · 范连璟';
          return;
        }
        body.appendChild(h('div', { class: 'lab-loading' }, h('span', { class: 'lab-loading-dot', text: '✦' }), h('span', { text: '正在把这个实验搬过来…' })));
        loadEntryFile(e.file).then(function () {
          const fresh = sortedEntries().find(function (x) { return x.id === e.id; });
          if (fresh && current && current.id === e.id) renderEntry(fresh);
        }).catch(function (err) {
          body.innerHTML = '';
          body.appendChild(h('p', { class: 'lab-empty', text: '这段实验代码没载进来（' + (err && err.message ? err.message : err) + '）。检查一下网络，再点一次这个实验。' }));
          if (window.console) console.error(err);
        });
        if (navEl) renderNav(e.id);
        document.title = e.name + ' · 项目试玩场 · 范连璟';
        return;
      }
      try {
        const ret = e.mount ? e.mount(body, Lab) : null;
        if (ret && typeof ret.stop === 'function') cancel = ret.stop;
        else if (typeof ret === 'function') cancel = ret;
      } catch (err) {
        body.appendChild(h('p', { class: 'lab-empty', text: '这个小实验没跑起来：' + (err && err.message ? err.message : err) }));
        if (window.console) console.error(err);
      }
    }
    if (navEl) renderNav(e.id);
    document.title = e.name + ' · 项目试玩场 · 范连璟';
  }

  function route() {
    const e = findByHash();
    if (e) renderEntry(e);
    else if ((location.hash || '').length > 1) {
      destroyCurrent();
      if (homeEl) homeEl.hidden = true;
      if (stageEl) stageEl.hidden = true;
      if (emptyEl) { emptyEl.hidden = false; emptyEl.innerHTML = '<p>没找到这个实验。可能是链接写错了。</p><a class="lab-btn" href="lab.html">← 回试玩场</a>'; }
      renderNav('');
    } else renderHome();
  }

  window.addEventListener('hashchange', route);
  document.addEventListener('langchange', function () { /* keep route; text is Chinese */ });
  // expose lab boot for test & after all entry files loaded
  window.__bootLab = function () {
    if (!window.__labBooted) { window.__labBooted = true; route(); }
  };
  if (document.readyState === 'complete' || document.readyState === 'interactive') setTimeout(window.__bootLab, 0);
  else window.addEventListener('DOMContentLoaded', window.__bootLab);
})();
