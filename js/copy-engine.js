/* ============================================================
   copy-engine.js — 多声部文案系统 · 运行时
   ------------------------------------------------------------
   读 window.COPY_DECK（me/_tools/build-copy-deck.mjs 生成）：
     · 按「规范化文本」把页面里的介绍性文案块替换成所选声部的版本；
       （`sel` 块用选择器定位，并在页面脚本重写后自动重贴）
     · 顶栏右上角（太阳按钮旁）注入「文」按钮 + 文风面板；
     · 选择记在 localStorage（默认 literary），原稿 = 原 innerHTML；
     · 英文模式（html[lang=en]）不覆盖英文：还原原文、交还 I18n 处理；
     · MutationObserver 处理 JS 后渲染的内容（lab 卡片/详情等）；
     · 无 deck / 无匹配时安静退出：原文不动，页面不受影响。
   ============================================================ */
(function () {
  'use strict';

  /* 2026-12-25 性能：deck 拆成「默认声部（内嵌）+ 按声部懒加载块」。
     engine 自己从 script.src 推 copy-voices/ 目录，并继承同一个 ?v= 戳。 */
  var SCRIPT_SRC = document.currentScript ? document.currentScript.src : '';
  function boot() {
  var VOICE_BASE = '';
  var VOICE_QUERY = '';
  try {
    if (SCRIPT_SRC) {
      VOICE_BASE = new URL('copy-voices/', SCRIPT_SRC).href;
      VOICE_QUERY = new URL(SCRIPT_SRC).search || '';
    }
  } catch (e) { }

  var DECK = window.COPY_DECK;
  if (!DECK || !DECK.blocks || !DECK.styles) return;

  var ROOT = document.documentElement;
  var STORAGE = DECK.storageKey || 'nova-copy-style';
  var STYLES = DECK.styles || [];
  var VOICE_IDS = STYLES.filter(function (s) { return s.id !== 'original'; }).map(function (s) { return s.id; });
  var ORIGINAL_META = STYLES.filter(function (s) { return s.id === 'original'; })[0] || {
    id: 'original', name: '原稿', short: '原稿', en: 'Original', hint: '不换声部，看看这一页本来的写法。', sample: '原来的字，原来的脾气。'
  };
  var DEFAULT_STYLE = (VOICE_IDS.indexOf(DECK.default) >= 0) ? DECK.default : (VOICE_IDS[0] || 'literary');
  var BLOCKS = DECK.blocks;
  var loadedVoices = {};
  var loadingVoices = {};
  var voiceWaiters = {};
  loadedVoices[DEFAULT_STYLE] = true;
  var CAND = 'h1,h2,h3,h4,p,blockquote,figcaption,dd,li';
  var SUBTREE_BAD = 'a,button,input,select,textarea,img,svg,script,style,video,canvas,iframe,audio,label,form,code,pre,noscript';
  var SKIP_UI = '.copy-ui,.theme-panel,.settings-panel,.cover,.toast,.cursor,.wipe,[data-copy-skip]';
  var HEAD_KINDS = { 'hero-title': 1, 'section-title': 1, 'sub-title': 1, 'card-title': 1, 'quote': 1 };

  /* ---------------- 基础工具 ---------------- */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/\u00a0/g, ' ')
      .replace(/[\u200B-\u200D\uFEFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  // 让某一块文案保留一个原链接：文案里出现 pattern（如「公开的项目总站」）就接回原 <a>。
  // 只用于 inventory 里带 linkify 的极少数块，anchor HTML 是抽取时从页面原样取下的。
  function applyLinkify(html, lk) {
    if (!lk || !lk.pattern || !lk.html) return html;
    try {
      var pat = String(lk.pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return html.replace(new RegExp(pat + '\\s*[↗→]?', ''), lk.html);
    } catch (e) { return html; }
  }
  function detectLang() {
    return (ROOT.getAttribute('lang') || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'zh';
  }
  function isEn() { return state.lang === 'en'; }

  /* 允许多种来源（复制过来带属性、markdown 残留等）也只留 em/br/b/strong；
     其它标签去掉但保留文字；script/style 整块丢掉；非标签的 < 一律转义。 */
  function sanitize(raw) {
    var s = String(raw == null ? '' : raw).trim();
    s = s.replace(/<!--[\s\S]*?-->/g, '');
    s = s.replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
    var parts = s.split(/(<[^>]*>)/g);
    var out = '';
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!p) continue;
      if (p.charAt(0) === '<' && p.charAt(p.length - 1) === '>') {
        var m;
        if ((m = p.match(/^<\/(em|b|strong)\s*>$/i))) out += '</' + m[1].toLowerCase() + '>';
        else if ((m = p.match(/^<(em|b|strong)(?:\s[^>]*)?>$/i))) out += '<' + m[1].toLowerCase() + '>';
        else if (/^<br\s*\/?>$/i.test(p)) out += '<br>';
        else if (/^<\/?[a-zA-Z][^>]*>$/.test(p)) out += '';
        else out += esc(p);
      } else out += esc(p);
    }
    return out;
  }

  function detectPage() {
    if (typeof window.COPY_PAGE === 'string' && window.COPY_PAGE) return window.COPY_PAGE;
    try {
      var q = new URLSearchParams(location.search).get('copyPage');
      if (q) return q;
    } catch (e) { }
    var p = '';
    try { p = decodeURIComponent(location.pathname || ''); } catch (e) { p = location.pathname || ''; }
    p = String(p).replace(/\\/g, '/');
    if (!p) p = '/';
    if (/\/$/.test(p)) p += 'index.html';
    else if (!/\.[a-z0-9]+$/i.test(p)) p += '/index.html';
    var files = DECK.files || {};
    var keys = Object.keys(files).sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < keys.length; i++) {
      var f = keys[i];
      if (p === f || p.slice(-f.length - 1) === '/' + f || p.slice(-f.length) === f) return files[f];
    }
    return null;
  }
  function readStyle() {
    var v = null;
    try { v = localStorage.getItem(STORAGE); } catch (e) { }
    if (v === 'original' || VOICE_IDS.indexOf(v) >= 0) return v;
    return DEFAULT_STYLE;
  }
  function saveStyle(id) {
    try { localStorage.setItem(STORAGE, id); } catch (e) { }
  }
  function getStyleMeta(id) {
    if (id === 'original') return ORIGINAL_META;
    for (var i = 0; i < STYLES.length; i++) if (STYLES[i].id === id) return STYLES[i];
    return ORIGINAL_META;
  }
  function roleOf(kind) { return HEAD_KINDS[kind] ? 'display' : 'body'; }

  /* ---------------- 状态 ---------------- */
  var page = detectPage();
  var pageIds = (page && DECK.pages && DECK.pages[page]) ? DECK.pages[page] : [];
  var blocks = {};
  for (var i = 0; i < pageIds.length; i++) if (BLOCKS[pageIds[i]]) blocks[pageIds[i]] = BLOCKS[pageIds[i]];
  var overrides = pageIds.filter(function (id) { return blocks[id] && blocks[id].s; }).map(function (id) { return { id: id, sel: blocks[id].s }; });
  var textMap = new Map();
  for (var j = 0; j < pageIds.length; j++) {
    var bid = pageIds[j], bb = blocks[bid];
    if (!bb || bb.s) continue;
    var ko = norm(bb.o), kt = norm(bb.t || bb.o);
    if (ko && !textMap.has(ko)) textMap.set(ko, bid);
    if (kt && !textMap.has(kt)) textMap.set(kt, bid);
  }

  var state = {
    style: readStyle(),
    lang: detectLang(),
    page: page,
    total: pageIds.length,
    els: new Map(),      // Element -> { id, style, appliedHTML, mode }
    ui: { btn: null, panel: null, list: null, sample: null, rows: new Map(), pageNote: null, enNote: null, title: null, kicker: null, intro: null, foot: null, close: null, lastFocus: null }
  };
  var origHTML = new WeakMap();
  var observer = null;
  var scanTimer = 0;
  var inLangChange = false;

  /* ---------------- 文案替换 ---------------- */
  function register(el, id) {
    if (state.els.has(el)) return;
    state.els.set(el, { id: id, style: null, appliedHTML: undefined, mode: null });
    if (!origHTML.has(el)) origHTML.set(el, el.innerHTML);
    el.setAttribute('data-copy-id', id);
  }
  /* fxkit 若在引擎之前已经把标题拆成 .fx-ch（脚本 async / 切换声部时都会发生），
     替换 innerHTML 后按同样的规则重新拆字并重放一次入场，避免丢拆字动画/渐变字样式。 */
  function splitLikeFx(el) {
    var frag = document.createDocumentFragment();
    var kids = [];
    function addText(parent, text) {
      Array.from(text).forEach(function (ch) {
        if (/^\s$/.test(ch)) { parent.appendChild(document.createTextNode(ch)); return; }
        var s = document.createElement('span');
        s.className = 'fx-ch';
        s.textContent = ch;
        parent.appendChild(s);
        kids.push(s);
      });
    }
    function handle(node, parent) {
      if (node.nodeType === 3) { addText(parent, node.nodeValue || ''); return; }
      if (node.nodeType !== 1) return;
      var tag = node.tagName;
      if (tag === 'BR') { parent.appendChild(document.createElement('br')); return; }
      if (tag === 'EM' || tag === 'B' || tag === 'STRONG') {
        var w = document.createElement(tag.toLowerCase());
        if (node.className) w.className = node.className;
        Array.prototype.forEach.call(node.childNodes, function (c) { handle(c, w); });
        parent.appendChild(w);
      } else {
        Array.prototype.forEach.call(node.childNodes, function (c) { handle(c, parent); });
      }
    }
    Array.prototype.slice.call(el.childNodes).forEach(function (n) { handle(n, frag); });
    el.innerHTML = '';
    el.appendChild(frag);
    kids.forEach(function (k, i) { k.style.setProperty('--k', i); });
    el.classList.add('fx-split-ready');
    el.classList.remove('fx-in');
    var start = function () { el.classList.add('fx-in'); };
    if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(start); });
    setTimeout(start, 140); // 兜底：后台标签 rAF 被节流时文字也不能一直透明
  }
  function applyEl(el, id) {
    var blk = blocks[id];
    var rec = state.els.get(el);
    if (!blk || !rec) return;
    if (state.lang !== 'zh') return;
    var st = state.style;
    var version = blk.v && blk.v[st];
    var display = (st !== 'original') && typeof version === 'string' && !!version.trim();
    var role = roleOf(blk.k);
    var desired, mode;
    if (display) {
      desired = sanitize(version);
      if (blk.lk) desired = applyLinkify(desired, blk.lk);
      mode = 'styled';
    } else {
      var orig = origHTML.get(el);
      desired = orig !== undefined ? orig : (blk.h || esc(blk.o));
      mode = 'original';
    }
    var wasFx = false;
    try { wasFx = el.classList.contains('fx-split-ready') || el.classList.contains('fx-in') || !!el.querySelector('.fx-ch'); } catch (e) { wasFx = false; }
    if (el.innerHTML !== desired) el.innerHTML = desired;
    if (wasFx) {
      // 原稿快照若本来就是拆好字的（async 首载），不用再拆；其余情况按 fxkit 规则重拆并重放入场。
      try {
        if (!el.querySelector('.fx-ch')) splitLikeFx(el);
        else { el.classList.add('fx-split-ready'); el.classList.add('fx-in'); }
      } catch (e) { try { el.classList.add('fx-in'); } catch (e2) { } }
    }
    el.classList.toggle('copy-block', !!display);
    if (display) {
      el.setAttribute('data-copy-role', role);
      el.setAttribute('data-copy-state', 'styled');
      el.setAttribute('data-copy-voice', st);
    } else {
      el.removeAttribute('data-copy-role');
      el.setAttribute('data-copy-state', 'original');
      el.removeAttribute('data-copy-voice');
    }
    rec.style = st;
    rec.appliedHTML = desired;
    rec.mode = mode;
  }
  function verifyOverride(el, id) {
    var blk = blocks[id], rec = state.els.get(el);
    if (!blk || !rec) return;
    if (state.style === 'original') return;
    var version = blk.v && blk.v[state.style];
    if (typeof version !== 'string' || !version.trim()) return;
    var want = sanitize(version);
    if (el.innerHTML !== want) applyEl(el, id);
  }
  function restoreAll() {
    state.els.forEach(function (rec, el) {
      if (!el.isConnected) { state.els.delete(el); return; }
      var orig = origHTML.get(el);
      if (orig !== undefined && el.innerHTML !== orig) el.innerHTML = orig;
      el.classList.remove('copy-block');
      el.removeAttribute('data-copy-role');
      el.removeAttribute('data-copy-voice');
      el.setAttribute('data-copy-state', 'original');
      rec.style = null;
      rec.appliedHTML = undefined;
      rec.mode = 'restored';
    });
    ROOT.setAttribute('data-copy-style', 'original');
  }
  function normText(el) {
    var t = '';
    try { t = el.innerText || ''; } catch (e) { t = ''; }
    if (!t || !t.trim()) t = el.textContent || '';
    return norm(t);
  }
  /* 扫一遍：新出现的块 + 指定选择器的块 + 需要重贴的块。force 用于换声部 / 切回中文。 */
  function scan(opts) {
    var force = !!(opts && opts.force);
    if (state.lang !== 'zh') return;
    var root = document.querySelector('main') || document.body;
    if (!root) return;

    // 1) sel 块（如首页 #heroSub）
    for (var oi = 0; oi < overrides.length; oi++) {
      var o = overrides[oi];
      var oel = null;
      try { oel = document.querySelector(o.sel); } catch (e) { oel = null; }
      if (!oel) continue;
      if (state.style === 'original') {
        // 原稿状态：先把之前钉住的文本还原一次，然后松开手，让页面自己的轮换继续跑。
        if (state.els.has(oel)) { applyEl(oel, o.id); state.els.delete(oel); }
        continue;
      }
      if (!state.els.has(oel)) register(oel, o.id);
      if (state.els.has(oel)) {
        verifyOverride(oel, o.id);
      }
    }

    // 2) 未登记的文本块
    var cands = root.querySelectorAll(CAND);
    for (var ci = 0; ci < cands.length; ci++) {
      var el = cands[ci];
      if (state.els.has(el)) continue;
      if (el.closest(SKIP_UI)) continue;
      if (el.closest('script,style,noscript,template,pre,code')) continue;
      if (el.querySelector(SUBTREE_BAD)) continue;
      var id = textMap.get(normText(el));
      if (!id) id = textMap.get(norm(el.textContent || ''));
      if (!id) continue;
      register(el, id);
    }

    // 3) 应用 / 重贴
    var arr = [];
    state.els.forEach(function (rec, el) { arr.push([el, rec]); });
    for (var k = 0; k < arr.length; k++) {
      var e = arr[k][0], r = arr[k][1];
      if (!e.isConnected) { state.els.delete(e); continue; }
      var b = blocks[r.id];
      if (!b) continue;
      if (b.s) {
        if (state.style !== 'original') verifyOverride(e, r.id);
        continue;
      }
      if (force || r.style !== state.style || r.appliedHTML === undefined) applyEl(e, r.id);
    }
  }
  function scheduleScan() {
    if (state.lang !== 'zh') return;
    clearTimeout(scanTimer);
    scanTimer = setTimeout(function () { try { scan(); } catch (e) { } }, 80);
  }

  /* ---------------- 文风切换 / i18n ---------------- */
  function mergeVoiceChunk(id, chunk) {
    if (!chunk || !id) return;
    for (var k in chunk) {
      if (!Object.prototype.hasOwnProperty.call(chunk, k)) continue;
      if (!BLOCKS[k]) continue;
      BLOCKS[k].v = BLOCKS[k].v || {};
      BLOCKS[k].v[id] = chunk[k];
    }
  }
  function ensureVoice(id, cb) {
    if (id === 'original' || id === DEFAULT_STYLE || loadedVoices[id]) { if (cb) cb(); return; }
    if (cb) (voiceWaiters[id] = voiceWaiters[id] || []).push(cb);
    if (loadingVoices[id]) return;
    loadingVoices[id] = true;
    var sc = document.createElement('script');
    sc.src = VOICE_BASE + encodeURIComponent(id) + '.js' + VOICE_QUERY;
    sc.async = true;
    sc.onload = function () {
      loadingVoices[id] = false;
      mergeVoiceChunk(id, window.COPY_VOICE_CHUNKS && window.COPY_VOICE_CHUNKS[id]);
      loadedVoices[id] = true;
      var w = voiceWaiters[id] || []; voiceWaiters[id] = [];
      for (var i = 0; i < w.length; i++) { try { w[i](); } catch (e) { } }
    };
    sc.onerror = function () {
      loadingVoices[id] = false;
      var w = voiceWaiters[id] || []; voiceWaiters[id] = [];
      for (var i = 0; i < w.length; i++) { try { w[i](); } catch (e) { } }
    };
    document.head.appendChild(sc);
  }

  function setStyle(id, opts) {
    if (id !== 'original' && VOICE_IDS.indexOf(id) < 0) return;
    state.style = id;
    saveStyle(id);
    if (state.lang === 'zh') {
      if (id === 'original' || loadedVoices[id] || id === DEFAULT_STYLE) {
        ROOT.setAttribute('data-copy-style', id);
        scan({ force: true });
      } else {
        /* 新声部 ~60KB 懒加载：加载完成再换字；期间保留旧文案，不闪回原稿。 */
        ensureVoice(id, function () {
          if (state.lang === 'zh' && state.style === id) {
            ROOT.setAttribute('data-copy-style', id);
            scan({ force: true });
            paintUI();
          }
        });
      }
    } else {
      ROOT.setAttribute('data-copy-style', 'original');
    }
    paintUI();
    try { document.dispatchEvent(new CustomEvent('copy:style', { detail: { style: id, lang: state.lang, page: state.page } })); } catch (e) { }
    if ((!opts || opts.close !== false) && window.matchMedia && window.matchMedia('(max-width: 640px)').matches) closePanel(true);
  }

  function handleLangChange() {
    if (inLangChange) return;
    var nextLang = detectLang();
    inLangChange = true;
    try {
      state.lang = nextLang;
      if (nextLang === 'en') {
        restoreAll();
        if (window.I18n && typeof window.I18n.apply === 'function') {
          try { window.I18n.apply('en'); } catch (e) { }
        }
      } else {
        if (state.style !== 'original' && state.style !== DEFAULT_STYLE && !loadedVoices[state.style]) {
          ensureVoice(state.style, function () {
            if (state.lang === 'zh' && state.style !== 'original') {
              ROOT.setAttribute('data-copy-style', state.style);
              scan({ force: true });
              paintUI();
            }
          });
        } else {
          ROOT.setAttribute('data-copy-style', state.style === 'original' ? 'original' : state.style);
          scan({ force: true });
        }
      }
      paintUI();
    } finally {
      inLangChange = false;
    }
  }

  /* ---------------- UI 文案 ---------------- */
  function T(zh, en) { return isEn() ? en : zh; }
  function styleName(meta) { return meta ? (isEn() ? (meta.en || meta.name) : meta.name) : ''; }
  function styleSub(meta) { return meta ? (isEn() ? meta.name : (meta.en || '')) : ''; }

  function buildUI() {
    if (document.getElementById('copyBtn')) return;
    var right = document.querySelector('.nav-right');
    if (!right) return; // 无导航的页面（404 / arcade）：仍按已保存声部生效，但不加按钮

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'copyBtn';
    btn.className = 'copy-btn copy-ui';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-controls', 'copyPanel');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('data-no-i18n', '');
    btn.innerHTML = '<span class="copy-btn-glyph" aria-hidden="true">文</span><span class="copy-btn-dot" aria-hidden="true"></span>';

    var themeBtn = document.getElementById('themeBtn');
    if (themeBtn && themeBtn.parentNode === right) right.insertBefore(btn, themeBtn);
    else right.appendChild(btn);

    var panel = document.createElement('div');
    panel.className = 'copy-panel copy-ui';
    panel.id = 'copyPanel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'false');
    panel.setAttribute('aria-labelledby', 'copyPanelTitle');
    panel.setAttribute('aria-hidden', 'true');
    panel.setAttribute('data-no-i18n', '');
    panel.setAttribute('data-copy-skip', '');

    var head = document.createElement('div');
    head.className = 'cp-head';
    var headMain = document.createElement('div');
    headMain.className = 'cp-head-main';
    var kick = document.createElement('p');
    kick.className = 'cp-kicker';
    headMain.appendChild(kick);
    var h2 = document.createElement('h2');
    h2.id = 'copyPanelTitle';
    h2.className = 'cp-title';
    headMain.appendChild(h2);
    head.appendChild(headMain);
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'cp-close';
    close.setAttribute('aria-label', '关闭');
    close.innerHTML = '<span aria-hidden="true">×</span>';
    head.appendChild(close);
    panel.appendChild(head);

    var intro = document.createElement('p');
    intro.className = 'cp-intro';
    panel.appendChild(intro);

    var enNote = document.createElement('p');
    enNote.className = 'cp-en-note';
    enNote.hidden = true;
    panel.appendChild(enNote);

    var sampleWrap = document.createElement('div');
    sampleWrap.className = 'cp-sample-wrap';
    var sampleLabel = document.createElement('span');
    sampleLabel.className = 'cp-sample-label';
    sampleWrap.appendChild(sampleLabel);
    var sample = document.createElement('blockquote');
    sample.className = 'cp-sample';
    sampleWrap.appendChild(sample);
    panel.appendChild(sampleWrap);

    var list = document.createElement('div');
    list.className = 'cp-list';
    list.setAttribute('role', 'radiogroup');
    panel.appendChild(list);

    var foot = document.createElement('div');
    foot.className = 'cp-foot';
    var pageNote = document.createElement('span');
    pageNote.className = 'cp-page-note';
    foot.appendChild(pageNote);
    var esc = document.createElement('span');
    esc.className = 'cp-esc';
    foot.appendChild(esc);
    panel.appendChild(foot);

    document.body.appendChild(panel);

    state.ui.btn = btn;
    state.ui.panel = panel;
    state.ui.kick = kick;
    state.ui.title = h2;
    state.ui.intro = intro;
    state.ui.enNote = enNote;
    state.ui.sample = sample;
    state.ui.sampleLabel = sampleLabel;
    state.ui.list = list;
    state.ui.pageNote = pageNote;
    state.ui.esc = esc;
    state.ui.close = close;

    // 行：12 声部 + 原稿
    var order = STYLES.filter(function (s) { return s.id !== 'original'; });
    for (var i = 0; i < order.length; i++) appendRow(order[i], i + 1);
    var divider = document.createElement('div');
    divider.className = 'cp-divider';
    divider.setAttribute('aria-hidden', 'true');
    divider.innerHTML = '<span></span><i></i><span></span>';
    state.ui.dividerText = divider.querySelector('i');
    list.appendChild(divider);
    appendRow(ORIGINAL_META, 0);

    // 事件
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (state.ui.panel.classList.contains('open')) closePanel(true);
      else openPanel();
    });
    close.addEventListener('click', function (e) { e.stopPropagation(); closePanel(true); });
    document.addEventListener('click', function (e) {
      if (!state.ui.panel || !state.ui.panel.classList.contains('open')) return;
      if (state.ui.panel.contains(e.target) || btn.contains(e.target)) return;
      closePanel(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && state.ui.panel && state.ui.panel.classList.contains('open')) {
        e.preventDefault();
        closePanel(true);
      }
      if (e.key === 'Tab' && state.ui.panel && state.ui.panel.classList.contains('open')) trapTab(e);
    });
    list.addEventListener('keydown', function (e) {
      var keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
      if (keys.indexOf(e.key) < 0) return;
      var rows = Array.prototype.slice.call(list.querySelectorAll('.cp-row'));
      var idx = rows.indexOf(document.activeElement);
      if (idx < 0) return;
      e.preventDefault();
      var n = idx;
      if (e.key === 'ArrowDown') n = (idx + 1) % rows.length;
      else if (e.key === 'ArrowUp') n = (idx - 1 + rows.length) % rows.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = rows.length - 1;
      rows[n].focus();
    });
  }

  function appendRow(meta, idx) {
    var list = state.ui.list;
    var row = document.createElement('button');
    row.type = 'button';
    row.className = 'cp-row';
    row.setAttribute('role', 'radio');
    row.setAttribute('aria-checked', 'false');
    row.setAttribute('data-style', meta.id);
    row.setAttribute('data-no-i18n', '');
    var num = document.createElement('span');
    num.className = 'cp-idx';
    num.setAttribute('aria-hidden', 'true');
    num.textContent = idx === 0 ? '00' : (idx < 10 ? '0' + idx : String(idx));
    row.appendChild(num);
    var main = document.createElement('span');
    main.className = 'cp-row-main';
    var name = document.createElement('span');
    name.className = 'cp-name';
    var en = document.createElement('em');
    en.className = 'cp-en';
    name.appendChild(document.createTextNode(''));
    name.appendChild(en);
    main.appendChild(name);
    var hint = document.createElement('span');
    hint.className = 'cp-hint';
    main.appendChild(hint);
    row.appendChild(main);
    var check = document.createElement('span');
    check.className = 'cp-check';
    check.setAttribute('aria-hidden', 'true');
    check.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.2 8.4l3 3 6.6-7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    row.appendChild(check);
    row.addEventListener('click', function (e) { e.stopPropagation(); setStyle(meta.id); });
    list.appendChild(row);
    state.ui.rows.set(meta.id, { row: row, name: name, en: en, hint: hint });
  }

  function paintUI() {
    if (!state.ui.btn) return;
    var meta = getStyleMeta(state.style);
    var phrase = T('切换文风', 'Change voice');
    var now = styleName(meta);
    state.ui.btn.setAttribute('aria-label', phrase + T('（当前：' + now + '）', ' (now: ' + now + ')'));
    state.ui.btn.title = T('文风：' + now + ' · 点一下换一种口吻', 'Voice: ' + now + ' · click to change');
    state.ui.btn.setAttribute('data-voice', (state.lang === 'zh' && state.style !== 'original') ? 'on' : 'off');
    state.ui.btn.setAttribute('data-en', state.lang === 'en' ? '1' : '0');

    state.ui.kick.textContent = T('VOICE · 文风', 'VOICE · STYLE');
    state.ui.title.textContent = T('这一页，换一种口吻', 'Give this page another voice');
    state.ui.intro.textContent = T(
      '字句和字体一起换。选一个声部，这一页的介绍文字都跟着变；原来的写法也留着。',
      'Words and type change together. Pick a voice and the editorial copy on this page follows. The original stays available.'
    );
    state.ui.enNote.hidden = state.lang !== 'en';
    state.ui.enNote.textContent = T('', 'English mode keeps the original English wording. Pick a voice now — it will take effect when you switch back to 中文.');
    state.ui.sampleLabel.textContent = T('此刻的声音', 'The voice, in Chinese');
    var ex = meta.sample || '';
    state.ui.sample.textContent = ex;
    if (meta.font) {
      state.ui.sample.style.fontFamily = meta.font.display ? 'var(' + meta.font.display + ')' : '';
      state.ui.sample.style.letterSpacing = meta.font.track || '';
      state.ui.sample.style.lineHeight = meta.font.lead || '';
    }
    state.ui.list.setAttribute('aria-label', T('文风', 'Voice'));
    if (state.ui.dividerText) state.ui.dividerText.textContent = T('或者', 'or');
    state.ui.esc.textContent = T('Esc 关闭', 'Esc to close');
    state.ui.close.setAttribute('aria-label', T('关闭文风面板', 'Close voice panel'));

    var count = state.total;
    var pageName = T('本页', 'this page');
    state.ui.pageNote.textContent = count
      ? T('本页 ' + count + ' 段文字可换声部 · 共 ' + VOICE_IDS.length + ' 种声音', count + ' passages on ' + pageName + ' · ' + VOICE_IDS.length + ' voices')
      : T('本页没有可换的文句；选择会记住，到别的页面生效。', 'No editable copy on this page; your pick is remembered for other pages.');

    var all = STYLES.filter(function (s) { return s.id !== 'original'; }).concat([ORIGINAL_META]);
    for (var i = 0; i < all.length; i++) {
      var m = all[i], r = state.ui.rows.get(m.id);
      if (!r) continue;
      var on = state.style === m.id;
      r.row.classList.toggle('on', on);
      r.row.setAttribute('aria-checked', on ? 'true' : 'false');
      r.row.setAttribute('tabindex', on ? '0' : '-1');
      r.name.firstChild.nodeValue = isEn() ? (m.en || m.name) : m.name;
      r.en.textContent = isEn() ? m.name : (m.en || '');
      r.hint.textContent = m.hint || '';
    }
  }

  function openPanel() {
    if (!state.ui.panel) return;
    if (window.LookKit && typeof window.LookKit.close === 'function') { try { window.LookKit.close(); } catch (e) { } }
    var sp = document.getElementById('settingsPanel');
    if (sp) { sp.classList.remove('open'); sp.setAttribute('aria-hidden', 'true'); }
    state.ui.lastFocus = document.activeElement;
    state.ui.panel.classList.add('open');
    state.ui.panel.setAttribute('aria-hidden', 'false');
    state.ui.btn.setAttribute('aria-expanded', 'true');
    paintUI();
    var row = state.ui.rows.get(state.style);
    var focusRow = row ? row.row : state.ui.panel.querySelector('.cp-row');
    if (focusRow && typeof focusRow.focus === 'function') {
      try { focusRow.focus({ preventScroll: true }); } catch (e) { try { focusRow.focus(); } catch (e2) { } }
      // 把选中的一行滚进列表（不滚动整页）
      requestAnimationFrame(function () {
        var list = state.ui.list;
        if (!list || list.scrollHeight <= list.clientHeight) return;
        var rr = focusRow.getBoundingClientRect(), lr = list.getBoundingClientRect();
        if (rr.top < lr.top + 4) list.scrollTop -= (lr.top + 4 - rr.top);
        else if (rr.bottom > lr.bottom - 4) list.scrollTop += (rr.bottom - (lr.bottom - 4));
      });
    }
  }
  function closePanel(returnFocus) {
    if (!state.ui.panel) return;
    var wasOpen = state.ui.panel.classList.contains('open');
    state.ui.panel.classList.remove('open');
    state.ui.panel.setAttribute('aria-hidden', 'true');
    state.ui.btn.setAttribute('aria-expanded', 'false');
    if (wasOpen && returnFocus) {
      try { state.ui.btn.focus(); } catch (e) { }
    }
  }
  function trapTab(e) {
    var f = Array.prototype.slice.call(state.ui.panel.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'));
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ---------------- 初始化 ---------------- */
  function init() {
    ROOT.classList.add('has-copy');
    buildUI();
    state.lang = detectLang();
    if (state.lang === 'zh') {
      ROOT.setAttribute('data-copy-style', state.style);
      scan({ force: true });
      if (state.style !== 'original' && state.style !== DEFAULT_STYLE && !loadedVoices[state.style]) {
        ensureVoice(state.style, function () {
          if (state.lang === 'zh' && state.style !== 'original') {
            ROOT.setAttribute('data-copy-style', state.style);
            scan({ force: true });
            paintUI();
          }
        });
      }
      // 等 fxkit / 其它脚本跑完再补一遍（新节点由 observer 接住）
      setTimeout(function () { try { scan(); } catch (e) { } }, 350);
      setTimeout(function () { try { scan(); } catch (e) { } }, 1200);
    } else {
      ROOT.setAttribute('data-copy-style', 'original');
    }
    paintUI();

    document.addEventListener('langchange', handleLangChange);

    if (window.MutationObserver && document.body) {
      observer = new MutationObserver(function () {
        if (state.lang !== 'zh') return;
        scheduleScan();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
    window.addEventListener('load', function () { scheduleScan(); });
    setTimeout(function () { scheduleScan(); }, 500);

    window.CopyKit = {
      version: DECK.version,
      getStyle: function () { return state.style; },
      setStyle: function (id) { setStyle(id, { close: false }); },
      open: openPanel,
      close: closePanel,
      refresh: function () { scan({ force: true }); },
      styles: STYLES,
      page: page,
      blockCount: pageIds.length,
      stats: function () {
        var styled = 0, original = 0, tracked = 0;
        state.els.forEach(function (rec, el) {
          if (!el.isConnected) return;
          tracked++;
          if (rec.mode === 'styled') styled++; else if (rec.mode === 'original') original++;
        });
        return {
          style: state.style, lang: state.lang, page: state.page, total: state.total,
          tracked: tracked, styled: styled, originalFallback: original,
          htmlStyle: ROOT.getAttribute('data-copy-style'),
          panelOpen: !!(state.ui.panel && state.ui.panel.classList.contains('open'))
        };
      }
    };
    try { document.dispatchEvent(new CustomEvent('copy:ready', { detail: { page: state.page, style: state.style, lang: state.lang } })); } catch (e) { }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 0);
  }
  /* 两个脚本现在都是 async：谁先到都行。deck 先到直接 boot；engine 先到等 deck 的 ready 事件。 */
  if (window.COPY_DECK) boot();
  else window.addEventListener('copy-deck-ready', boot, { once: true });
})();
