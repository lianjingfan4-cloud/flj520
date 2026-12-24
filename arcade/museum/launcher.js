/* ============================================================
   迷你游戏博物馆 · 启动器逻辑 launcher.js
   依赖：games-data.js (window.MG_GAMES) 与 shared/common.js (window.MG)
   功能：分类 / 搜索 / 标签 / 难度筛选、排序、最高分展示、深色浅色切换。
   ============================================================ */
(function () {
  'use strict';

  var GAMES = Array.isArray(window.MG_GAMES) ? window.MG_GAMES.slice() : [];
  var MGx = window.MG;

  var CAT_LABEL = {
    arcade: '街机', puzzle: '益智', board: '棋牌', strategy: '策略',
    casual: '休闲', sim: '模拟', text: '文字', music: '音乐'
  };
  var DIFF_LABEL = { easy: '简单', medium: '中等', hard: '困难' };
  var DIFF_ORDER = { easy: 0, medium: 1, hard: 2 };

  var state = {
    cat: 'all',
    diff: 'all',
    tag: 'all',
    q: '',
    sort: 'default'
  };

  var $ = function (id) { return document.getElementById(id); };
  var grid = $('laGrid');

  function bestOf(id) {
    try { return MGx ? (MGx.store.get('mg.best.' + id, 0) || 0) : 0; } catch (e) { return 0; }
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- 分类按钮 ---------- */
  function buildCats() {
    var counts = { all: GAMES.length };
    GAMES.forEach(function (g) { counts[g.cat] = (counts[g.cat] || 0) + 1; });
    var order = ['all', 'arcade', 'puzzle', 'board', 'strategy', 'casual', 'sim', 'text', 'music'];
    var box = $('laCats');
    box.innerHTML = order
      .filter(function (c) { return c === 'all' || counts[c]; })
      .map(function (c) {
        var label = c === 'all' ? '全部' : (CAT_LABEL[c] || c);
        return '<button class="la-cat' + (c === state.cat ? ' active' : '') + '" data-cat="' + c + '" role="tab">' +
          esc(label) + '<span class="n">' + (counts[c] || 0) + '</span></button>';
      }).join('');
    box.querySelectorAll('.la-cat').forEach(function (b) {
      b.addEventListener('click', function () {
        state.cat = b.getAttribute('data-cat');
        box.querySelectorAll('.la-cat').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        render();
      });
    });
  }

  /* ---------- 标签下拉 ---------- */
  function buildTags() {
    var set = {};
    GAMES.forEach(function (g) { (g.tags || []).forEach(function (t) { set[t] = 1; }); });
    var sel = $('laTag');
    Object.keys(set).sort().forEach(function (t) {
      var o = document.createElement('option');
      o.value = t; o.textContent = t;
      sel.appendChild(o);
    });
  }

  /* ---------- 筛选 + 渲染 ---------- */
  function filtered() {
    var q = state.q.trim().toLowerCase();
    var list = GAMES.filter(function (g) {
      if (state.cat !== 'all' && g.cat !== state.cat) return false;
      if (state.diff !== 'all' && g.diff !== state.diff) return false;
      if (state.tag !== 'all' && (g.tags || []).indexOf(state.tag) < 0) return false;
      if (q) {
        var hay = (g.title + ' ' + g.id + ' ' + (g.desc || '') + ' ' + (g.tags || []).join(' ') + ' ' +
          (CAT_LABEL[g.cat] || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    if (state.sort === 'name') {
      list.sort(function (a, b) { return a.title.localeCompare(b.title, 'zh'); });
    } else if (state.sort === 'diff') {
      list.sort(function (a, b) { return (DIFF_ORDER[a.diff] - DIFF_ORDER[b.diff]) || a.title.localeCompare(b.title, 'zh'); });
    } else if (state.sort === 'best') {
      list.sort(function (a, b) { return bestOf(b.id) - bestOf(a.id); });
    }
    return list;
  }

  function card(g) {
    var best = bestOf(g.id);
    var a = document.createElement('a');
    a.className = 'la-card';
    a.href = 'games/' + g.id + '/index.html';
    a.setAttribute('aria-label', g.title + '（' + (DIFF_LABEL[g.diff] || g.diff) + '）');
    a.innerHTML =
      '<div class="la-cover"><span class="la-emoji">' + (g.emoji || '🎮') + '</span></div>' +
      '<div class="la-badges">' +
        '<span class="la-badge">' + esc(CAT_LABEL[g.cat] || g.cat) + '</span>' +
        '<span class="la-badge ' + g.diff + '">' + esc(DIFF_LABEL[g.diff] || g.diff) + '</span>' +
      '</div>' +
      '<div class="la-body">' +
        '<div class="la-title-row"><span class="la-name">' + esc(g.title) + '</span>' +
          '<span class="la-best">最高 <b>' + best + '</b></span></div>' +
        '<p class="la-desc">' + esc(g.desc || '') + '</p>' +
        '<div class="la-tags">' + (g.tags || []).map(function (t) {
          return '<span class="la-tag">' + esc(t) + '</span>';
        }).join('') + '</div>' +
      '</div>';
    return a;
  }

  function render() {
    var list = filtered();
    grid.innerHTML = '';
    list.forEach(function (g) { grid.appendChild(card(g)); });
    $('laShown').textContent = String(list.length);
    $('laCount').textContent = String(GAMES.length);
    $('laEmpty').hidden = list.length > 0;
  }

  /* ---------- 事件 ---------- */
  $('laSearch').addEventListener('input', function (e) {
    state.q = e.target.value || '';
    render();
  });
  $('laDiff').addEventListener('change', function (e) { state.diff = e.target.value; render(); });
  $('laTag').addEventListener('change', function (e) { state.tag = e.target.value; render(); });
  $('laSort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });

  $('laClearBest').addEventListener('click', function () {
    if (!window.confirm('确定要清除所有游戏的最高分吗？')) return;
    GAMES.forEach(function (g) { MGx.store.remove('mg.best.' + g.id); });
    render();
    if (MGx && MGx.toast) MGx.toast('已清除所有最高分');
  });

  var themeBtn = $('laTheme');
  themeBtn.addEventListener('click', function () { MGx.theme.toggle(); MGx.Sfx.click(); });

  var muteBtn = $('laMute');
  function syncMute() { muteBtn.textContent = MGx.Sfx.isMuted() ? '🔇' : '🔊'; }
  muteBtn.addEventListener('click', function () { MGx.Sfx.toggle(); syncMute(); });
  syncMute();

  /* 快捷键：/ 聚焦搜索 */
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== $('laSearch')) {
      e.preventDefault();
      $('laSearch').focus();
    }
  });

  /* ---------- 初始化 ---------- */
  buildCats();
  buildTags();
  render();
})();
