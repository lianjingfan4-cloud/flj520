/* ============================================================
   card-guests.js — 第四轮：给散作 / 试玩场 / 项目 / 创意四页的每张卡
   注入一位右侧「小客人」蒙影（数据在 card-guests-data.js）。
   ------------------------------------------------------------
   · 不接点击：span.cg-figure + img.card-guest 都 pointer-events:none，
     且插在卡片内容末尾、z-index:0，文字/链接/按钮全在其上。
   · 样式全在 css/card-guests.css；图来自 assets/guests/guest-NN.webp。
   · lab / projects 是 JS 重绘的，用 MutationObserver 在每次重绘后补注入；
     其它两页静态一次性注入。可重复运行（有 .cg-figure 就跳过）。
   ============================================================ */
(function () {
  'use strict';
  var D = window.CARD_GUESTS;
  if (!D || !D.cast || !D.base) return;
  var BASE = D.base;
  var has = Object.prototype.hasOwnProperty;

  function makeFigure(gid) {
    var c = D.cast[gid] || {};
    var fig = document.createElement('span');
    fig.className = 'cg-figure';
    fig.setAttribute('aria-hidden', 'true');
    var img = document.createElement('img');
    img.className = 'card-guest';
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.draggable = false;
    img.setAttribute('aria-hidden', 'true');
    img.setAttribute('data-guest', gid);
    if (c.w) img.width = c.w;
    if (c.h) img.height = c.h;
    img.src = BASE + gid + '.webp';
    fig.appendChild(img);
    return fig;
  }

  function inject(host, gid) {
    if (!host || !gid || !has.call(D.cast, gid)) return false;
    if (host.querySelector(':scope > .cg-figure')) return false;
    host.classList.add('cg-host');
    host.setAttribute('data-cg-guest', gid);
    host.appendChild(makeFigure(gid));
    return true;
  }

  /* ---- 静态页：more（按 DOM 序），ideas（按 data-idea） ---- */
  function paintMore() {
    if (!D.more || !D.more.length) return;
    var cards = document.querySelectorAll('.more-wk, .more-off');
    for (var i = 0; i < cards.length; i++) inject(cards[i], D.more[i]);
  }
  function paintIdeas() {
    if (!D.ideas) return;
    var cards = document.querySelectorAll('details.idea');
    for (var i = 0; i < cards.length; i++) {
      var k = cards[i].getAttribute('data-idea');
      inject(cards[i].querySelector('.idea-sum'), D.ideas[k]);
    }
  }

  /* ---- 动态页：lab（#labHome 里 .lab-card） ---- */
  function paintLab() {
    if (!D.lab) return;
    var cards = document.querySelectorAll('#labHome .lab-card');
    for (var i = 0; i < cards.length; i++) {
      var id = (cards[i].getAttribute('href') || '').replace(/^#/, '');
      inject(cards[i], D.lab[id]);
    }
  }
  /* ---- 动态页：projects（#pjStage 里 .pj-card > a.pj-local） ---- */
  function paintProjects() {
    if (!D.projects) return;
    var cards = document.querySelectorAll('#pjStage .pj-card');
    for (var i = 0; i < cards.length; i++) {
      var id = cards[i].getAttribute('data-project');
      inject(cards[i].querySelector('.pj-local'), D.projects[id]);
    }
  }

  function paintAll() { paintMore(); paintIdeas(); paintLab(); paintProjects(); }

  /* 防抖：动态容器一次 innerHTML 重绘只补一轮 */
  var queued = 0;
  function schedule() {
    if (queued) return;
    queued = window.requestAnimationFrame(function () {
      queued = 0;
      paintLab();
      paintProjects();
    });
  }

  function observe() {
    var targets = [document.getElementById('labHome'), document.getElementById('pjStage')];
    var supported = typeof MutationObserver !== 'undefined';
    if (!supported) return;
    var mo = new MutationObserver(schedule);
    targets.forEach(function (el) {
      if (el) mo.observe(el, { childList: true, subtree: false });
    });
  }

  function boot() {
    paintAll();
    observe();
    /* 文案声部/语言切换：tree-r3 会整块重绘，observer 已能补；这里再加一层保险 */
    document.addEventListener('langchange', function () { window.setTimeout(paintAll, 80); window.setTimeout(paintAll, 320); });
    window.addEventListener('hashchange', function () { window.setTimeout(paintAll, 80); window.setTimeout(paintAll, 260); });
    /* 图片加载失败时不留空层（不显示 broken） */
    document.addEventListener('error', function (e) {
      var t = e.target;
      if (t && t.classList && t.classList.contains('card-guest')) {
        var fig = t.closest ? t.closest('.cg-figure') : null;
        if (fig && fig.parentNode) fig.parentNode.removeChild(fig);
      }
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
