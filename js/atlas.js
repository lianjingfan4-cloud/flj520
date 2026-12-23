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
        // 在大图里可以按整副相册的顺序一张张翻（9804 张，共 9804 张）
        openLightbox(hit.di, deck.map(function (k) { return allPhotos[k]; }));
      });
    });
    const pv = albumEl.querySelector('#albumPrev');
    const nx = albumEl.querySelector('#albumNext');
    const sh = albumEl.querySelector('#albumShuffle');
    if (pv) pv.addEventListener('click', function () { groupAt = (groupAt - 1 + photoGroups()) % photoGroups(); paintAlbum(); });
    if (nx) nx.addEventListener('click', function () { groupAt = (groupAt + 1) % photoGroups(); paintAlbum(); });
    if (sh) sh.addEventListener('click', function () {
      const before = groupAt;
      let tries = 0;
      do { groupAt = Math.floor(Math.random() * photoGroups()); tries++; } while (groupAt === before && tries++ < 8 && photoGroups() > 1);
      paintAlbum();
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
      (function (idx, list) { d.addEventListener('click', function () { openLightbox(idx, list); }); })(i, wallPhotos);
      wall.appendChild(d);
    }
    shown = end;
    const more = $('morePhoto');
    if (more) more.hidden = shown >= wallPhotos.length;
    const wc = $('wallCount');
    if (wc) wc.textContent = wallPhotos.length + ' 张 · 先摆上 ' + shown + ' 张';
  }

  function paintWall() {
    if (!wall) return;
    wall.innerHTML = '';
    shown = 0;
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
        wallPhotos = allPhotos.filter(function (p) { return inBucket(p, b.getAttribute('data-c')); });
        paintWall();
      });
    });
    const more = $('morePhoto');
    if (more) more.addEventListener('click', addWallTiles);
    const rp = $('randomPhoto');
    if (rp) rp.addEventListener('click', function () { openLightbox(Math.floor(Math.random() * wallPhotos.length), wallPhotos); });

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
        wall.classList.toggle('hide', isAlbum);
        colorBarEl.classList.toggle('hide', isAlbum);
        wallBarEl.classList.toggle('hide', isAlbum);
        if (!isAlbum && !shown) paintWall();
      });
    });

    shufflePhotos();
    paintAlbum();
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
    openGa: function (gi) { openGa(gi); }
  };
})();
