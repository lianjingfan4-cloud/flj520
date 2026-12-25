/* ============================================================
   tree-r3.js — 项目页的「一棵树」
   ------------------------------------------------------------
   根（全部 57）→ 十根枝（仓库）→ 五十七片叶（子项目）。
   · 读 window.PROJECT_GALLERY（js/projects.js，只读，不手改数据）。
   · 每片叶只有一个主链接：related.href（站内）；不再给每张卡挂 GitHub。
   · 十个源码仓库是私有的：枝头只写「源码私有」，不挂 404 链接。
   · 搜索跨整棵树；?q= 与 ?repo= 深链保留；改成 ?repo= 就只看那一枝。
   · 中文默认；切到 EN 时本页自己重绘（页面在 [data-no-i18n] 里）。
   ============================================================ */
(function () {
  'use strict';

  var G = window.PROJECT_GALLERY || { repos: [], projects: [] };
  var REPOS = (G.repos || []).slice().sort(function (a, b) {
    return String(a.num || '').localeCompare(String(b.num || ''));
  });
  var PROJECTS = (G.projects || []).slice();

  var heroEl = document.getElementById('pjHero');
  var treeEl = document.getElementById('pjTree');
  var stageEl = document.getElementById('pjStage');
  if (!heroEl || !treeEl || !stageEl) return;

  var Q = document.getElementById('pjQ');
  var clearBtn = document.getElementById('pjClear');
  var countEl = document.getElementById('pjCount');

  var en = function () { return document.documentElement.getAttribute('lang') === 'en'; };
  var T = function (zh, enText) { return en() ? enText : zh; };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
  var img = function (n) { return String(n == null ? 0 : n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };

  var BY_REPO = {};
  PROJECTS.forEach(function (p) { (BY_REPO[p.repo] = BY_REPO[p.repo] || []).push(p); });
  var REPO_BY_ID = {};
  REPOS.forEach(function (r) { REPO_BY_ID[r.id] = r; });

  var TOTAL_FILES = REPOS.reduce(function (a, r) { return a + (r.files || 0); }, 0);
  var TOTAL_MB = Math.round(REPOS.reduce(function (a, r) { return a + (r.sizeMB || 0); }, 0) * 10) / 10;
  var UPDATED = String(G.generatedAt || '').replace(/-/g, '.').slice(0, 7);
  var PLAYABLE = PROJECTS.filter(function (p) { return p.related && p.related.href; }).length;
  var LAB = PROJECTS.filter(function (p) { return p.related && /^lab\.html#/.test(p.related.href); }).length;
  var STANDALONE = PLAYABLE - LAB;
  var GALLERY_URL = (G.gallery && G.gallery.url) || 'https://lianjingfan4-cloud.github.io/project-gallery/';

  var state = { q: '', cat: 'all' };

  var SUGG = {
    zh: ['黑洞', '狼人杀', '辞典', '钢琴', '盲盒', 'Abaqus'],
    en: ['blackhole', 'werewolf', 'archive', 'piano', 'blindbox', 'Abaqus']
  };

  /* ---------------- 文本小工具 ---------------- */
  function zhName(r) { return r.cn || r.name || r.id; }
  function enName(r) { return r.name || r.cn || r.id; }
  function primaryName(r) { return en() ? enName(r) : zhName(r); }
  function secondaryName(r) { return en() ? zhName(r) : enName(r); }

  /* ---------------- 页首（JS 渲染，跟数据走） ---------------- */
  function heroHTML() {
    var isEn = en();
    var lede;
    if (isEn) {
      lede = 'Ten themed repositories and ' + PROJECTS.length + ' numbered sub-projects — ' +
        img(TOTAL_FILES) + ' files, ' + TOTAL_MB + ' MB in all. Within: a chatroom that learns to talk like someone, ' +
        'a museum of 51 little games, a geodesic ray-tracer around a black hole, and fifty-nine volumes of a county’s non-event dictionary. ' +
        'All ' + PROJECTS.length + ' may be opened right here: ' + STANDALONE + ' are standalone pages, games or replays, and ' +
        LAB + ' are hands-on experiments in the Project Lab. Ten branches stand at the left; choose one, and its fruits alone remain at the right.';
    } else {
      lede = '十个主题仓库、' + PROJECTS.length + ' 个子项目，合起来 ' + img(TOTAL_FILES) + ' 个文件、' + TOTAL_MB + ' MB。' +
        '里头有会学人说话的聊天室，有装着 51 款小游戏的博物馆，也有绕着黑洞做的测地线光追，以及 59 卷《县域非事件辞典》。' +
        PROJECTS.length + ' 件都能当场打开：' + STANDALONE + ' 件是独立的网页、游戏或回放，' + LAB + ' 件是试玩场里的动手实验。' +
        '左边是十根枝，点一根，右边就只留下它结的果。';
    }
    var note = isEn
      ? '<span class="pj-note-tag">' + T('注', 'NOTE') + '</span><span>The ten source repositories are private and their source is not public for now, so they are not linked here. All ' + PROJECTS.length + ' projects may be opened inside this site without an account. There is also a <a class="pj-gallery-link" href="' + esc(GALLERY_URL) + '" target="_blank" rel="noopener">public project archive ↗</a> to wander.</span>'
      : '<span class="pj-note-tag">' + T('注', 'NOTE') + '</span><span>十个源码仓库眼下还是私有的，源码未公开，这儿就不逐一挂链接了。站内的 ' + PROJECTS.length + ' 件都能直接打开，不用账号。另有一份<a class="pj-gallery-link" href="' + esc(GALLERY_URL) + '" target="_blank" rel="noopener">公开的项目总站 ↗</a>，可以逛逛目录。</span>';

    var stats =
      '<div class="pj-stat tr-meta-item"><b>' + REPOS.length + '</b><span>' + T('主题仓库', 'repositories') + '</span></div>' +
      '<div class="pj-stat tr-meta-item"><b>' + PROJECTS.length + '</b><span>' + T('子项目', 'sub-projects') + '</span></div>' +
      '<div class="pj-stat tr-meta-item"><b>' + PLAYABLE + '</b><span>' + T('都能当场体验', 'playable in-site') + '</span></div>' +
      '<div class="pj-stat tr-meta-item"><b>' + img(TOTAL_FILES) + '</b><span>' + T('文件', 'files') + '</span></div>' +
      '<div class="pj-stat tr-meta-item"><b>' + TOTAL_MB + '</b><span>MB</span></div>';

    return '<section class="tr-hero tr-hero--js" aria-labelledby="pjTitle">' +
      '<p class="tr-kicker">' + esc(T('项目 · PROJECT ARCHIVE', 'PROJECT ARCHIVE')) + '<span class="up">' + esc(UPDATED) + '</span></p>' +
      '<div class="tr-hero-grid">' +
        '<div class="tr-hero-main">' +
          '<h1 id="pjTitle">' + T('做出来的东西，<br /><em>一件一件，都在这儿。</em>', 'Things I made,<br /><em>one by one, all here.</em>') + '</h1>' +
          '<p class="tr-lede">' + lede + '</p>' +
        '</div>' +
        '<aside class="tr-hero-side" aria-hidden="true">' +
          '<div class="tr-side-big">' + PROJECTS.length + '</div>' +
          '<div class="tr-side-cap">' + T('件 · 都能打开', 'PROJECTS · ALL OPEN') + '</div>' +
          '<div class="tr-side-rule"></div>' +
          '<div class="tr-side-sub">' + T('十根枝<br />五十七叶', 'TEN BRANCHES<br />FIFTY-SEVEN LEAVES') + '</div>' +
        '</aside>' +
      '</div>' +
      '<div class="tr-meta">' + stats + '</div>' +
      '<p class="pj-note">' + note + '</p>' +
    '</section>';
  }

  /* ---------------- 左边的树 ---------------- */
  function treeHTML() {
    var rows = REPOS.map(function (r) {
      return '<li><button type="button" class="pj-toc-row tr-tree-row" data-repo="' + esc(r.id) + '" aria-pressed="false" aria-controls="pjStage">' +
        '<span class="tr-tree-no">' + esc(r.num) + '</span>' +
        '<span class="tr-tree-name"><b>' + esc(primaryName(r)) + '</b><em>' + esc(secondaryName(r)) + '</em></span>' +
        '<span class="tr-tree-cnt">' + esc(r.projectCount) + '</span>' +
      '</button></li>';
    }).join('');

    var root = '<button type="button" class="tr-tree-root" id="pjBack" data-repo="all" aria-pressed="true" aria-controls="pjStage">' +
      '<span class="tr-rootmark" aria-hidden="true"></span>' +
      '<span class="tr-tree-root-main"><b>' + T('全部 ' + PROJECTS.length + ' 件', 'All ' + PROJECTS.length) + '</b><em>' + T('根 · 整棵树', 'root · whole tree') + '</em></span>' +
      '<span class="tr-tree-root-cnt">' + PROJECTS.length + '</span>' +
    '</button>';

    return '<div class="tr-rootbar">' +
        '<span class="tr-rootdot" aria-hidden="true"></span>' +
        '<span class="tr-rootname">' + T('根 · 项目', 'ROOT · PROJECTS') + '</span>' +
        '<span class="tr-rootrule" aria-hidden="true"></span>' +
        '<span class="tr-rootmeta">' + T(REPOS.length + ' 枝 · ' + PROJECTS.length + ' 叶', REPOS.length + ' branches · ' + PROJECTS.length + ' leaves') + '</span>' +
      '</div>' +
      '<div class="pj-tree-head">' +
        '<p class="pj-tree-kicker">' + T('十根枝 · THE BRANCHES', 'THE TEN BRANCHES') + '</p>' +
        '<p class="pj-tree-hint">' + T('点一根枝，右边就只留下它结的果；想回到全部，就点最上面的根。', 'Pick a branch: its fruits alone remain at the right. The root above returns to all.') + ' <kbd>↑</kbd><kbd>↓</kbd> ' + T('选枝', 'move') + ' · <kbd>Enter</kbd> ' + T('打开', 'open') + '</p>' +
      '</div>' +
      '<div class="pj-tree-strip">' +
        '<div id="pjBackbar">' + root + '</div>' +
        '<ul class="pj-tree-list" role="list">' + rows + '</ul>' +
      '</div>' +
      '<p class="pj-tree-foot">' + T('根 → 枝 → 叶 · 只有三层', 'ROOT → BRANCH → LEAF · ONLY THREE LEVELS') + '</p>';
  }

  /* ---------------- 叶子卡片 ---------------- */
  function cardHTML(p) {
    var rel = p.related || {};
    var href = rel.href || '#';
    var label = en() ? (rel.en || rel.zh || '') : (rel.zh || rel.en || '');
    var tags = (p.tags || []).map(function (t) { return '<span class="pj-tag">' + esc(t) + '</span>'; }).join('');
    var go = label
      ? '<span class="tr-leaf-go"><span class="tr-leaf-mark" aria-hidden="true">◆</span>' + esc(label) + ' <span aria-hidden="true">→</span></span>'
      : '<span class="tr-leaf-go">' + T('打开', 'Open') + ' <span aria-hidden="true">→</span></span>';
    return '<article class="pj-card" data-project="' + esc(p.id) + '" data-n="' + esc(p.n) + '" data-repo="' + esc(p.repo) + '">' +
      '<a class="pj-local tr-leaf" href="' + esc(href) + '">' +
        '<div class="pj-card-top"><span class="pj-card-no">' + pad(p.n) + '</span><span class="pj-card-dir">' + esc(p.dir) + '</span></div>' +
        '<h3 class="pj-name">' + esc(p.name) + '<span class="arr" aria-hidden="true">→</span></h3>' +
        '<p class="pj-desc">' + esc(p.description) + '</p>' +
        '<div class="pj-tags">' + tags + '</div>' +
        '<div class="pj-foot">' + go + '</div>' +
      '</a>' +
    '</article>';
  }

  function sectionHTML(r, items, searching) {
    var isEn = en();
    var cnt = searching ? (items.length + ' / ' + r.projectCount) : String(r.projectCount);
    return '<section class="pj-sec" id="repo-' + esc(r.id) + '" aria-labelledby="repoTitle-' + esc(r.id) + '">' +
      '<header class="pj-sec-head">' +
        '<div class="pj-sec-top">' +
          '<span class="pj-sec-no">' + esc(r.num) + '</span>' +
          '<span class="pj-sec-en">' + esc(isEn ? (r.cn || r.name) : r.name) + '</span>' +
          '<span class="pj-sec-cnt">' + esc(cnt) + ' ' + T('个项目', 'projects') + '</span>' +
        '</div>' +
        '<h2 id="repoTitle-' + esc(r.id) + '">' + esc(isEn ? enName(r) : zhName(r)) + '</h2>' +
        '<p class="pj-sec-desc">' + esc(isEn ? (r.descriptionEn || r.description) : r.description) + '</p>' +
        '<div class="pj-sec-foot">' +
          '<span>' + img(r.files) + ' ' + T('文件', 'files') + '</span>' +
          '<span>' + esc(r.sizeMB) + ' MB</span>' +
          '<span class="tags">' + esc((r.tags || []).join(' · ')) + '</span>' +
          '<span class="pj-repo-note" title="' + esc(T('十个源码仓库眼下还是私有的，源码未公开。', 'The ten source repositories are private; their source is not public.')) + '">' + T('源码私有 · 未公开', 'source private') + '</span>' +
        '</div>' +
      '</header>' +
      '<div class="pj-grid">' + items.map(cardHTML).join('') + '</div>' +
    '</section>';
  }

  function emptyHTML(q) {
    var sugg = (en() ? SUGG.en : SUGG.zh).map(function (w) {
      return '<button type="button" data-q="' + esc(w) + '">' + esc(w) + '</button>';
    }).join('');
    return '<div class="pj-empty">' +
      '<p class="pj-empty-big">' + (en()
        ? 'I looked through the archive and found no project matching “' + esc(q) + '”.'
        : '我在库里翻了翻，没有找到和「' + esc(q) + '」相关的项目。') + '</p>' +
      '<p>' + (en()
        ? 'Perchance it goes by another name, or perchance it is not among these fifty-seven. Try another word, or start from one of these:'
        : '也许它用了另一个名字，也许它还没被收进这五十七件里。不妨换一个词再找找，或者从下面这几个开始：') + '</p>' +
      '<div class="pj-sugg">' + sugg + '</div>' +
    '</div>';
  }

  /* ---------------- 匹配与渲染 ---------------- */
  function haystack(p) {
    var r = REPO_BY_ID[p.repo] || {};
    var rel = p.related || {};
    return [p.name, p.dir, p.description, (p.tags || []).join(' '), p.repoName, p.category, p.id,
      r.cn, r.name, rel.zh, rel.en].join(' ').toLowerCase();
  }

  function computePool() {
    var q = state.q.trim();
    var ql = q.toLowerCase();
    var searching = !!ql;
    var pool, shown;
    if (searching) {
      pool = PROJECTS.filter(function (p) { return haystack(p).indexOf(ql) >= 0; });
      shown = REPOS.filter(function (r) { return pool.some(function (p) { return p.repo === r.id; }); });
    } else if (state.cat !== 'all') {
      pool = PROJECTS.filter(function (p) { return p.repo === state.cat; });
      shown = REPO_BY_ID[state.cat] ? [REPO_BY_ID[state.cat]] : [];
    } else {
      pool = PROJECTS;
      shown = REPOS;
    }
    return { q: q, ql: ql, searching: searching, pool: pool, shown: shown };
  }

  function statusHTML(m) {
    if (m.searching) {
      return '<p class="pj-status">' + (en()
        ? 'Searching <em>“' + esc(m.q) + '”</em> across ' + PROJECTS.length + ' projects: <b>' + m.pool.length + '</b> found'
        : '搜 <em>「' + esc(m.q) + '」</em>，' + PROJECTS.length + ' 个项目里找到了 <b>' + m.pool.length + '</b> 个') + '</p>';
    }
    if (state.cat !== 'all') {
      var r = REPO_BY_ID[state.cat];
      if (r) {
        return '<p class="pj-status">' + (en()
          ? 'ROOT / <b>' + esc(r.num + ' ' + enName(r)) + '</b> · ' + r.projectCount + ' projects'
          : '根 / <b>' + esc(r.num + ' ' + zhName(r)) + '</b> · ' + r.projectCount + ' 件') + '</p>';
      }
    }
    return '<p class="pj-status">' + (en()
      ? 'ROOT · all ' + PROJECTS.length + ' · ' + REPOS.length + ' branches'
      : '根 · 全树 ' + PROJECTS.length + ' 件 · ' + REPOS.length + ' 根枝') + '</p>';
  }

  function paintStage() {
    var m = computePool();
    var html;
    if (m.searching && !m.pool.length) {
      html = emptyHTML(m.q);
    } else {
      html = statusHTML(m) + m.shown.map(function (r) {
        var items = (BY_REPO[r.id] || []).filter(function (p) { return m.pool.indexOf(p) >= 0; });
        return sectionHTML(r, items, m.searching);
      }).join('');
    }
    stageEl.innerHTML = html;

    /* 工具的计数与清除键 */
    if (m.searching) countEl.textContent = T('找到 ', 'found ') + m.pool.length + ' / ' + PROJECTS.length;
    else if (state.cat !== 'all') countEl.textContent = m.pool.length + ' / ' + PROJECTS.length;
    else countEl.textContent = PROJECTS.length + ' / ' + PROJECTS.length;
    if (clearBtn) clearBtn.classList.toggle('on', !!Q.value);
  }

  function syncTree() {
    var rootBtn = document.getElementById('pjBack');
    if (!rootBtn) return;
    var rootActive = state.cat === 'all';
    rootBtn.classList.toggle('is-active', rootActive);
    rootBtn.setAttribute('aria-pressed', rootActive ? 'true' : 'false');

    var activeRow = null;
    Array.prototype.forEach.call(treeEl.querySelectorAll('.tr-tree-row'), function (b) {
      var on = state.cat === b.getAttribute('data-repo');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) activeRow = b;
    });

    var active = state.q.trim() ? null : (activeRow || rootBtn);
    Array.prototype.forEach.call(treeEl.querySelectorAll('button[data-repo]'), function (b) {
      b.tabIndex = (b === active) ? 0 : -1;
    });
  }

  function syncURL() {
    try {
      var q = state.q.trim();
      var url = location.pathname;
      if (q) url += '?q=' + encodeURIComponent(q);
      else if (state.cat !== 'all') url += '?repo=' + encodeURIComponent(state.cat);
      history.replaceState(null, '', url);
    } catch (e) { /* file:// or sandboxed history: the UI still works */ }
  }

  function refresh() {
    paintStage();
    syncTree();
    syncURL();
  }

  function paintStatic() {
    if (Q) {
      Q.placeholder = T('搜搜看：黑洞、狼人杀、辞典、钢琴、盲盒…', 'Search: blackhole, werewolf, archive, piano, blindbox…');
      Q.setAttribute('aria-label', T('搜索项目', 'Search projects'));
    }
    if (clearBtn) clearBtn.setAttribute('aria-label', T('清空搜索内容', 'Clear search'));
    if (countEl) countEl.setAttribute('aria-label', T('当前显示的项目数', 'projects shown'));
    treeEl.setAttribute('aria-label', T('项目树：十根枝，五十七片叶', 'Project tree: ten branches, fifty-seven leaves'));
    stageEl.setAttribute('aria-label', T('项目列表', 'Project list'));
  }

  function paintAll() {
    paintStatic();
    heroEl.innerHTML = heroHTML();
    treeEl.innerHTML = treeHTML();
    refresh();
  }

  /* ---------------- 状态切换 ---------------- */
  function scrollToStage() {
    var mobile = window.matchMedia('(max-width: 1020px)').matches;
    var top = stageEl.getBoundingClientRect().top + window.scrollY;
    var y = mobile ? top - (64 + treeEl.offsetHeight + 14) : top - 86;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try {
      window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
    } catch (e) {
      window.scrollTo(0, Math.max(0, y));
    }
  }

  function selectRepo(id) {
    if (!REPO_BY_ID[id]) return;
    state.cat = id;
    state.q = '';
    if (Q) Q.value = '';
    refresh();
    scrollToStage();
  }

  function showAll(scroll) {
    state.cat = 'all';
    state.q = '';
    if (Q) Q.value = '';
    refresh();
    if (scroll) scrollToStage();
  }

  function runSearch(value) {
    state.q = value;
    state.cat = 'all';
    refresh();
  }

  /* ---------------- 事件：树 ---------------- */
  treeEl.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('button[data-repo]');
    if (!btn) return;
    var id = btn.getAttribute('data-repo');
    if (id === 'all') showAll(true);
    else selectRepo(id);
  });

  treeEl.addEventListener('keydown', function (e) {
    var btn = e.target.closest && e.target.closest('button[data-repo]');
    if (!btn) return;
    var nodes = Array.prototype.slice.call(treeEl.querySelectorAll('button[data-repo]'));
    var i = nodes.indexOf(btn);
    if (i < 0 || !nodes.length) return;
    var next = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = nodes[(i + 1) % nodes.length];
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = nodes[(i - 1 + nodes.length) % nodes.length];
    else if (e.key === 'Home') next = nodes[0];
    else if (e.key === 'End') next = nodes[nodes.length - 1];
    if (!next) return;
    e.preventDefault();
    nodes.forEach(function (n) { n.tabIndex = (n === next) ? 0 : -1; });
    next.focus();
  });

  /* ---------------- 事件：搜索 ---------------- */
  if (Q) {
    Q.addEventListener('input', function () {
      runSearch(Q.value);
    });
    Q.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && Q.value) {
        Q.value = '';
        showAll();
        e.stopPropagation();
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      if (Q) { Q.value = ''; Q.focus(); }
      showAll();
    });
  }

  stageEl.addEventListener('click', function (e) {
    var sug = e.target.closest && e.target.closest('.pj-sugg button[data-q]');
    if (!sug) return;
    var w = sug.getAttribute('data-q') || '';
    if (Q) { Q.value = w; Q.focus(); }
    runSearch(w);
  });

  document.addEventListener('langchange', function () { paintAll(); });

  /* ---------------- 启动 ---------------- */
  var params = new URLSearchParams(location.search);
  var initQ = params.get('q');
  var initRepo = params.get('repo');
  if (initQ) {
    state.q = initQ;
    if (Q) Q.value = initQ;
  } else if (initRepo && (initRepo === 'all' || REPO_BY_ID[initRepo])) {
    state.cat = initRepo;
  }

  paintAll();

  /* 露出 #repo- 深链时，把舞台滚到那一节（?repo= 走整枝，不滚） */
  if (location.hash && /^#repo-/.test(location.hash)) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) {
      try { target.scrollIntoView({ behavior: 'auto', block: 'start' }); } catch (e) { }
    }
  }
})();
