/* ============================================================
   洛克王国 · 换装工作室 — behavior (vanilla JS, no dependencies)
   Port of outfit_studio.py's canvas model to the web:
   - 1200×900 logical stage, items array bottom→top
   - per-kind defaults: 衣服(600,450) 鞋子(600,700) 头饰(600,150)
     面饰(600,95) 左手持(330,500) 右手持(870,500) 脚底踩(600,800)
     背饰(600,450) at scale 5.0; 套装 at (600,450) scale 1.0 on top
   - layer order: back → underfoot → clothes → shoes → lefthand
     → righthand → headwear → facewear (套装 extra, on top)
   - add/duplicate/delete/randomize, drag, wheel scale, right-drag rotate,
     arrows nudge, Delete, +/-/[ ], layer moves, props, undo/redo,
     random 8-piece outfit, background color/image, PNG export 1×/2×,
     localStorage autosave, touch pointers, lazy thumbnails.
   ============================================================ */
(function () {
  'use strict';

  // ---------------------------------------------------------- constants
  const W = 1200, H = 900;
  const LAYER_ORDER = ['back', 'underfoot', 'clothes', 'shoes', 'lefthand', 'righthand', 'headwear', 'facewear'];
  const SUIT_RANK = LAYER_ORDER.length; // 8 — extra kind sits above the 8 regular layers
  const DEFAULT_BG = '#f3e8d4';
  const SAVE_KEY = 'locke-dressup-v1';
  const BATCH_SIZE = 48;
  const MIN_SCALE = 0.02, MAX_SCALE = 20;
  const KIND_COLORS = {
    clothes: '#e98a6b', shoes: '#d8b269', headwear: '#c4a3e4', facewear: '#7ec6bd',
    lefthand: '#e5a3ad', righthand: '#8eb8e5', underfoot: '#a6c48d', back: '#d8a15c',
    suit: '#e8c77b'
  };
  const BG_PRESETS = [
    { name: '暖纸', hex: '#f3e8d4' },
    { name: '月白', hex: '#fbf8f1' },
    { name: '蜜桃', hex: '#f2d5c6' },
    { name: '海盐', hex: '#d8e6df' },
    { name: '雾紫', hex: '#e4dbef' },
    { name: '暮蓝', hex: '#26354b' },
    { name: '绛红', hex: '#6c2b29' },
    { name: '松墨', hex: '#1c3a33' },
    { name: '子夜', hex: '#14131a' },
    { name: '纯白', hex: '#ffffff' }
  ];
  const SUGGESTIONS = ['33751228', '0 (1)', '头饰', '套装'];
  const SEARCH_EMPTY_CHIPS = ['33751228', '0 (1)', '头饰', '套装'];

  const $ = (id) => document.getElementById(id);
  const h = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  };
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const normAngle = (a) => ((Number(a) % 360) + 360) % 360;
  const fmtInt = (n) => Number(n).toLocaleString('en-US');
  const pad2 = (n) => String(n).padStart(2, '0');
  const normText = (s) => String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ' ').trim();
  const prefersReducedMotion = () => {
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  };
  const randJitter = () => (Math.random() * 20 - 10);

  // ---------------------------------------------------------- DOM handles
  const dom = {
    canvas: $('stage'), emptyStage: $('emptyStage'), emptyRandomBtn: $('emptyRandomBtn'),
    emptySuitBtn: $('emptySuitBtn'), onstageCount: $('onstageCount'), undoBtn: $('undoBtn'),
    redoBtn: $('redoBtn'), randomOutfitBtn: $('randomOutfitBtn'), clearBtn: $('clearBtn'),
    bgBtn: $('bgBtn'), exportBtn: $('exportBtn'), catalogTotal: $('catalogTotal'),
    searchWrap: document.querySelector('.search-wrap'), searchInput: $('searchInput'),
    searchClear: $('searchClear'), kindTabs: $('kindTabs'), resultLabel: $('resultLabel'),
    randomKindBtn: $('randomKindBtn'), catScroll: $('catScroll'), itemGrid: $('itemGrid'),
    loadMoreBtn: $('loadMoreBtn'), moreCount: $('moreCount'), allShown: $('allShown'),
    gridEnd: $('gridEnd'), selectionEmpty: $('selectionEmpty'), selectionBody: $('selectionBody'),
    deselectBtn: $('deselectBtn'), selThumb: $('selThumb'), selDot: $('selDot'),
    selName: $('selName'), selLayerTag: $('selLayerTag'), selFile: $('selFile'),
    propX: $('propX'), propY: $('propY'), propScale: $('propScale'), propAngle: $('propAngle'),
    selQuick: $('selQuick'), qDot: $('qDot'), qName: $('qName'), layersList: $('layersList'),
    layersEmpty: $('layersEmpty'), layerCount: $('layerCount'), bgSwatches: $('bgSwatches'),
    bgColorInput: $('bgColorInput'), bgColorHex: $('bgColorHex'), bgDefaultBtn: $('bgDefaultBtn'),
    bgPickBtn: $('bgPickBtn'), bgFile: $('bgFile'), bgImgState: $('bgImgState'),
    bgImgThumb: $('bgImgThumb'), bgImgName: $('bgImgName'), bgRemoveBtn: $('bgRemoveBtn'),
    exportDialog: $('exportDialog'), exportPreview: $('exportPreview'), bgDialog: $('bgDialog'),
    helpDialog: $('helpDialog'), helpBtn: $('helpBtn'), toast: $('toast'), toastMsg: $('toastMsg'),
    inspector: $('inspector'), stagePanel: document.getElementById('stagePanel'),
    toastAct: $('toastAct'), liveRegion: $('liveRegion'), canvasMat: document.querySelector('.mat')
  };
  const ctx = dom.canvas.getContext('2d');

  // ---------------------------------------------------------- state
  const state = {
    kit: null,
    kindByKey: new Map(),
    entryLookup: new Map(), // entry.id -> {kind, entry}
    allEntries: [],         // [{kind, entry}] in catalog order
    items: [],              // bottom → top
    selectedUid: null,
    nextUid: 1,
    bgColor: DEFAULT_BG,
    bgImageData: null,
    bgImageName: '',
    activeKind: 'clothes',
    query: ''
  };
  let booted = false;
  let bootMs = 0;

  // ---------------------------------------------------------- small helpers
  function kindOf(key) { return state.kindByKey.get(key) || null; }
  function kindName(key) { const k = kindOf(key); return k ? k.name : key; }
  function kindColor(key) { return KIND_COLORS[key] || '#e9b675'; }
  function rankOfKind(key) {
    const i = LAYER_ORDER.indexOf(key);
    return i === -1 ? SUIT_RANK : i;
  }
  function entryLookupOf(item) { return state.entryLookup.get(item.entry.id) || null; }
  function describeEntry(entry) { return entry.label || entry.name; }

  let names = new Map();
  function renumber() {
    names = new Map();
    const counts = Object.create(null);
    for (const it of state.items) {
      const n = (counts[it.kindKey] || 0) + 1;
      counts[it.kindKey] = n;
      names.set(it.uid, kindName(it.kindKey) + n);
    }
  }
  function getSelected() {
    if (state.selectedUid == null) return null;
    return state.items.find((it) => it.uid === state.selectedUid) || null;
  }
  function insertIndexForKind(key) {
    const r = rankOfKind(key);
    for (let i = 0; i < state.items.length; i++) {
      if (rankOfKind(state.items[i].kindKey) > r) return i;
    }
    return state.items.length;
  }

  // ---------------------------------------------------------- images
  const imageCache = new Map();      // src -> HTMLImageElement
  const imagePromises = new Map();   // src -> Promise<HTMLImageElement>
  let bgImageEl = null;
  let bgImageLoading = false;
  let imageErrorToastShown = false;

  function loadImage(entry) {
    const src = entry.src;
    if (imageCache.has(src)) return Promise.resolve(imageCache.get(src));
    if (imagePromises.has(src)) return imagePromises.get(src);
    const p = new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        imageCache.set(src, img);
        imagePromises.delete(src);
        if (booted) renderStage();
        resolve(img);
      };
      img.onerror = () => {
        imagePromises.delete(src);
        reject(new Error('image failed: ' + src));
      };
      img.src = src;
    });
    imagePromises.set(src, p);
    return p;
  }

  function startImageLoad(entry) {
    if (imageCache.has(entry.src)) return;
    loadImage(entry).then(() => { if (booted) renderStage(); }).catch(() => {
      if (!imageErrorToastShown) {
        imageErrorToastShown = true;
        showToast('有一张图片没能载入，试试刷新页面');
      }
    });
  }

  async function ensureImages(items) {
    await Promise.allSettled(items.map((it) => loadImage(it.entry)));
  }

  // ---------------------------------------------------------- background image helpers
  function drawCover(c, img, x, y, w, h) {
    const iw = img.naturalWidth || img.width || 0;
    const ih = img.naturalHeight || img.height || 0;
    if (!iw || !ih) return;
    const s = Math.max(w / iw, h / ih);
    const sw = w / s, sh = h / s;
    c.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h);
  }

  // ---------------------------------------------------------- scene painting
  function paintScene(c, scale, withSelection) {
    c.save();
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.clearRect(0, 0, W, H);
    c.fillStyle = state.bgColor || DEFAULT_BG;
    c.fillRect(0, 0, W, H);
    if (bgImageEl) drawCover(c, bgImageEl, 0, 0, W, H);

    for (const it of state.items) {
      const img = imageCache.get(it.entry.src);
      if (!img) continue;
      const w = it.entry.w * it.scale;
      const h = it.entry.h * it.scale;
      c.save();
      c.translate(it.x, it.y);
      c.rotate((it.angle * Math.PI) / 180);
      c.drawImage(img, -w / 2, -h / 2, w, h);
      c.restore();
    }

    if (withSelection) {
      const sel = getSelected();
      if (sel) drawSelection(c, sel);
    }
    c.restore();
  }

  function drawSelection(c, it) {
    const w = it.entry.w * it.scale;
    const h = it.entry.h * it.scale;
    const pad = 5;
    c.save();
    c.translate(it.x, it.y);
    c.rotate((it.angle * Math.PI) / 180);
    // dark underlay keeps the brass line visible on light backgrounds
    c.strokeStyle = 'rgba(20, 15, 19, .68)';
    c.lineWidth = 6;
    c.strokeRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    c.strokeStyle = '#ffbd78';
    c.lineWidth = 2.2;
    c.setLineDash([7, 5]);
    c.strokeRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2);
    c.setLineDash([]);
    const hs = 8;
    const corners = [
      [-w / 2 - pad, -h / 2 - pad], [w / 2 + pad, -h / 2 - pad],
      [w / 2 + pad, h / 2 + pad], [-w / 2 - pad, h / 2 + pad]
    ];
    for (const [cx, cy] of corners) {
      c.save();
      c.translate(cx, cy);
      c.rotate((-it.angle * Math.PI) / 180);
      c.fillStyle = '#fff4e2';
      c.strokeStyle = '#c98345';
      c.lineWidth = 2;
      c.beginPath();
      c.rect(-hs / 2, -hs / 2, hs, hs);
      c.fill();
      c.stroke();
      c.restore();
    }
    c.restore();
  }

  function renderStage() {
    paintScene(ctx, 1, true);
    if (dom.emptyStage) dom.emptyStage.hidden = state.items.length > 0;
  }

  function hitTest(px, py) {
    for (let i = state.items.length - 1; i >= 0; i--) {
      const it = state.items[i];
      const w = it.entry.w * it.scale;
      const h = it.entry.h * it.scale;
      const th = (it.angle * Math.PI) / 180;
      const c = Math.cos(th), s = Math.sin(th);
      const dx = px - it.x, dy = py - it.y;
      const u = dx * c + dy * s;
      const v = -dx * s + dy * c;
      if (Math.abs(u) <= w / 2 && Math.abs(v) <= h / 2) return it;
    }
    return null;
  }

  function eventPoint(ev) {
    const r = dom.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / Math.max(1, r.width)) * W,
      y: ((ev.clientY - r.top) / Math.max(1, r.height)) * H
    };
  }

  // ---------------------------------------------------------- toast + live region
  let toastTimer = 0;
  let toastAction = null;
  let toastHideWait = 0;

  function hideToast() {
    clearTimeout(toastTimer);
    toastTimer = 0;
    toastAction = null;
    dom.toast.dataset.show = '0';
    clearTimeout(toastHideWait);
    toastHideWait = setTimeout(() => {
      if (dom.toast.dataset.show !== '1') dom.toastAct.hidden = true;
    }, 300);
  }

  function showToast(message, opts) {
    opts = opts || {};
    dom.toastMsg.textContent = message;
    clearTimeout(toastTimer);
    clearTimeout(toastHideWait);
    if (opts.actionLabel && typeof opts.onAction === 'function') {
      dom.toastAct.textContent = opts.actionLabel;
      dom.toastAct.hidden = false;
      toastAction = opts.onAction;
      dom.toast.dataset.show = '1';
      toastTimer = setTimeout(hideToast, opts.duration || 5200);
    } else {
      toastAction = null;
      dom.toastAct.hidden = true;
      dom.toast.dataset.show = '1';
      toastTimer = setTimeout(hideToast, opts.duration || 2500);
    }
  }

  let announceTimer = 0;
  function announce(message) {
    clearTimeout(announceTimer);
    dom.liveRegion.textContent = '';
    announceTimer = setTimeout(() => { dom.liveRegion.textContent = message; }, 30);
  }

  // ---------------------------------------------------------- history (undo / redo)
  let history = [];
  let hIndex = -1;

  function serializeItems() {
    return state.items.map((it) => ({
      uid: it.uid, kindKey: it.kindKey, id: it.entry.id,
      x: it.x, y: it.y, scale: it.scale, angle: it.angle
    }));
  }
  function captureSnapshot() {
    return { items: serializeItems(), selectedUid: state.selectedUid };
  }
  function sameItems(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      const x = a[i], y = b[i];
      if (x.kindKey !== y.kindKey || x.id !== y.id || x.x !== y.x || x.y !== y.y ||
          x.scale !== y.scale || x.angle !== y.angle) return false;
    }
    return true;
  }
  function resetHistory() {
    history = [captureSnapshot()];
    hIndex = 0;
    updateChrome();
  }
  function rememberSelection() {
    if (hIndex >= 0 && history[hIndex]) history[hIndex].selectedUid = state.selectedUid;
  }
  function commitHistory() {
    const snap = captureSnapshot();
    const cur = hIndex >= 0 ? history[hIndex] : null;
    if (cur && sameItems(cur.items, snap.items)) {
      cur.selectedUid = snap.selectedUid;
      updateChrome();
      scheduleSave();
      return;
    }
    history = history.slice(0, hIndex + 1);
    history.push(snap);
    if (history.length > 60) history.shift();
    hIndex = history.length - 1;
    updateChrome();
    scheduleSave();
  }
  function applySnapshot(snap) {
    const items = [];
    let nextUid = 1;
    for (const s of snap.items) {
      const found = state.entryLookup.get(s.id);
      if (!found) continue;
      const it = {
        uid: nextUid++, kindKey: found.kind.key, entry: found.entry,
        x: s.x, y: s.y, scale: s.scale, angle: s.angle
      };
      items.push(it);
      startImageLoad(found.entry);
    }
    state.items = items;
    state.nextUid = nextUid;
    const wanted = snap.selectedUid;
    state.selectedUid = items.some((it) => it.uid === wanted) ? wanted : null;
    renumber();
    renderStage();
    refreshSelection();
    updateChrome();
    scheduleSave();
  }
  function undo() {
    if (hIndex <= 0) return;
    hIndex -= 1;
    applySnapshot(history[hIndex]);
    announce('已撤销');
  }
  function redo() {
    if (hIndex < 0 || hIndex >= history.length - 1) return;
    hIndex += 1;
    applySnapshot(history[hIndex]);
    announce('已重做');
  }

  // ---------------------------------------------------------- persistence
  let saveTimer = 0;

  function buildSaveData() {
    return {
      v: 1,
      savedAt: Date.now(),
      activeKind: state.activeKind,
      selectedUid: state.selectedUid,
      bgColor: state.bgColor,
      bgImage: state.bgImageData || null,
      bgImageName: state.bgImageName || '',
      items: state.items.map((it) => ({
        uid: it.uid, kind: it.kindKey, id: it.entry.id,
        x: it.x, y: it.y, scale: it.scale, angle: it.angle
      }))
    };
  }
  function saveStateNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    const data = buildSaveData();
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (err) {
      try {
        const slim = Object.assign({}, data, { bgImage: null, bgImageName: '' });
        localStorage.setItem(SAVE_KEY, JSON.stringify(slim));
      } catch (err2) { /* private mode / quota — carry on without persistence */ }
    }
  }
  function scheduleSave() {
    if (!booted) return;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveStateNow, 260);
  }

  function restoreSaved() {
    state.bgColor = DEFAULT_BG;
    state.bgImageData = null;
    state.bgImageName = '';
    state.items = [];
    state.selectedUid = null;
    state.nextUid = 1;
    state.activeKind = state.kit.kinds[0] ? state.kit.kinds[0].key : 'clothes';
    state.query = '';

    let saved = null;
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch (e) { saved = null; }
    if (!saved || saved.v !== 1) return;

    if (typeof saved.bgColor === 'string' && /^#[0-9a-f]{6}$/i.test(saved.bgColor)) {
      state.bgColor = saved.bgColor.toLowerCase();
    }
    if (saved.activeKind && state.kindByKey.has(saved.activeKind)) {
      state.activeKind = saved.activeKind;
    }
    if (typeof saved.bgImage === 'string' && saved.bgImage.indexOf('data:image/') === 0) {
      setBgImage(saved.bgImage, saved.bgImageName || '图片背景', { save: false, quiet: true });
    }

    const rawItems = Array.isArray(saved.items) ? saved.items : [];
    const uidMap = new Map();
    const items = [];
    let nextUid = 1;
    for (const raw of rawItems) {
      if (!raw || typeof raw.id !== 'string') continue;
      const found = state.entryLookup.get(raw.id);
      if (!found) continue;
      const x = Number(raw.x), y = Number(raw.y), sc = Number(raw.scale), an = Number(raw.angle);
      if (![x, y, sc, an].every(Number.isFinite)) continue;
      const it = {
        uid: nextUid++, kindKey: found.kind.key, entry: found.entry,
        x, y, scale: clamp(sc, MIN_SCALE, MAX_SCALE), angle: normAngle(an)
      };
      items.push(it);
      const oldUid = Number(raw.uid);
      if (Number.isInteger(oldUid)) uidMap.set(oldUid, it.uid);
      startImageLoad(found.entry);
    }
    state.items = items;
    state.nextUid = nextUid;
    if (saved.selectedUid != null && uidMap.has(Number(saved.selectedUid))) {
      state.selectedUid = uidMap.get(Number(saved.selectedUid));
    } else {
      state.selectedUid = null;
    }
  }

  // ---------------------------------------------------------- background actions
  function setBgImage(dataUrl, name, opts) {
    opts = opts || {};
    if (!dataUrl) {
      state.bgImageData = null;
      state.bgImageName = '';
      bgImageEl = null;
      bgImageLoading = false;
      if (booted) {
        renderStage();
        if (dom.bgDialog.open) updateBgDialogUI();
      }
      if (opts.save) scheduleSave();
      return;
    }
    state.bgImageData = dataUrl;
    state.bgImageName = name || '图片背景';
    bgImageEl = null;
    bgImageLoading = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (state.bgImageData !== dataUrl) return;
      bgImageEl = img;
      bgImageLoading = false;
      if (booted) {
        renderStage();
        if (dom.bgDialog.open) updateBgDialogUI();
      }
    };
    img.onerror = () => {
      if (state.bgImageData !== dataUrl) return;
      bgImageLoading = false;
      bgImageEl = null;
      if (opts.quiet !== true) showToast('背景图片没能载入，换一张试试');
      if (booted) renderStage();
    };
    img.src = dataUrl;
    if (img.complete && img.naturalWidth) {
      bgImageEl = img;
      bgImageLoading = false;
    }
    if (booted) {
      renderStage();
      if (dom.bgDialog.open) updateBgDialogUI();
    }
    if (opts.save) scheduleSave();
  }

  function applyBgColor(hex, opts) {
    opts = opts || {};
    hex = String(hex || '').toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(hex)) return;
    state.bgColor = hex;
    if (opts.clearImage !== false && state.bgImageData) {
      state.bgImageData = null;
      state.bgImageName = '';
      bgImageEl = null;
      bgImageLoading = false;
    }
    renderStage();
    if (dom.bgDialog.open) updateBgDialogUI();
    if (opts.save !== false) scheduleSave();
  }

  function updateBgDialogUI() {
    const hasImg = !!state.bgImageData;
    dom.bgSwatches.querySelectorAll('.swatch').forEach((btn) => {
      const on = !hasImg && btn.dataset.bg === state.bgColor;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    dom.bgColorInput.value = state.bgColor;
    dom.bgColorHex.textContent = String(state.bgColor).toUpperCase();
    dom.bgImgState.hidden = !hasImg;
    if (hasImg) {
      dom.bgImgThumb.src = state.bgImageData;
      dom.bgImgName.textContent = state.bgImageName || '图片背景';
    } else {
      dom.bgImgThumb.removeAttribute('src');
      dom.bgImgName.textContent = '';
    }
  }

  async function handleBgFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) {
      showToast('请选择一张图片（PNG / JPG / WebP…）');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      showToast('图片有点大（超过 30MB），换一张小一点的吧');
      return;
    }
    let objectUrl = '';
    try {
      objectUrl = URL.createObjectURL(file);
      const img = await new Promise((resolve, reject) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => reject(new Error('decode'));
        im.src = objectUrl;
      });
      const TW = 1800, TH = 1350;
      const c = document.createElement('canvas');
      c.width = TW; c.height = TH;
      const cx = c.getContext('2d');
      cx.imageSmoothingEnabled = true;
      cx.imageSmoothingQuality = 'high';
      drawCover(cx, img, 0, 0, TW, TH);
      let data = '';
      try { data = c.toDataURL('image/webp', 0.86); } catch (e) { data = ''; }
      if (!data || data.indexOf('data:image/webp') !== 0) {
        try { data = c.toDataURL('image/jpeg', 0.88); } catch (e2) { data = ''; }
      }
      if (!data || data.indexOf('data:image/') !== 0) throw new Error('encode');
      setBgImage(data, file.name, { save: true });
      showToast('背景已换成图片 · ' + file.name, { duration: 2400 });
    } catch (err) {
      showToast('这张图片没能用上，换一张试试');
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      dom.bgFile.value = '';
    }
  }

  // ---------------------------------------------------------- rendering UI: tabs, grid, inspector
  function updateChrome() {
    const n = state.items.length;
    dom.onstageCount.textContent = String(n);
    dom.layerCount.textContent = String(n);
    dom.clearBtn.disabled = n === 0;
    dom.exportBtn.disabled = n === 0;
    dom.emptyStage.hidden = n > 0;
    dom.undoBtn.disabled = hIndex <= 0;
    dom.redoBtn.disabled = hIndex < 0 || hIndex >= history.length - 1;
  }

  function renderTabsPressed() {
    dom.kindTabs.querySelectorAll('.kind-tab').forEach((btn) => {
      const on = !state.query && btn.dataset.kind === state.activeKind;
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function renderTabs() {
    dom.kindTabs.innerHTML = '';
    state.kit.kinds.forEach((kind) => {
      const btn = h('button', 'kind-tab');
      btn.type = 'button';
      btn.dataset.kind = kind.key;
      btn.setAttribute('aria-pressed', 'false');
      btn.title = '只看' + kind.name + '（' + kind.count + ' 件）';
      const first = kind.entries[0];
      if (first) {
        const im = h('img');
        im.src = first.thumb || first.src;
        im.alt = '';
        im.loading = 'lazy';
        im.decoding = 'async';
        im.draggable = false;
        btn.appendChild(im);
      }
      btn.appendChild(h('span', 'kt-name', kind.name));
      btn.appendChild(h('span', 'kt-num', String(kind.count)));
      dom.kindTabs.appendChild(btn);
    });
    renderTabsPressed();
  }

  function renderSwatches() {
    dom.bgSwatches.innerHTML = '';
    BG_PRESETS.forEach((preset) => {
      const btn = h('button', 'swatch');
      btn.type = 'button';
      btn.dataset.bg = preset.hex;
      btn.style.setProperty('--sw', preset.hex);
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', preset.name + '，' + preset.hex.toUpperCase());
      btn.title = preset.name + ' ' + preset.hex.toUpperCase();
      const chip = h('span', 'swatch-chip');
      chip.setAttribute('aria-hidden', 'true');
      btn.appendChild(chip);
      btn.appendChild(h('span', 'swatch-name', preset.name));
      dom.bgSwatches.appendChild(btn);
    });
  }

  // ----- grid / search
  let gridList = [];
  let renderedCount = 0;
  let gridQuery = '';
  let sentinelObserver = null;

  function searchAll(query) {
    const q = normText(query);
    if (!q) return [];
    const terms = q.split(' ').filter(Boolean);
    if (!terms.length) return [];
    const out = [];
    for (const item of state.allEntries) {
      const kind = item.kind, e = item.entry;
      const hay = normText(e.name + ' ' + e.label + ' ' + e.id + ' ' + kind.name + ' ' + kind.key + ' ' + (kind.folder || ''));
      if (terms.every((t) => hay.indexOf(t) !== -1)) out.push(item);
    }
    return out;
  }

  function syncSearchUI() {
    const raw = dom.searchInput.value || '';
    dom.searchWrap.classList.toggle('has-query', raw.length > 0);
    dom.searchClear.hidden = raw.length === 0;
  }

  function resetGrid() {
    gridQuery = state.query;
    if (gridQuery) {
      gridList = searchAll(gridQuery);
    } else {
      const kind = kindOf(state.activeKind);
      gridList = kind ? kind.entries.map((entry) => ({ kind, entry })) : [];
    }
    renderedCount = 0;
    dom.itemGrid.innerHTML = '';
    dom.itemGrid.classList.toggle('is-search', !!gridQuery);
    dom.catScroll.scrollTop = 0;
    if (gridList.length === 0) {
      renderGridEmpty();
      updateGridChrome();
      nudgeSentinel();
      return;
    }
    appendBatch();
  }

  function renderGridEmpty() {
    const wrap = h('div', 'grid-empty');
    wrap.setAttribute('role', 'status');
    wrap.appendChild(h('span', 'ge-mark', '空'));
    const title = h('p', 'ge-title');
    title.appendChild(document.createTextNode('没找到「'));
    const qspan = h('span', null, state.query);
    title.appendChild(qspan);
    title.appendChild(document.createTextNode('」。'));
    wrap.appendChild(title);
    wrap.appendChild(h('p', 'ge-sub', '试试编号片段，或者换一个词。'));
    const chips = h('div', 'ge-chips');
    SEARCH_EMPTY_CHIPS.forEach((q) => {
      const b = h('button', 'ge-chip', q);
      b.type = 'button';
      b.dataset.suggest = q;
      b.setAttribute('aria-label', '搜索 ' + q);
      chips.appendChild(b);
    });
    wrap.appendChild(chips);
    const clear = h('button', 'ge-clear', '清空搜索');
    clear.type = 'button';
    clear.dataset.gridClear = '1';
    wrap.appendChild(clear);
    dom.itemGrid.appendChild(wrap);
  }

  function buildCard(item) {
    const kind = item.kind, entry = item.entry;
    const btn = h('button', 'item-card');
    btn.type = 'button';
    btn.dataset.id = entry.id;
    btn.dataset.kind = kind.key;
    btn.title = kind.name + ' · ' + entry.name;
    btn.setAttribute('aria-label', '加入 ' + kind.name + ' ' + entry.name);

    const tile = h('span', 'tile');
    const im = h('img');
    im.src = entry.thumb || entry.src;
    im.alt = '';
    im.loading = 'lazy';
    im.decoding = 'async';
    im.width = entry.w;
    im.height = entry.h;
    im.draggable = false;
    im.addEventListener('error', () => { im.style.visibility = 'hidden'; });
    tile.appendChild(im);
    const plus = h('span', 'tile-plus', '+');
    plus.setAttribute('aria-hidden', 'true');
    tile.appendChild(plus);
    const badge = h('span', 'tile-kind', kind.name);
    badge.setAttribute('aria-hidden', 'true');
    tile.appendChild(badge);
    btn.appendChild(tile);
    btn.appendChild(h('span', 'tile-label', entry.label));
    return btn;
  }

  function appendBatch() {
    if (renderedCount >= gridList.length) {
      updateGridChrome();
      return;
    }
    const start = renderedCount;
    const end = Math.min(gridList.length, start + BATCH_SIZE);
    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) frag.appendChild(buildCard(gridList[i]));
    dom.itemGrid.appendChild(frag);
    renderedCount = end;
    updateGridChrome();
    nudgeSentinel();
  }

  function updateGridChrome() {
    const total = gridList.length;
    if (gridQuery) {
      dom.resultLabel.textContent = '全馆搜索 · 找到 ' + fmtInt(total) + ' 件';
      dom.randomKindBtn.hidden = true;
    } else {
      const kind = kindOf(state.activeKind);
      dom.resultLabel.textContent = (kind ? kind.name : '') + ' · ' + fmtInt(total) + ' 件';
      dom.randomKindBtn.hidden = false;
    }
    dom.loadMoreBtn.hidden = !(renderedCount < total);
    dom.moreCount.textContent = renderedCount < total ? '· 还有 ' + fmtInt(total - renderedCount) + ' 件' : '';
    dom.allShown.hidden = !(total > BATCH_SIZE && renderedCount >= total);
  }

  function nudgeSentinel() {
    if (!sentinelObserver) return;
    requestAnimationFrame(() => {
      try {
        sentinelObserver.unobserve(dom.gridEnd);
        sentinelObserver.observe(dom.gridEnd);
      } catch (e) { /* noop */ }
    });
  }

  function setupSentinel() {
    if (!('IntersectionObserver' in window)) return;
    sentinelObserver = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        if (renderedCount < gridList.length) appendBatch();
      }
    }, { root: null, rootMargin: '260px 0px' });
    sentinelObserver.observe(dom.gridEnd);
  }

  function setActiveKind(key) {
    if (!state.kindByKey.has(key)) return;
    state.activeKind = key;
    if (dom.searchInput.value) dom.searchInput.value = '';
    state.query = '';
    syncSearchUI();
    renderTabsPressed();
    resetGrid();
    scheduleSave();
  }

  function clearSearch(opts) {
    opts = opts || {};
    dom.searchInput.value = '';
    state.query = '';
    syncSearchUI();
    renderTabsPressed();
    resetGrid();
    if (opts.focus !== false) {
      try { dom.searchInput.focus({ preventScroll: true }); } catch (e) { dom.searchInput.focus(); }
    }
  }

  function onSearchInput() {
    state.query = (dom.searchInput.value || '').trim();
    syncSearchUI();
    renderTabsPressed();
    resetGrid();
  }

  // ----- inspector + layers
  function refreshSelection() {
    renumber();
    const it = getSelected();
    dom.selectionEmpty.hidden = !!it;
    dom.selectionBody.hidden = !it;
    dom.deselectBtn.hidden = !it;
    dom.selQuick.hidden = !it;
    dom.layersEmpty.hidden = state.items.length > 0;
    dom.layersList.hidden = state.items.length === 0;

    if (it) {
      const nm = names.get(it.uid) || kindName(it.kindKey);
      const color = kindColor(it.kindKey);
      dom.selThumb.src = it.entry.thumb || it.entry.src;
      dom.selThumb.alt = kindName(it.kindKey) + ' ' + describeEntry(it.entry);
      dom.selDot.style.setProperty('--kc', color);
      dom.selName.textContent = nm;
      dom.selFile.textContent = it.entry.name;
      dom.selFile.title = '原始文件名：' + it.entry.name;
      const layerNo = state.items.length - state.items.indexOf(it);
      dom.selLayerTag.textContent = 'LAYER ' + pad2(layerNo);
      dom.qDot.style.setProperty('--kc', color);
      dom.qName.textContent = nm;
      syncProps();

      const idx = state.items.indexOf(it);
      setDisabled('[data-act="layer-bottom"]', idx === 0);
      setDisabled('[data-act="layer-down"]', idx === 0);
      setDisabled('[data-act="layer-up"]', idx === state.items.length - 1);
      setDisabled('[data-act="layer-top"]', idx === state.items.length - 1);
    }
    renderLayers();
    updateChrome();
  }

  function setDisabled(selector, disabled) {
    dom.selectionBody.querySelectorAll(selector).forEach((b) => { b.disabled = disabled; });
  }

  function renderLayers() {
    const list = dom.layersList;
    const n = state.items.length;
    const prevScroll = list.scrollTop;
    list.innerHTML = '';
    dom.layerCount.textContent = String(n);
    dom.layersEmpty.hidden = n > 0;
    list.hidden = n === 0;
    if (n === 0) return;

    for (let i = n - 1; i >= 0; i--) {
      const it = state.items[i];
      const btn = h('button', 'layer-row');
      btn.type = 'button';
      btn.dataset.uid = String(it.uid);
      btn.title = '选中 ' + (names.get(it.uid) || kindName(it.kindKey));
      if (it.uid === state.selectedUid) btn.setAttribute('aria-current', 'true');
      const topNo = n - i;
      btn.appendChild(h('span', 'layer-idx', pad2(topNo)));
      const th = h('span', 'layer-thumb');
      const im = h('img');
      im.src = it.entry.thumb || it.entry.src;
      im.alt = '';
      im.loading = 'lazy';
      im.decoding = 'async';
      im.draggable = false;
      th.appendChild(im);
      btn.appendChild(th);
      btn.appendChild(h('span', 'layer-name', names.get(it.uid) || kindName(it.kindKey)));
      const dot = h('i', 'kind-dot');
      dot.style.setProperty('--kc', kindColor(it.kindKey));
      dot.setAttribute('aria-hidden', 'true');
      btn.appendChild(dot);
      list.appendChild(btn);
    }
    list.scrollTop = prevScroll;
    const cur = list.querySelector('[aria-current="true"]');
    if (cur && list.clientHeight > 0) {
      const lr = list.getBoundingClientRect();
      const cr = cur.getBoundingClientRect();
      if (cr.top < lr.top) list.scrollTop += cr.top - lr.top - 2;
      else if (cr.bottom > lr.bottom) list.scrollTop += cr.bottom - lr.bottom + 2;
    }
  }

  function syncProps() {
    const it = getSelected();
    if (!it) return;
    dom.propX.value = String(Math.round(it.x));
    dom.propY.value = String(Math.round(it.y));
    dom.propScale.value = it.scale.toFixed(2);
    dom.propAngle.value = it.angle.toFixed(1);
  }

  // ---------------------------------------------------------- item operations
  function createItem(kindKey, entry, overrides) {
    const k = kindOf(kindKey);
    overrides = overrides || {};
    return {
      uid: state.nextUid++,
      kindKey,
      entry,
      x: overrides.x !== undefined ? overrides.x : k.x,
      y: overrides.y !== undefined ? overrides.y : k.y,
      scale: overrides.scale !== undefined ? overrides.scale : k.scale,
      angle: overrides.angle !== undefined ? overrides.angle : 0
    };
  }

  function insertItem(it) {
    const idx = insertIndexForKind(it.kindKey);
    state.items.splice(idx, 0, it);
    startImageLoad(it.entry);
    return idx;
  }

  function pickRandom(kind, excludeId) {
    if (!kind || !kind.entries.length) return null;
    let pool = kind.entries;
    if (excludeId) {
      const filtered = pool.filter((e) => e.id !== excludeId);
      if (filtered.length) pool = filtered;
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function selectItem(uid) {
    if (uid !== null && !state.items.some((it) => it.uid === uid)) uid = null;
    if (state.selectedUid === uid) {
      refreshSelection();
      return;
    }
    state.selectedUid = uid;
    wheelAccum = 0;
    renumber();
    rememberSelection();
    renderStage();
    refreshSelection();
    updateChrome();
    scheduleSave();
    if (uid !== null) {
      const nm = names.get(uid) || '衣物';
      announce('已选中 ' + nm);
    }
  }

  function flashMat() {
    if (!dom.canvasMat) return;
    dom.canvasMat.classList.remove('is-flash');
    void dom.canvasMat.offsetWidth;
    dom.canvasMat.classList.add('is-flash');
    clearTimeout(flashMat.timer);
    flashMat.timer = setTimeout(() => dom.canvasMat.classList.remove('is-flash'), 760);
  }

  function addCatalogItem(kindKey, entry) {
    const it = createItem(kindKey, entry);
    insertItem(it);
    state.selectedUid = it.uid;
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    const kind = kindOf(kindKey);
    const nm = names.get(it.uid) || (kind ? kind.name : '衣物');
    showToast('已加入 ' + nm + ' · ' + describeEntry(entry));
    announce('已加入 ' + nm);
  }

  function addRandomFromActiveKind() {
    const kind = kindOf(state.activeKind);
    if (!kind) return;
    const entry = pickRandom(kind);
    if (!entry) { showToast('这个分类暂时没有可用的衣物'); return; }
    addCatalogItem(kind.key, entry);
  }

  function randomOutfit() {
    const randomKinds = (state.kit.randomKinds || []).map(kindOf).filter(Boolean);
    if (!randomKinds.length) return;
    state.items = [];
    for (const kind of randomKinds) {
      const entry = pickRandom(kind);
      if (!entry) continue;
      const it = createItem(kind.key, entry, {
        x: kind.x + randJitter(),
        y: kind.y + randJitter()
      });
      state.items.push(it);
      startImageLoad(entry);
    }
    state.items.sort((a, b) => {
      const d = rankOfKind(a.kindKey) - rankOfKind(b.kindKey);
      return d !== 0 ? d : a.uid - b.uid;
    });
    state.selectedUid = null;
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    showToast('命运挑好了 ' + state.items.length + ' 件 · 随机一身', { duration: 2400 });
    announce('已随机搭配 ' + state.items.length + ' 件');
    flashMat();
  }

  function randomizeSelected() {
    const it = getSelected();
    if (!it) { showToast('先在舞台上选中一件，再让它随机换装'); return; }
    const kind = kindOf(it.kindKey);
    const next = pickRandom(kind, it.entry.id);
    if (!next) { showToast('这个分类暂时没有可用的衣物'); return; }
    it.entry = next;
    if (state.selectedUid === it.uid) dom.selThumb.src = next.thumb || next.src;
    startImageLoad(next);
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    showToast('随机换成了 ' + kind.name + ' · ' + describeEntry(next));
    announce('已随机更换选中衣物');
  }

  function duplicateSelected() {
    const src = getSelected();
    if (!src) return;
    const it = createItem(src.kindKey, src.entry, {
      x: src.x + 30, y: src.y + 30, scale: src.scale, angle: src.angle
    });
    insertItem(it);
    state.selectedUid = it.uid;
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    showToast('已复制 ' + names.get(it.uid));
  }

  function deleteSelected() {
    const it = getSelected();
    if (!it) return;
    const nm = names.get(it.uid) || '这一件';
    state.items = state.items.filter((x) => x.uid !== it.uid);
    state.selectedUid = null;
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    showToast('已移除 ' + nm, {
      actionLabel: '撤销', duration: 4600,
      onAction: () => { hideToast(); undo(); }
    });
  }

  function clearCanvas() {
    if (!state.items.length) return;
    const n = state.items.length;
    state.items = [];
    state.selectedUid = null;
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    showToast('舞台已清空（' + n + ' 件）', {
      actionLabel: '撤销', duration: 4600,
      onAction: () => { hideToast(); undo(); }
    });
  }

  function moveLayer(op) {
    const it = getSelected();
    if (!it) return;
    const i = state.items.indexOf(it);
    let j = i;
    if (op === 'top') j = state.items.length - 1;
    else if (op === 'bottom') j = 0;
    else if (op === 'up') j = Math.min(state.items.length - 1, i + 1);
    else if (op === 'down') j = Math.max(0, i - 1);
    if (j === i) return;
    state.items.splice(i, 1);
    state.items.splice(j, 0, it);
    renumber();
    renderStage();
    refreshSelection();
    commitHistory();
    scheduleSave();
    const label = op === 'top' ? '已移到最上层' : op === 'bottom' ? '已移到最下层' : op === 'up' ? '已上移一层' : '已下移一层';
    announce(label);
  }

  function scaleSelected(factor) {
    const it = getSelected();
    if (!it) return;
    const next = clamp(it.scale * factor, MIN_SCALE, MAX_SCALE);
    if (next === it.scale) return;
    it.scale = next;
    renderStage();
    syncProps();
    commitHistory();
  }

  function rotateSelected(delta) {
    const it = getSelected();
    if (!it) return;
    const next = normAngle(it.angle + delta);
    if (next === it.angle) return;
    it.angle = next;
    renderStage();
    syncProps();
    commitHistory();
  }

  function nudgeSelected(dx, dy) {
    const it = getSelected();
    if (!it) return;
    it.x += dx; it.y += dy;
    renderStage();
    syncProps();
    commitHistory();
  }

  function resetPosition() {
    const it = getSelected();
    if (!it) return;
    const k = kindOf(it.kindKey);
    if (!k) return;
    if (it.x === k.x && it.y === k.y) return;
    it.x = k.x; it.y = k.y;
    renderStage();
    syncProps();
    commitHistory();
    announce('已回到默认位置');
  }

  function jumpToInspector() {
    const insp = dom.inspector;
    const stage = dom.stagePanel;
    if (!insp || !stage) return;
    let sticky = 14;
    try {
      const cs = window.getComputedStyle(stage);
      if (cs.position === 'sticky') sticky = stage.getBoundingClientRect().height + 14;
    } catch (e) { /* noop */ }
    const top = window.scrollY + insp.getBoundingClientRect().top - sticky;
    window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }

  function handleAct(act) {
    switch (act) {
      case 'scale-down': scaleSelected(1 / 1.1); break;
      case 'scale-up': scaleSelected(1.1); break;
      case 'rotate-ccw': rotateSelected(-15); break;
      case 'rotate-cw': rotateSelected(15); break;
      case 'nudge-left': nudgeSelected(-5, 0); break;
      case 'nudge-right': nudgeSelected(5, 0); break;
      case 'nudge-up': nudgeSelected(0, -5); break;
      case 'nudge-down': nudgeSelected(0, 5); break;
      case 'reset-pos': resetPosition(); break;
      case 'layer-bottom': moveLayer('bottom'); break;
      case 'layer-down': moveLayer('down'); break;
      case 'layer-up': moveLayer('up'); break;
      case 'layer-top': moveLayer('top'); break;
      case 'duplicate': duplicateSelected(); break;
      case 'randomize': randomizeSelected(); break;
      case 'delete': deleteSelected(); break;
      case 'open-props': jumpToInspector(); break;
      default: break;
    }
  }

  // ---------------------------------------------------------- property fields
  function applyProp(field) {
    const it = getSelected();
    if (!it) return;
    let changed = false;
    if (field === 'x' || field === 'y') {
      const input = field === 'x' ? dom.propX : dom.propY;
      const v = parseFloat(input.value);
      if (Number.isFinite(v)) {
        const nv = clamp(v, -2000, 3000);
        if (nv !== it[field]) { it[field] = nv; changed = true; }
      }
    } else if (field === 'scale') {
      const v = parseFloat(dom.propScale.value);
      if (Number.isFinite(v)) {
        const nv = clamp(v, MIN_SCALE, MAX_SCALE);
        if (nv !== it.scale) { it.scale = nv; changed = true; }
      }
    } else if (field === 'angle') {
      const v = parseFloat(dom.propAngle.value);
      if (Number.isFinite(v)) {
        const nv = normAngle(v);
        if (nv !== it.angle) { it.angle = nv; changed = true; }
      }
    }
    if (changed) {
      renderStage();
      commitHistory();
    }
    syncProps();
  }

  // ---------------------------------------------------------- export
  let exporting = false;
  let openingExport = false;
  let lastExport = null;

  async function buildExportCanvas(scale) {
    scale = Number(scale) === 2 ? 2 : 1;
    await ensureImages(state.items);
    const c = document.createElement('canvas');
    c.width = W * scale;
    c.height = H * scale;
    const cx = c.getContext('2d');
    paintScene(cx, scale, false);
    return c;
  }

  function stampName() {
    const d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }

  function setExportBusy(busy) {
    dom.exportDialog.querySelectorAll('[data-export-scale]').forEach((btn) => { btn.disabled = busy; });
  }

  async function openExportDialog() {
    if (!state.items.length) {
      showToast('舞台还空着，先加入一件衣物再导出');
      return;
    }
    if (dom.exportDialog.open || openingExport) return;
    openingExport = true;
    try {
      const c = await buildExportCanvas(1);
      dom.exportPreview.src = c.toDataURL('image/png');
      dom.exportDialog.showModal();
    } catch (err) {
      showToast(location.protocol === 'file:'
        ? '本地双击打开时浏览器会拦住图片导出；请用线上页面或本地静态服务器打开'
        : '预览生成失败，请再试一次');
    } finally {
      openingExport = false;
    }
  }

  async function exportPng(scale) {
    scale = Number(scale) === 2 ? 2 : 1;
    if (exporting) return;
    if (!state.items.length) {
      showToast('舞台还空着，先加入一件衣物再导出');
      return;
    }
    exporting = true;
    setExportBusy(true);
    try {
      const c = await buildExportCanvas(scale);
      const blob = await new Promise((resolve, reject) => {
        c.toBlob((b) => { if (b) resolve(b); else reject(new Error('toBlob failed')); }, 'image/png');
      });
      const name = '洛克王国换装-' + stampName() + '-' + scale + 'x.png';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      a.rel = 'noopener';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) { /* noop */ } }, 5000);
      lastExport = {
        scale, width: c.width, height: c.height, bytes: blob.size,
        name, type: blob.type, at: new Date().toISOString()
      };
      if (dom.exportDialog.open) dom.exportDialog.close();
      showToast('已导出 ' + c.width + ' × ' + c.height + ' PNG', { duration: 2800 });
      announce('已导出 ' + c.width + ' × ' + c.height + ' 的 PNG');
    } catch (err) {
      showToast(location.protocol === 'file:'
        ? '本地双击打开时浏览器会拦住图片导出；请用线上页面或本地静态服务器打开'
        : '导出失败，请再试一次');
    } finally {
      exporting = false;
      setExportBusy(false);
    }
  }

  // ---------------------------------------------------------- pointer interactions
  let pointerDrag = null;
  let wheelAccum = 0;

  function onPointerDown(ev) {
    if (!booted) return;
    if (ev.button !== 0 && ev.button !== 2) return;
    const pt = eventPoint(ev);
    try { dom.canvas.focus({ preventScroll: true }); } catch (e) { /* noop */ }

    if (ev.button === 2) {
      const hitR = hitTest(pt.x, pt.y);
      if (!hitR) return;
      ev.preventDefault();
      selectItem(hitR.uid);
      const it = getSelected();
      if (!it) return;
      pointerDrag = {
        pointerId: ev.pointerId, mode: 'rotate', item: it,
        startAngle: it.angle,
        startPointerAngle: (Math.atan2(pt.y - it.y, pt.x - it.x) * 180) / Math.PI,
        changed: false
      };
      try { dom.canvas.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
      dom.canvas.style.cursor = 'grabbing';
      return;
    }

    const hit = hitTest(pt.x, pt.y);
    if (!hit) {
      selectItem(null);
      return;
    }
    ev.preventDefault();
    selectItem(hit.uid);
    const it = getSelected();
    if (!it) return;
    pointerDrag = {
      pointerId: ev.pointerId, mode: 'drag', item: it,
      startPointerX: pt.x, startPointerY: pt.y,
      startX: it.x, startY: it.y, changed: false
    };
    try { dom.canvas.setPointerCapture(ev.pointerId); } catch (e) { /* noop */ }
    dom.canvas.style.cursor = 'grabbing';
  }

  function onPointerMove(ev) {
    const pt = eventPoint(ev);
    if (!pointerDrag) {
      if (ev.pointerType === 'mouse') {
        dom.canvas.style.cursor = hitTest(pt.x, pt.y) ? 'grab' : 'default';
      }
      return;
    }
    if (ev.pointerId !== pointerDrag.pointerId) return;
    const drag = pointerDrag;
    if (drag.mode === 'drag') {
      const nx = drag.startX + (pt.x - drag.startPointerX);
      const ny = drag.startY + (pt.y - drag.startPointerY);
      if (Math.abs(nx - drag.startX) + Math.abs(ny - drag.startY) > 0.5) drag.changed = true;
      drag.item.x = nx;
      drag.item.y = ny;
      renderStage();
      syncProps();
    } else {
      const it = drag.item;
      const ang = (Math.atan2(pt.y - it.y, pt.x - it.x) * 180) / Math.PI;
      let next = drag.startAngle + (ang - drag.startPointerAngle);
      if (ev.shiftKey) next = Math.round(next / 15) * 15;
      next = normAngle(next);
      if (Math.abs(next - it.angle) > 0.001) drag.changed = true;
      it.angle = next;
      renderStage();
      syncProps();
    }
    if (ev.cancelable) ev.preventDefault();
  }

  function finishPointer(ev) {
    if (!pointerDrag) return;
    if (ev.pointerId !== undefined && ev.pointerId !== pointerDrag.pointerId) return;
    const drag = pointerDrag;
    pointerDrag = null;
    try { dom.canvas.releasePointerCapture(drag.pointerId); } catch (e) { /* noop */ }
    dom.canvas.style.cursor = 'default';
    if (drag.changed) commitHistory();
  }

  function onWheel(ev) {
    if (!getSelected()) return;
    ev.preventDefault();
    wheelAccum += ev.deltaY;
    if (Math.abs(wheelAccum) < 24) return;
    const zoomIn = wheelAccum < 0;
    wheelAccum = 0;
    scaleSelected(zoomIn ? 1.1 : 1 / 1.1);
  }

  // ---------------------------------------------------------- dialogs
  function closeOwnDialog(dlg) {
    if (dlg && dlg.open) dlg.close();
  }
  function openHelp() {
    if (!dom.helpDialog.open) dom.helpDialog.showModal();
  }
  function openBgDialog() {
    updateBgDialogUI();
    if (!dom.bgDialog.open) dom.bgDialog.showModal();
  }

  // ---------------------------------------------------------- keyboard
  function isTypingTarget(t) {
    if (!t || !t.tagName) return false;
    const tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  }

  function onKeyDown(ev) {
    if (ev.defaultPrevented) return;
    if (isTypingTarget(ev.target)) return;
    if (document.querySelector('dialog[open]')) return;

    const mod = ev.ctrlKey || ev.metaKey;
    const key = ev.key;
    const lower = key.length === 1 ? key.toLowerCase() : key;

    if (mod) {
      if (lower === 's') {
        ev.preventDefault();
        openExportDialog();
        return;
      }
      if (lower === 'z') {
        ev.preventDefault();
        if (ev.shiftKey) redo(); else undo();
        return;
      }
      if (lower === 'y') {
        ev.preventDefault();
        redo();
        return;
      }
      return;
    }
    if (ev.altKey) return;

    const selected = getSelected();

    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      if (!selected) return;
      ev.preventDefault();
      const step = ev.shiftKey ? 20 : 5;
      if (key === 'ArrowLeft') nudgeSelected(-step, 0);
      else if (key === 'ArrowRight') nudgeSelected(step, 0);
      else if (key === 'ArrowUp') nudgeSelected(0, -step);
      else if (key === 'ArrowDown') nudgeSelected(0, step);
      return;
    }
    if (selected) {
      if (key === '+' || key === '=') { ev.preventDefault(); scaleSelected(1.1); return; }
      if (key === '-' || key === '_') { ev.preventDefault(); scaleSelected(1 / 1.1); return; }
      if (key === '[') { ev.preventDefault(); rotateSelected(-5); return; }
      if (key === ']') { ev.preventDefault(); rotateSelected(5); return; }
      if (key === 'Delete' || key === 'Backspace') { ev.preventDefault(); deleteSelected(); return; }
      if (key === 'Escape') { ev.preventDefault(); selectItem(null); return; }
    } else if (key === 'Escape') {
      return;
    }
    if (lower === 'r' && !ev.shiftKey && !ev.repeat) {
      ev.preventDefault();
      randomOutfit();
      return;
    }
    if (key === '/' && !ev.shiftKey && !ev.repeat) {
      ev.preventDefault();
      try { dom.searchInput.focus({ preventScroll: true }); } catch (e) { dom.searchInput.focus(); }
      dom.searchInput.select();
      return;
    }
    if (key === '?' && !ev.repeat) {
      ev.preventDefault();
      openHelp();
      return;
    }
  }

  // ---------------------------------------------------------- event wiring
  function bindEvents() {
    // tabs
    dom.kindTabs.addEventListener('click', (ev) => {
      const btn = ev.target.closest('.kind-tab');
      if (!btn) return;
      setActiveKind(btn.dataset.kind);
    });

    // search
    dom.searchInput.addEventListener('input', onSearchInput);
    dom.searchClear.addEventListener('click', () => clearSearch());
    dom.searchInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        if (dom.searchInput.value) {
          ev.preventDefault();
          ev.stopPropagation();
          clearSearch({ focus: true });
        } else {
          dom.searchInput.blur();
        }
      } else if (ev.key === 'Enter') {
        // do not auto-add; just keep the result list (avoids surprising additions)
      }
    });

    // grid (delegated; cards are rebuilt per page/search)
    dom.itemGrid.addEventListener('click', (ev) => {
      const sug = ev.target.closest('[data-suggest]');
      if (sug) {
        dom.searchInput.value = sug.getAttribute('data-suggest') || '';
        onSearchInput();
        try { dom.searchInput.focus({ preventScroll: true }); } catch (e) { /* noop */ }
        return;
      }
      if (ev.target.closest('[data-grid-clear]')) {
        clearSearch();
        return;
      }
      const card = ev.target.closest('.item-card');
      if (!card) return;
      const found = state.entryLookup.get(card.dataset.id);
      if (found) addCatalogItem(found.kind.key, found.entry);
    });
    dom.loadMoreBtn.addEventListener('click', () => appendBatch());
    dom.randomKindBtn.addEventListener('click', addRandomFromActiveKind);

    // stage toolbar / footer
    dom.randomOutfitBtn.addEventListener('click', randomOutfit);
    dom.emptyRandomBtn.addEventListener('click', randomOutfit);
    dom.emptySuitBtn.addEventListener('click', () => {
      if (!state.kindByKey.has('suit')) return;
      if (dom.searchInput.value) dom.searchInput.value = '';
      state.query = '';
      syncSearchUI();
      setActiveKind('suit');
      requestAnimationFrame(() => {
        const btn = dom.kindTabs.querySelector('.kind-tab[data-kind="suit"]');
        if (btn) {
          try { btn.scrollIntoView({ block: 'center', inline: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); } catch (e) { /* noop */ }
          try { btn.focus({ preventScroll: true }); } catch (e) { /* noop */ }
        }
      });
    });
    dom.clearBtn.addEventListener('click', clearCanvas);
    dom.undoBtn.addEventListener('click', undo);
    dom.redoBtn.addEventListener('click', redo);
    dom.deselectBtn.addEventListener('click', () => selectItem(null));

    // inspector / quick bar actions
    document.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-act]');
      if (!btn || btn.disabled) return;
      if (!dom.selectionBody.contains(btn) && !dom.selQuick.contains(btn)) return;
      handleAct(btn.dataset.act);
    });

    // layer list selection
    dom.layersList.addEventListener('click', (ev) => {
      const row = ev.target.closest('.layer-row');
      if (!row) return;
      const uid = Number(row.dataset.uid);
      if (Number.isFinite(uid)) selectItem(uid);
    });

    // property fields
    [['propX', 'x'], ['propY', 'y'], ['propScale', 'scale'], ['propAngle', 'angle']].forEach(([id, field]) => {
      const input = dom[id];
      input.addEventListener('change', () => applyProp(field));
      input.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          applyProp(field);
          input.blur();
        }
      });
    });

    // canvas pointer + wheel
    dom.canvas.addEventListener('pointerdown', onPointerDown);
    dom.canvas.addEventListener('pointermove', onPointerMove);
    dom.canvas.addEventListener('pointerup', finishPointer);
    dom.canvas.addEventListener('pointercancel', finishPointer);
    dom.canvas.addEventListener('pointerleave', () => { if (!pointerDrag) dom.canvas.style.cursor = 'default'; });
    dom.canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
    dom.canvas.addEventListener('wheel', onWheel, { passive: false });

    // background dialog
    dom.bgBtn.addEventListener('click', openBgDialog);
    dom.bgSwatches.addEventListener('click', (ev) => {
      const sw = ev.target.closest('.swatch');
      if (!sw) return;
      applyBgColor(sw.dataset.bg, { clearImage: true, save: true });
    });
    dom.bgColorInput.addEventListener('input', () => {
      applyBgColor(dom.bgColorInput.value, { clearImage: true, save: false });
    });
    dom.bgColorInput.addEventListener('change', () => {
      applyBgColor(dom.bgColorInput.value, { clearImage: true, save: true });
    });
    dom.bgDefaultBtn.addEventListener('click', () => {
      applyBgColor(DEFAULT_BG, { clearImage: true, save: true });
      if (dom.bgDialog.open) updateBgDialogUI();
    });
    dom.bgPickBtn.addEventListener('click', () => dom.bgFile.click());
    dom.bgFile.addEventListener('change', () => {
      const file = dom.bgFile.files && dom.bgFile.files[0];
      if (file) handleBgFile(file);
    });
    dom.bgRemoveBtn.addEventListener('click', () => {
      if (!state.bgImageData) return;
      state.bgImageData = null;
      state.bgImageName = '';
      bgImageEl = null;
      bgImageLoading = false;
      renderStage();
      updateBgDialogUI();
      scheduleSave();
      showToast('已移除图片背景');
    });

    // export dialog
    dom.exportBtn.addEventListener('click', openExportDialog);
    dom.exportDialog.addEventListener('click', (ev) => {
      const opt = ev.target.closest('[data-export-scale]');
      if (opt) {
        exportPng(Number(opt.dataset.exportScale));
      }
    });

    // dialogs: close buttons + backdrop click + help
    [dom.exportDialog, dom.bgDialog, dom.helpDialog].forEach((dlg) => {
      dlg.addEventListener('click', (ev) => {
        if (ev.target === dlg) dlg.close();
        const close = ev.target.closest('[data-close]');
        if (close && dlg.contains(close)) dlg.close();
      });
    });
    dom.helpBtn.addEventListener('click', openHelp);

    // toast action
    dom.toastAct.addEventListener('click', () => {
      if (typeof toastAction === 'function') {
        const fn = toastAction;
        hideToast();
        fn();
      }
    });

    // global keyboard
    window.addEventListener('keydown', onKeyDown);

    // persistence on leaving / hiding
    window.addEventListener('pagehide', () => { if (booted) saveStateNow(); });
    window.addEventListener('beforeunload', () => { if (booted) saveStateNow(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && booted) saveStateNow();
    });
  }

  // ---------------------------------------------------------- debug / QA API
  function getState() {
    return {
      ready: booted,
      canvas: { w: W, h: H },
      total: state.kit ? state.kit.total : 0,
      counts: state.kit ? state.kit.counts : {},
      items: state.items.map((it) => ({
        uid: it.uid, kind: it.kindKey, id: it.entry.id,
        name: it.entry.name, label: it.entry.label, src: it.entry.src,
        x: it.x, y: it.y, scale: it.scale, angle: it.angle,
        displayName: names.get(it.uid) || ''
      })),
      selectedUid: state.selectedUid,
      bgColor: state.bgColor,
      hasBgImage: !!state.bgImageData,
      bgImageName: state.bgImageName || '',
      activeKind: state.activeKind,
      query: state.query,
      history: { index: hIndex, length: history.length },
      exporting: exporting,
      lastExport: lastExport ? Object.assign({}, lastExport) : null,
      bootMs: bootMs
    };
  }

  async function whenIdle() {
    await new Promise((r) => setTimeout(r, 0));
    for (let i = 0; i < 240; i++) {
      const pending = Array.from(imagePromises.values());
      if (pending.length) await Promise.allSettled(pending);
      if (!imagePromises.size && !bgImageLoading) break;
      await new Promise((r) => setTimeout(r, 25));
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  }

  function flushSave() {
    if (!booted) return;
    saveStateNow();
  }

  function exposeApi() {
    try {
      window.Dressup = {
        get ready() { return booted; },
        getState,
        search: (q) => searchAll(q).map(({ kind, entry }) => ({ id: entry.id, kind: kind.key, name: entry.name })),
        whenIdle,
        flushSave,
        exportCanvas: buildExportCanvas,
        getLastExport: () => (lastExport ? Object.assign({}, lastExport) : null),
        getCounts: () => (state.kit ? Object.assign({}, state.kit.counts) : {})
      };
      window.DRESS_KIT_COUNTS = state.kit ? Object.assign({}, state.kit.counts) : {};
    } catch (e) { /* noop */ }
  }

  // ---------------------------------------------------------- boot
  function showBootError(err) {
    try {
      dom.resultLabel.textContent = '素材索引载入失败';
      dom.catalogTotal.textContent = '0 件';
      dom.itemGrid.innerHTML = '';
      const box = h('div', 'grid-empty');
      box.appendChild(h('span', 'ge-mark', '!'));
      box.appendChild(h('p', 'ge-title', '衣橱没能打开'));
      box.appendChild(h('p', 'ge-sub', '请刷新一次；如果仍然失败，检查 data/catalog.js 是否随页面一起部署。'));
      dom.itemGrid.appendChild(box);
      dom.exportBtn.disabled = true;
      dom.clearBtn.disabled = true;
      dom.randomOutfitBtn.disabled = true;
      if (err) console.error('[dressup] boot failed', err);
    } catch (e) { /* noop */ }
  }

  function init() {
    const t0 = performance.now();
    try {
      if (!window.DRESS_KIT || !Array.isArray(window.DRESS_KIT.kinds)) {
        throw new Error('DRESS_KIT catalog missing');
      }
      state.kit = window.DRESS_KIT;
      state.kit.kinds.forEach((kind) => {
        state.kindByKey.set(kind.key, kind);
        (kind.entries || []).forEach((entry) => {
          state.entryLookup.set(entry.id, { kind, entry });
          state.allEntries.push({ kind, entry });
        });
      });
      if (!state.kindByKey.has(state.activeKind) && state.kit.kinds[0]) {
        state.activeKind = state.kit.kinds[0].key;
      }

      // header numbers from index (not hard-coded in the long run)
      dom.catalogTotal.textContent = fmtInt(state.kit.total) + ' 件';
      const statEls = document.querySelectorAll('.intro-stats dd b');
      if (statEls[0]) statEls[0].textContent = fmtInt(state.kit.total);
      if (statEls[1]) statEls[1].textContent = String((state.kit.randomKinds || []).length || 8);
      if (statEls[2]) statEls[2].textContent = fmtInt(state.kit.counts && state.kit.counts.suit ? state.kit.counts.suit : 0);

      booted = true;
      restoreSaved();
      renderSwatches();
      renderTabs();
      bindEvents();
      setupSentinel();
      renumber();
      renderTabsPressed();
      syncSearchUI();
      resetGrid();
      resetHistory();
      renderStage();
      refreshSelection();
      updateBgDialogUI();
      updateChrome();
      exposeApi();

      bootMs = Math.round((performance.now() - t0) * 10) / 10;
      document.documentElement.dataset.ready = '1';
    } catch (err) {
      booted = false;
      showBootError(err);
      try { document.documentElement.dataset.ready = 'error'; } catch (e) { /* noop */ }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
