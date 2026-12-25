/* ============================================================
   atlas.js — 画册（2026-12-23 重排）
   ------------------------------------------------------------
   顺序：先照片，后画作。
   一、照片 · 9804 张
       默认「相册」：三张一组（一大两小，五种版式轮换），上一组 / 随机一组 / 下一组。
       可切「照片墙」：一次 180 张，按颜色筛，懒加载。点任意一张开大图。
   二、画作 · 108 幅（Cleveland Museum of Art Open Access, CC0）
       三幅一组，每组随机一种版式；换一组 = 从总库随机抽三幅。
       每幅都有介绍；点图片看大图（可左右翻、可去 CMA 原页）。
   ============================================================ */
(function () {
  'use strict';

  const $ = function (id) { return document.getElementById(id); };
  const pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PHOTOS = ((window.PHOTOS || []).filter(function (p) { return p && p.src; }));
  const GALLERY = ((window.GALLERY || []).filter(function (g) { return g && g.img; }));
  const tocEl = $('toast');

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ============================================================
     一、照片：相册（3 张一组）+ 照片墙（多张）+ 大图
     ============================================================ */
  const wall = $('photoWall');
  let lightbox = null, lbImg = null, lbCap = null, lbAt = 0, lbList = [];
  let photoView = 'album';
  let allPhotos = PHOTOS.slice();
  let wallPhotos = allPhotos.slice();
  let shown = 0;
  const CHUNK = 180;
  let deck = [], groupAt = 0;
  let albumEl = null, tabsEl = null, colorBarEl = null, wallBarEl = null, albumBarEl = null;

  /* ============================================================
     每日照片额度（2026-12-25）
     ------------------------------------------------------------
     · 匿名访客每天 5 组，一组 3 张；第一组也算在 5 组里。
     · 同一天里翻回已经看过的一组，不再扣（服务端按 3 张照片的组合去重）。
     · 放大看照片（原大图）默认锁着，要一把 zoom 钥匙（或无限 / 主人）。
     · 照片墙不绕过额度：普通访客只摆今天翻到过的照片（最多 5 组 = 15 张，
       有额外额度则按 allowance×3）；无限制 / 主人才能看全部 9804 张。
     · 画作 108 幅在下半页，不受这套额度影响。
     ============================================================ */
  let quota = null, quotaManaged = false, groupShown = false, navBusy = false;
  let lockEl = null, wallBase = [];
  const WALL_KEY = 'nova-atlas-wall';
  const KEY_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<circle cx="8.1" cy="8.1" r="4.35" stroke="currentColor" stroke-width="1.45"/><circle cx="8.1" cy="8.1" r="1.25" fill="currentColor"/>' +
    '<path d="M11.3 11.3 20.2 20.2M16.6 16.6l2.1-2.1M19.1 19.1l1.8-1.8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

  function shDay() {
    try { return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10); }
    catch (e) { return ''; }
  }
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function isUnlimited() { return !!(quota && (quota.unlimited || quota.admin)); }
  function groupIndices(gi) {
    const n = deck.length;
    if (!n) return [];
    const out = [];
    for (let o = 0; o < 3; o++) {
      const di = (gi * 3 + o) % n;
      const idx = deck[di];
      if (idx != null && allPhotos[idx]) out.push(idx);
    }
    return out;
  }
  function groupKeyFor(idxs) {
    if (window.AccessKit && window.AccessKit.photoKey) return window.AccessKit.photoKey({ photos: idxs });
    return ('p:' + idxs.map(String).sort().join(',')).slice(0, 180);
  }
  function readWallRecord(day) {
    try {
      const o = JSON.parse(lsGet(WALL_KEY) || 'null');
      if (o && o.day === day && Array.isArray(o.photos)) return o.photos.filter(function (n) { return typeof n === 'number' && allPhotos[n]; });
    } catch (e) { }
    return [];
  }
  function syncWallBase() {
    if (!quotaManaged || isUnlimited()) { wallBase = allPhotos.slice(); return; }
    const day = (quota && quota.today) || shDay();
    wallBase = readWallRecord(day).map(function (i) { return allPhotos[i]; }).filter(Boolean);
  }
  function recordShown(idxs) {
    if (!quotaManaged || isUnlimited() || !idxs || !idxs.length) return;
    const day = (quota && quota.today) || shDay();
    let rec = readWallRecord(day);
    idxs.forEach(function (i) { if (rec.indexOf(i) < 0) rec.push(i); });
    if (rec.length > 600) rec = rec.slice(0, 600);
    lsSet(WALL_KEY, JSON.stringify({ day: day, photos: rec }));
    syncWallBase();
  }
  function ensureLockEl() {
    if (lockEl && document.body.contains(lockEl)) return;
    if (!albumEl) return;
    lockEl = document.createElement('div');
    lockEl.className = 'atlas-lock';
    lockEl.id = 'atlasLock';
    lockEl.hidden = true;
    albumEl.parentNode.insertBefore(lockEl, albumEl.nextSibling);
  }
  function openPhotosGate() {
    if (window.AccessKit) window.AccessKit.openGate('photos', { mode: 'photos' });
  }
  function paintLock() {
    if (!albumEl) return;
    ensureLockEl();
    if (!lockEl) return;
    if (!quotaManaged || !quota) { lockEl.hidden = true; return; }
    if (isUnlimited()) { lockEl.hidden = true; lockEl.innerHTML = ''; return; }
    const rem = quota.remaining ? quota.remaining.photos : 0;
    if (rem > 0) { lockEl.hidden = true; lockEl.innerHTML = ''; return; }
    const allow = (quota.allowance && quota.allowance.photos) || 5;
    const pending = !!quota.pending;
    const title = '今天的 ' + allow + ' 组看完了。' + (pending ? '借条已经递过去，等主人回信。' : '');
    const body = pending
      ? '主人会每天一封一封看。回信以后，这里会多一把钥匙和一行字；批下来就能再翻几组，也能把照片放大看了。'
      : '用钥匙向主人申请多看一些，或者要一把无限制访问的钥匙；批下来以后，照片可以放大看，也能再翻几组。';
    lockEl.innerHTML =
      '<div class="atlas-lock-in">' +
        '<span class="atlas-lock-seal" aria-hidden="true">' + KEY_SVG + '</span>' +
        '<div class="atlas-lock-txt">' +
          '<p class="atlas-lock-k">THE FIVE GROUPS · 今日的照片</p>' +
          '<h3 class="atlas-lock-t">' + esc(title) + '</h3>' +
          '<p class="atlas-lock-p">' + esc(body) + '</p>' +
          '<div class="atlas-lock-btns">' +
            '<button type="button" class="g-btn atlas-lock-b" data-atlas-key>' + (pending ? '看看借条' : '拿钥匙去问一问主人') + '</button>' +
            '<a class="g-btn atlas-lock-l" href="#paintings">先去看画 · 108 幅不受限 →</a>' +
          '</div>' +
        '</div>' +
        '<div class="atlas-lock-num" aria-hidden="true"><span>' + (quota.used ? quota.used.photos : allow) + '</span><i>/</i><span>' + allow + '</span><em>组 · 今日</em></div>' +
      '</div>';
    lockEl.hidden = false;
    const b = lockEl.querySelector('[data-atlas-key]');
    if (b) b.addEventListener('click', function () { if (window.AccessKit) window.AccessKit.openRequest({ gate: 'photos', mode: 'photos', trigger: b }); });
    if (!groupShown) albumEl.classList.add('hide');
  }
  function refreshWallView() {
    if (photoView !== 'wall' || !colorBarEl) return;
    const cb = colorBarEl.querySelector('.cb.on');
    const c = cb ? cb.getAttribute('data-c') : 'all';
    wallPhotos = c === 'all' ? wallBase.slice() : wallBase.filter(function (p) { return inBucket(p, c); });
    paintWall();
  }
  function onAccessChange(st) {
    quota = st || quota;
    if (!quota) return;
    if (isUnlimited()) {
      if (!groupShown && albumEl) {
        groupShown = true; groupAt = 0;
        albumEl.classList.remove('hide');
        paintAlbum();
      }
      syncWallBase(); paintLock(); refreshWallView();
      return;
    }
    syncWallBase(); paintLock(); refreshWallView();
  }
  function initQuota() {
    quota = (window.AccessKit && window.AccessKit.status()) || quota;
    if (!quota) { groupShown = true; paintAlbum(); return; }
    ensureLockEl();
    syncWallBase();
    if (isUnlimited()) {
      groupShown = true; groupAt = 0;
      albumEl.classList.remove('hide');
      paintAlbum(); paintLock(); refreshWallView();
      return;
    }
    const rem = quota.remaining ? quota.remaining.photos : 0;
    if (rem > 0) {
      /* 第一组也算在 5 组里：先记账，再翻牌 */
      const idxs = groupIndices(0);
      const startLabel = ((quota.used && quota.used.photos) || 0) + 1;
      window.AccessKit.use('photos', { group: startLabel, photos: idxs, path: location.pathname }).then(function (res) {
        quota = window.AccessKit.status() || quota;
        if (res.allowed) {
          groupAt = 0; groupShown = true;
          recordShown(idxs);
          albumEl.classList.remove('hide');
          paintAlbum(); paintLock(); refreshWallView();
        } else {
          groupShown = false;
          paintLock();
          if (res.error === 'rate_limited' && window.Site) window.Site.toast(res.message || '翻得有点快，歇一会儿再继续。');
        }
      });
    } else {
      groupShown = false;
      paintLock();
      if (photoView === 'wall') refreshWallView();
    }
  }
  function startQuota() {
    if (window.AccessKit && window.AccessKit.ready) {
      quotaManaged = true;
      if (albumEl) albumEl.innerHTML = '<p class="ga-credit">正在翻今天的钥匙…</p>';
      window.AccessKit.ready.then(function (st) {
        quota = st || window.AccessKit.status();
        window.AccessKit.onChange(onAccessChange);
        initQuota();
      });
    } else {
      /* 没带上 access.js 时退回旧行为：全部可看（保证页面不坏） */
      quotaManaged = false;
      groupShown = true;
      wallBase = allPhotos.slice();
      paintAlbum();
    }
  }
  function navigateTo(gi) {
    if (navBusy) return;
    const groups = photoGroups();
    gi = ((gi % groups) + groups) % groups;
    if (!quotaManaged) { groupAt = gi; paintAlbum(); return; }
    const st = (window.AccessKit && window.AccessKit.status()) || quota;
    const idxs = groupIndices(gi);
    const key = groupKeyFor(idxs);
    const seen = !!(st && st.seen && st.seen.photoGroups && st.seen.photoGroups.indexOf(key) >= 0);
    if (seen) {
      groupAt = gi; groupShown = true;
      recordShown(idxs);
      paintAlbum(); paintLock(); refreshWallView();
      return;
    }
    const rem = st && st.remaining ? st.remaining.photos : 0;
    if (!isUnlimited() && (rem === null || rem <= 0 || rem === undefined)) {
      const deniedLabel = (st && st.used ? (st.used.photos || 0) : 0) + 1;
      if (window.AccessKit.reportDenied) {
        window.AccessKit.reportDenied('photo_group', { group: deniedLabel, photos: idxs, count: idxs.length });
      }
      openPhotosGate();
      return;
    }
    navBusy = true;
    const labelGroup = (st && st.used ? (st.used.photos || 0) : 0) + 1;
    window.AccessKit.use('photos', { group: labelGroup, photos: idxs, groupKey: key, path: location.pathname }).then(function (res) {
      navBusy = false;
      quota = window.AccessKit.status() || quota;
      if (res.allowed) {
        groupAt = gi; groupShown = true;
        recordShown(idxs);
        albumEl.classList.remove('hide');
        paintAlbum(); paintLock(); refreshWallView();
      } else if (res.error === 'limit') {
        paintLock();
        openPhotosGate();
      } else if (res.error === 'rate_limited') {
        if (window.Site) window.Site.toast(res.message || '翻得有点快，歇一会儿再继续。');
      } else if (window.Site) {
        window.Site.toast(res.message || '门轴响了一下，稍后再翻。');
      }
    });
  }
  function requestLightbox(i, list) {
    const p = list && list[i];
    const realIdx = p ? allPhotos.indexOf(p) : i;
    const photoId = pad(realIdx + 1);
    if (!quotaManaged || !window.AccessKit) { openLightbox(i, list); return; }
    if (!window.AccessKit.canZoom()) {
      /* 还没借到放大钥匙：记一笔「想放大被门拦住」，直接开借钥帖，不去撞 403。 */
      if (window.AccessKit.reportDenied) {
        window.AccessKit.reportDenied('photo_zoom', { photoId: photoId, group: '' });
      }
      window.AccessKit.openRequest({ gate: 'zoom', mode: 'photos', wants: ['zoom'] });
      return;
    }
    window.AccessKit.use('zoom', { photoId: photoId, path: location.pathname }).then(function (res) {
      quota = window.AccessKit.status() || quota;
      if (res.allowed) {
        if (isUnlimited()) { openLightbox(i, list); return; }
        /* 普通 / 只借到 zoom 的访客：大图里也只翻今天已经翻到的照片（相册当前组，或照片墙上的那些），
           不在大图里绕过 5 组额度。 */
        let limList = list || [];
        if (photoView === 'album') limList = groupIndices(groupAt).map(function (k) { return allPhotos[k]; }).filter(Boolean);
        else limList = wallPhotos && wallPhotos.length ? wallPhotos : limList;
        let at = limList.indexOf(p);
        if (at < 0) at = 0;
        openLightbox(at, limList);
        return;
      }
      if (res.error === 'zoom_locked') {
        window.AccessKit.openRequest({ gate: 'zoom', mode: 'photos', wants: ['zoom'] });
      } else if (res.error === 'rate_limited') {
        if (window.Site) window.Site.toast(res.message || '翻得有点快，歇一会儿再继续。');
      } else if (window.Site) {
        window.Site.toast(res.message || '门轴响了一下，稍后再试。');
      }
    });
  }

  function buildLightbox() {
    if (lightbox) return;
    lightbox = document.createElement('div');
    lightbox.className = 'lightbox';
    lightbox.setAttribute('role', 'dialog');
    lightbox.setAttribute('aria-modal', 'true');
    lightbox.setAttribute('aria-label', '照片大图');
    lightbox.innerHTML =
      '<button class="lb-close" type="button" aria-label="关闭">✕</button>' +
      '<button class="lb-nav prev" type="button" aria-label="上一张">←</button>' +
      '<figure><img alt="" /><figcaption></figcaption></figure>' +
      '<button class="lb-nav next" type="button" aria-label="下一张">→</button>';
    document.body.appendChild(lightbox);
    lbImg = lightbox.querySelector('img');
    lbCap = lightbox.querySelector('figcaption');
    lightbox.querySelector('.lb-close').addEventListener('click', closeLightbox);
    lightbox.querySelector('.lb-nav.prev').addEventListener('click', function (e) { e.stopPropagation(); stepLightbox(-1); });
    lightbox.querySelector('.lb-nav.next').addEventListener('click', function (e) { e.stopPropagation(); stepLightbox(1); });
    lightbox.addEventListener('click', function (e) { if (e.target === lightbox) closeLightbox(); });
  }
  function openLightbox(i, list) {
    if (!PHOTOS.length) return;
    buildLightbox();
    lbList = list || PHOTOS;
    lbAt = ((i % lbList.length) + lbList.length) % lbList.length;
    lbImg.src = lbList[lbAt].src;
    lbImg.alt = '照片 NO.' + pad(lbAt + 1);
    lbCap.textContent = '照片 NO.' + pad(lbAt + 1) + ' / 共 ' + lbList.length + ' 张';
    lightbox.classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove('on');
    document.body.style.overflow = '';
  }
  function stepLightbox(d) {
    if (!lbList.length) return;
    lbAt = (lbAt + d + lbList.length) % lbList.length;
    lbImg.src = lbList[lbAt].src;
    lbImg.alt = '照片 NO.' + pad(lbAt + 1);
    lbCap.textContent = '照片 NO.' + pad(lbAt + 1) + ' / 共 ' + lbList.length + ' 张';
  }

  function shufflePhotos() {
    deck = shuffle(allPhotos.map(function (_, i) { return i; }));
    groupAt = 0;
  }
  function photoGroups() { return Math.max(1, Math.ceil(deck.length / 3)); }

  function paintAlbum() {
    if (!albumEl) return;
    if (!deck.length) { albumEl.innerHTML = '<p class="ga-credit">照片还没放上来。</p>'; return; }
    const n = deck.length;
    const picks = [0, 1, 2].map(function (o) {
      const di = (groupAt * 3 + o) % n;
      const i = deck[di];
      return { i: i, di: di, p: allPhotos[i] };
    }).filter(function (x) { return x.p; });
    const layouts = ['big', 'strip', 'hero', 'offset', 'film'];
    const layout = layouts[Math.floor(Math.random() * layouts.length)];
    albumEl.innerHTML = '<div class="album-spread" data-layout="' + layout + '">' + picks.map(function (x, k) {
      return '<button type="button" class="al' + (k === 0 ? ' big' : '') + '" data-i="' + x.i + '" aria-label="看大图：照片 NO.' + pad(x.i + 1) + '">' +
        '<img src="' + x.p.src + '" alt="照片 NO.' + pad(x.i + 1) + '" loading="lazy" decoding="async" />' +
        '<span>NO.' + pad(x.i + 1) + '</span></button>';
    }).join('') + '</div>' +
      '<div class="album-bar">' +
        '<button type="button" class="g-btn" id="albumPrev">← 上一组</button>' +
        '<span id="albumCount">第 ' + (groupAt + 1) + ' 组 / 共 ' + photoGroups() + ' 组</span>' +
        '<button type="button" class="g-btn" id="albumShuffle">随机一组</button>' +
        '<button type="button" class="g-btn" id="albumNext">下一组 →</button>' +
      '</div>';
    Array.prototype.forEach.call(albumEl.querySelectorAll('.al'), function (b) {
      b.addEventListener('click', function () {
        const idx = parseInt(b.getAttribute('data-i'), 10);
        const hit = picks.find(function (x) { return x.i === idx; }) || picks[0];
        // 在大图里可以按整副相册的顺序一张张翻（需要 zoom 钥匙；由 requestLightbox 把关）
        requestLightbox(hit.di, deck.map(function (k) { return allPhotos[k]; }));
      });
    });
    const pv = albumEl.querySelector('#albumPrev');
    const nx = albumEl.querySelector('#albumNext');
    const sh = albumEl.querySelector('#albumShuffle');
    if (pv) pv.addEventListener('click', function () { navigateTo(groupAt - 1); });
    if (nx) nx.addEventListener('click', function () { navigateTo(groupAt + 1); });
    if (sh) sh.addEventListener('click', function () {
      const before = groupAt;
      let tries = 0, gi = before;
      do { gi = Math.floor(Math.random() * photoGroups()); tries++; } while (gi === before && tries++ < 8 && photoGroups() > 1);
      navigateTo(gi);
    });
  }

  function inBucket(p, c) {
    if (c === 'all') return true;
    const h = p.h || 0, s = p.s || 0;
    const range = { r: [345, 15], o: [15, 45], y: [45, 70], g: [70, 160], c: [160, 200], b: [200, 260], p: [260, 300], k: [300, 345] }[c];
    if (!range || s < 0.12) return false;
    const lo = range[0], hi = range[1];
    return lo > hi ? (h >= lo || h <= hi) : (h >= lo && h <= hi);
  }

  function addWallTiles() {
    if (!wall) return;
    const end = Math.min(wallPhotos.length, shown + CHUNK);
    for (let i = shown; i < end; i++) {
      const p = wallPhotos[i];
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'photo-tile has-img';
      d.innerHTML = '<img src="' + p.src + '" alt="照片 NO.' + pad(i + 1) + '" loading="lazy" decoding="async" /><span class="pt-cap">NO.' + pad(i + 1) + '</span>';
      (function (idx, list) { d.addEventListener('click', function () { requestLightbox(idx, list); }); })(i, wallPhotos);
      wall.appendChild(d);
    }
    shown = end;
    const more = $('morePhoto');
    if (more) more.hidden = shown >= wallPhotos.length;
    const wc = $('wallCount');
    if (wc) {
      if (quotaManaged && !isUnlimited()) {
        const filtered = wallPhotos.length !== wallBase.length;
        wc.textContent = filtered
          ? ('9804 张里，这个颜色今天有 ' + wallPhotos.length + ' 张')
          : ('9804 张里，今天可看 ' + wallBase.length + ' 张 · 先摆上 ' + shown + ' 张');
      } else {
        wc.textContent = wallPhotos.length + ' 张 · 先摆上 ' + shown + ' 张';
      }
    }
  }

  function paintWall() {
    if (!wall) return;
    wall.innerHTML = '';
    shown = 0;
    if (!wallPhotos.length) {
      const lockedEmpty = quotaManaged && !isUnlimited() && wallBase.length === 0;
      wall.innerHTML = lockedEmpty
        ? '<div class="atlas-wall-empty"><span class="atlas-wall-empty-seal" aria-hidden="true">' + KEY_SVG + '</span>' +
            '<p class="atlas-wall-empty-t">照片墙今天只摆你看过的照片。</p>' +
            '<p class="atlas-wall-empty-p">今天的份额已经翻完了，墙先空着。明天再来，或者向主人借一把钥匙，把 9804 张都敞开看。</p>' +
            '<button type="button" class="g-btn" id="wallKeyBtn">向主人借一把钥匙</button></div>'
        : '<p class="st-empty">这种颜色今天还没翻到。换一种看看，或者等明天再来。</p>';
      const wc = $('wallCount');
      if (wc) wc.textContent = lockedEmpty ? '9804 张里，今天可看 0 张' : '0 张 · 先摆上 0 张';
      const more = $('morePhoto');
      if (more) more.hidden = true;
      const wb = $('wallKeyBtn');
      if (wb) wb.addEventListener('click', openPhotosGate);
      return;
    }
    addWallTiles();
  }

  function buildPhotos() {
    if (!wall) return;
    if (!PHOTOS.length) {
      wall.innerHTML = '<p class="st-empty">照片还没放上来。先在墙上留了八个位置，等以后有了，再一张一张补进去。</p>';
      return;
    }
    // 结构：tabs → 相册（默认）→ 照片墙 → 颜色条 → 墙工具条
    tabsEl = document.createElement('div');
    tabsEl.className = 'wall-tabs';
    tabsEl.innerHTML =
      '<button type="button" class="wt on" data-v="album" aria-pressed="true">相册</button>' +
      '<button type="button" class="wt" data-v="wall" aria-pressed="false">照片墙</button>' +
      '<span class="wt-count">' + PHOTOS.length + ' 张 · 三张一组</span>';
    wall.parentNode.insertBefore(tabsEl, wall);

    albumEl = document.createElement('div');
    albumEl.className = 'album';
    tabsEl.parentNode.insertBefore(albumEl, wall);

    colorBarEl = document.createElement('div');
    colorBarEl.className = 'color-bar hide';
    colorBarEl.innerHTML = '<span>按颜色</span>' +
      [['all', '全部'], ['r', '红'], ['o', '橙'], ['y', '黄'], ['g', '绿'], ['c', '青'], ['b', '蓝'], ['p', '紫'], ['k', '粉']]
        .map(function (c) { return '<button type="button" class="cb' + (c[0] === 'all' ? ' on' : '') + '" data-c="' + c[0] + '">' + c[1] + '</button>'; }).join('');
    wall.parentNode.insertBefore(colorBarEl, wall);

    wallBarEl = document.createElement('div');
    wallBarEl.className = 'photo-bar hide';
    wallBarEl.innerHTML = '<span id="wallCount"></span><span><button type="button" class="g-btn" id="morePhoto" hidden>再多看几张</button> <button type="button" class="g-btn" id="randomPhoto">随便看一张</button></span>';
    wall.parentNode.insertBefore(wallBarEl, wall.nextSibling);

    wall.classList.add('hide');

    Array.prototype.forEach.call(colorBarEl.querySelectorAll('.cb'), function (b) {
      b.addEventListener('click', function () {
        Array.prototype.forEach.call(colorBarEl.querySelectorAll('.cb'), function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        const c = b.getAttribute('data-c');
        wallPhotos = c === 'all' ? wallBase.slice() : wallBase.filter(function (p) { return inBucket(p, c); });
        paintWall();
      });
    });
    const more = $('morePhoto');
    if (more) more.addEventListener('click', addWallTiles);
    const rp = $('randomPhoto');
    if (rp) rp.addEventListener('click', function () {
      if (!wallPhotos.length) return;
      requestLightbox(Math.floor(Math.random() * wallPhotos.length), wallPhotos);
    });

    Array.prototype.forEach.call(tabsEl.querySelectorAll('.wt'), function (t) {
      t.addEventListener('click', function () {
        photoView = t.getAttribute('data-v');
        Array.prototype.forEach.call(tabsEl.querySelectorAll('.wt'), function (x) {
          const on = x === t;
          x.classList.toggle('on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        const isAlbum = photoView === 'album';
        albumEl.classList.toggle('hide', !isAlbum);
        if (lockEl) lockEl.classList.toggle('hide', !isAlbum);
        wall.classList.toggle('hide', isAlbum);
        colorBarEl.classList.toggle('hide', isAlbum);
        wallBarEl.classList.toggle('hide', isAlbum);
        if (!isAlbum) {
          const cb = colorBarEl.querySelector('.cb.on');
          const c = cb ? cb.getAttribute('data-c') : 'all';
          wallPhotos = c === 'all' ? wallBase.slice() : wallBase.filter(function (p) { return inBucket(p, c); });
          paintWall();
        }
      });
    });

    shufflePhotos();
    /* 先不翻牌：由 startQuota() 等 AccessKit 拿到今天的额度后，再决定翻第一组还是上锁 */
  }

  /* ============================================================
     二、画作：108 幅，三幅一组，五种版式；点开看大图
     ============================================================ */
  const galleryEl = $('gallery');
  const gaUi = $('gaUi');
  let gaDeck = [], gaAt = 0, gaLayout = '', gaModal = null, gaView = [], gaViewAt = 0;

  function gaGroups() { return Math.max(1, Math.ceil(gaDeck.length / 3)); }
  function gaGroupWorks() {
    const out = [];
    for (let o = 0; o < 3; o++) {
      const di = (gaAt * 3 + o) % gaDeck.length;
      const g = GALLERY[gaDeck[di]];
      if (g) out.push({ g: g, gi: gaDeck[di] });
    }
    return out;
  }

  function gaCardHTML(x, k, layout) {
    const g = x.g;
    const titleEn = g.titleEn && g.titleEn.toLowerCase() !== String(g.title || '').toLowerCase() ? '<i>' + esc(g.titleEn) + '</i>' : '';
    return '<article class="ga-card' + (k === 0 ? ' ga-lead' : '') + '">' +
      '<button type="button" class="ga-art" data-gi="' + x.gi + '" aria-label="看大图：' + esc(g.title) + '">' +
        '<span class="ga-mat"><img src="' + esc(g.img) + '" alt="' + esc(g.title + '，' + (g.artist || '')) + '" loading="lazy" decoding="async" /></span>' +
        '<span class="ga-zoom" aria-hidden="true">看大图 ↗</span>' +
      '</button>' +
      '<div class="ga-cap">' +
        '<p class="ga-no">' + esc(g.id ? g.id.replace(/^g-/, 'G.').toUpperCase() : ('G.' + pad(x.gi + 1))) + ' <span>' + esc(g.year || '') + '</span></p>' +
        '<h3 class="ga-title">' + esc(g.title || '') + titleEn + '</h3>' +
        '<p class="ga-by">' + esc(g.artist || '') + (g.medium ? ' · ' + esc(g.medium) : '') + '</p>' +
        '<p class="ga-note">' + esc(g.note || '') + '</p>' +
      '</div>' +
    '</article>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  function paintGallery() {
    if (!galleryEl) return;
    if (!GALLERY.length) {
      galleryEl.innerHTML = '<p class="ga-credit">画作还在路上，过一会儿再来翻。</p>';
      return;
    }
    let layout = gaLayout;
    const opts = ['feature', 'trio', 'stagger', 'feature-right', 'wide'];
    let guard = 0;
    do { layout = opts[Math.floor(Math.random() * opts.length)]; } while (layout === gaLayout && guard++ < 6);
    gaLayout = layout;
    const works = gaGroupWorks();
    gaView = works;
    galleryEl.innerHTML = '<div class="ga-spread" data-layout="' + layout + '">' + works.map(function (x, k) { return gaCardHTML(x, k, layout); }).join('') + '</div>';
    Array.prototype.forEach.call(galleryEl.querySelectorAll('.ga-art'), function (b) {
      b.addEventListener('click', function () {
        const gi = parseInt(b.getAttribute('data-gi'), 10);
        openGa(gi);
      });
    });
    if (gaUi) {
      const c = gaUi.querySelector('#gaCount');
      if (c) c.textContent = '第 ' + (gaAt + 1) + ' 组 / 共 ' + gaGroups() + ' 组 · ' + GALLERY.length + ' 幅';
    }
  }

  function buildGalleryUI() {
    if (!gaUi) return;
    gaUi.innerHTML = '<div class="ga-bar">' +
      '<button type="button" class="g-btn" id="gaPrev">← 上一组</button>' +
      '<span id="gaCount"></span>' +
      '<button type="button" class="g-btn" id="gaShuffle">换一组</button>' +
      '<button type="button" class="g-btn" id="gaNext">下一组 →</button>' +
    '</div>';
    const prev = gaUi.querySelector('#gaPrev');
    const next = gaUi.querySelector('#gaNext');
    const sh = gaUi.querySelector('#gaShuffle');
    if (prev) prev.addEventListener('click', function () { gaAt = (gaAt - 1 + gaGroups()) % gaGroups(); paintGallery(); });
    if (next) next.addEventListener('click', function () { gaAt = (gaAt + 1) % gaGroups(); paintGallery(); });
    if (sh) sh.addEventListener('click', function () {
      const old = gaAt;
      if (gaGroups() > 1) {
        let guard = 0;
        do { gaAt = Math.floor(Math.random() * gaGroups()); } while (gaAt === old && guard++ < 10);
      }
      paintGallery();
    });
  }

  /* ---------- 画作大图弹层 ---------- */
  function buildGaModal() {
    if (gaModal) return;
    gaModal = document.createElement('div');
    gaModal.className = 'ga-modal';
    gaModal.setAttribute('role', 'dialog');
    gaModal.setAttribute('aria-modal', 'true');
    gaModal.setAttribute('aria-label', '画作大图与介绍');
    gaModal.innerHTML =
      '<button type="button" class="ga-x" aria-label="关闭">✕</button>' +
      '<button type="button" class="ga-arrow prev" aria-label="上一幅">←</button>' +
      '<figure class="ga-fig">' +
        '<div class="ga-big"><img alt="" /></div>' +
        '<figcaption>' +
          '<p class="ga-m-no"></p>' +
          '<h3 class="ga-m-title"></h3>' +
          '<p class="ga-m-by"></p>' +
          '<p class="ga-m-note"></p>' +
          '<p class="ga-m-src"><span class="ga-m-credit"></span> <a target="_blank" rel="noopener" href="#">去美术馆原页看细节 →</a></p>' +
        '</figcaption>' +
      '</figure>' +
      '<button type="button" class="ga-arrow next" aria-label="下一幅">→</button>';
    document.body.appendChild(gaModal);
    gaModal.querySelector('.ga-x').addEventListener('click', closeGa);
    gaModal.querySelector('.prev').addEventListener('click', function (e) { e.stopPropagation(); stepGa(-1); });
    gaModal.querySelector('.next').addEventListener('click', function (e) { e.stopPropagation(); stepGa(1); });
    gaModal.addEventListener('click', function (e) { if (e.target === gaModal || e.target.classList.contains('ga-big')) closeGa(); });
  }

  // 大图按当前组顺序在「所有作品」里走：上一幅/下一幅=在当前组三幅中切换。也可以跨组。
  function gaOpenList() {
    const works = gaGroupWorks();
    return works;
  }
  function openGa(gi) {
    buildGaModal();
    const works = gaOpenList();
    let at = works.findIndex(function (x) { return x.gi === gi; });
    if (at < 0) at = 0;
    gaView = works;
    gaViewAt = at;
    paintGaModal();
    gaModal.classList.add('on');
    document.body.style.overflow = 'hidden';
  }
  function paintGaModal() {
    const x = gaView[gaViewAt];
    if (!x) return;
    const g = x.g;
    const q = function (s) { return gaModal.querySelector(s); };
    const img = q('.ga-big img');
    img.src = g.img;
    img.alt = g.title + '，' + (g.artist || '');
    q('.ga-m-no').textContent = (g.id ? g.id.replace(/^g-/, 'G.').toUpperCase() : '') + (g.year ? ' · ' + g.year : '');
    q('.ga-m-title').textContent = g.title || '';
    q('.ga-m-by').textContent = [g.artist, g.artistEn && g.artistEn !== g.artist ? '' : '', g.medium].filter(Boolean).join(' · ');
    q('.ga-m-note').textContent = g.note || '';
    q('.ga-m-credit').textContent = (g.credit || 'Cleveland Museum of Art') + ' · CC0';
    const a = q('.ga-m-src a');
    if (a) a.href = g.source || 'https://www.clevelandart.org/art/collection';
  }
  function stepGa(d) {
    if (!gaView.length) return;
    gaViewAt = (gaViewAt + d + gaView.length) % gaView.length;
    paintGaModal();
  }
  function closeGa() {
    if (!gaModal) return;
    gaModal.classList.remove('on');
    document.body.style.overflow = '';
  }

  /* ============================================================
     启动
     ============================================================ */
  buildPhotos();
  startQuota();
  buildGalleryUI();
  if (GALLERY.length) {
    gaDeck = shuffle(GALLERY.map(function (_, i) { return i; }));
    gaAt = 0;
    paintGallery();
  } else if (galleryEl) {
    paintGallery();
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (gaModal && gaModal.classList.contains('on')) { closeGa(); return; }
      if (lightbox && lightbox.classList.contains('on')) { closeLightbox(); return; }
    }
    if (gaModal && gaModal.classList.contains('on')) {
      if (e.key === 'ArrowLeft') stepGa(-1);
      if (e.key === 'ArrowRight') stepGa(1);
      return;
    }
    if (lightbox && lightbox.classList.contains('on')) {
      if (e.key === 'ArrowLeft') stepLightbox(-1);
      if (e.key === 'ArrowRight') stepLightbox(1);
    }
  });

  window.Atlas = {
    photoCount: function () { return PHOTOS.length; },
    galleryCount: function () { return GALLERY.length; },
    group: function () { return { at: gaAt, total: gaGroups() }; },
    photoView: function () { return photoView; },
    openGa: function (gi) { openGa(gi); },
    quota: function () { return quota; },
    wallCount: function () { return wallBase.length; },
    lockVisible: function () { return !!(lockEl && !lockEl.hidden); }
  };
})();
