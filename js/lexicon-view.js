/* ============================================================
   lexicon-view.js — 「一个人的索引」的页内视图
   ------------------------------------------------------------
   索引不再单独占一页：它现在住在故事页的故事星图下面（#index）。
   数据仍由 js/lexicon.js 提供；这里只负责把词条、原文摘句和搜索画出来。
   关键交互：
     · 点摘句 / 搜索命中的原文 → 不刷新页面，直接让上面星图打开那一颗（StorySky.openId）
     · 点「去星图里搜」→ 把词交给星图的搜索框
     · ?w=玻璃 打开某个词条；?iq=母亲 预填索引搜索（由旧的 lexicon.html 跳转过来）
   ============================================================ */
(function () {
  'use strict';

  var root = document.getElementById('lxApp');
  if (!root) return;

  var STORIES = window.STORIES || [];
  var LX = window.LEXICON || { categories: [], terms: [] };
  var en = function () { return window.I18n ? window.I18n.get() === 'en' : document.documentElement.getAttribute('lang') === 'en'; };
  var isEn = function () { return document.documentElement.getAttribute('lang') === 'en'; };
  var T = function (zh, enText) { return isEn() ? enText : zh; };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  };
  var escRe = function (s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- 把词条和三百篇对上 ---------------- */
  var TERMS = LX.terms.map(function (raw, i) {
    var ids = [], occ = 0;
    var re = new RegExp(raw.re, 'g');
    STORIES.forEach(function (s, si) {
      var text = (s.t || '') + ' ' + (s.b || '');
      var m = text.match(re);
      if (m && m.length) { ids.push(si); occ += m.length; }
    });
    return Object.assign({}, raw, { idx: i, ids: ids, n: ids.length, occ: occ });
  });
  var BYW = {};
  TERMS.forEach(function (t) { BYW[t.w] = t; });
  var TOTAL_OCC = TERMS.reduce(function (a, t) { return a + t.occ; }, 0);
  var TOTAL_CHARS = STORIES.reduce(function (a, s) { return a + (s.b || '').length; }, 0);
  var CAT_N = {};
  LX.categories.forEach(function (c) { CAT_N[c.id] = TERMS.filter(function (t) { return t.cat === c.id; }).length; });

  /* 另见：共现（按重合度排，不是单看谁多） */
  var REL = {};
  TERMS.forEach(function (a) {
    var set = {};
    a.ids.forEach(function (i) { set[i] = 1; });
    var arr = [];
    TERMS.forEach(function (b) {
      if (b === a) return;
      var shared = 0;
      b.ids.forEach(function (i) { if (set[i]) shared++; });
      if (!shared) return;
      arr.push({ w: b.w, s: shared / Math.sqrt(a.n * b.n), shared: shared });
    });
    arr.sort(function (x, y) { return y.s - x.s || y.shared - x.shared; });
    REL[a.w] = arr.slice(0, 3).map(function (x) { return x.w; });
  });

  /* ---------------- 高亮与摘句 ---------------- */
  function mark(text, reStr, flags) {
    var re = new RegExp(reStr, flags || 'g');
    var out = '', last = 0, m;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index)) + '<mark>' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
      if (!m[0].length) re.lastIndex++;
    }
    return out + esc(text.slice(last));
  }

  function excerpt(body, reStr) {
    body = body || '';
    var m = new RegExp(reStr, 'g').exec(body);
    if (!m) return esc(body.length > 88 ? body.slice(0, 88) + '…' : body);
    if (body.length <= 88) return mark(body, reStr);
    var start = Math.max(0, m.index - 26);
    var end = Math.min(body.length, m.index + m[0].length + 44);
    return (start > 0 ? '…' : '') + mark(body.slice(start, end), reStr) + (end < body.length ? '…' : '');
  }

  function literalExcerpt(body, q) {
    body = body || '';
    var at = body.toLowerCase().indexOf(q.toLowerCase());
    if (at < 0) return esc(body.length > 100 ? body.slice(0, 100) + '…' : body);
    if (body.length <= 110) return mark(body, escRe(q), 'gi');
    var start = Math.max(0, at - 26);
    var end = Math.min(body.length, at + q.length + 56);
    return (start > 0 ? '…' : '') + mark(body.slice(start, end), escRe(q), 'gi') + (end < body.length ? '…' : '');
  }

  /* ---------------- DOM ---------------- */
  var lxHero = document.getElementById('lxHero');
  var lxBody = document.getElementById('lxBody');
  var lxChips = document.getElementById('lxChips');
  var lxRail = document.getElementById('lxRail');
  var lxQ = document.getElementById('lxQ');
  var lxClear = document.getElementById('lxClear');
  var lxRand = document.getElementById('lxRand');
  if (!lxHero || !lxBody || !lxChips || !lxRail || !lxQ) return;
  var state = { cat: 'all', q: '', open: '', showAll: false, autoOpen: false };

  function navH() { var n = document.getElementById('nav'); return n ? Math.max(52, n.getBoundingClientRect().height) : 64; }

  function scrollToEl(el, extra) {
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.scrollY - navH() - (extra == null ? 18 : extra);
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  function scrollToTerm(w) {
    var el = lxBody.querySelector('.lx-entry[data-w="' + w + '"]');
    if (el) scrollToEl(el, 20);
  }

  /* ---------------- 页首（嵌在故事页里的一段小序） ---------------- */
  function paintHero() {
    var ledeZh = '故事原文里出现的人、地方、旧物、吃食、天气和心事，我一样挑了一些出来，做成 ' + TERMS.length + ' 个词条。上面那个搜索框找的是原文里的句子；这里的每个词，能带你去看它出现在哪些篇里。';
    var ledeEn = 'From the ' + STORIES.length + ' stories I drew ' + TERMS.length + ' headwords — people, places, old things, food, weather, and the heart’s own business. The search above looks for lines in the stories; each word here leads you to the passages where it appears.';
    lxHero.innerHTML =
      '<header class="lx-hero">' +
        '<div class="lx-hero-main">' +
          '<p class="lx-kicker">' + T('卷末索引 · INDEX RERUM', 'INDEX RERUM · A BOOK OF NAMES') + '</p>' +
          '<h2 class="lx-h1">' + T('一个人的', 'An Index ') + '<em>' + T('索引', 'of One') + '</em></h2>' +
          '<p class="lx-lede">' + esc(isEn() ? ledeEn : ledeZh) + '</p>' +
          '<p class="lx-stats">' +
            '<span><b>' + TERMS.length + '</b> ' + T('个词条', 'headwords') + '</span>' +
            '<span><b>' + STORIES.length + '</b> ' + T('篇小故事', 'stories') + '</span>' +
            '<span><b>' + TOTAL_OCC.toLocaleString('en-US') + '</b> ' + T('次被故事提到', 'hits') + '</span>' +
            '<span><b>' + TOTAL_CHARS.toLocaleString('en-US') + '</b> ' + T('字', 'characters') + '</span>' +
          '</p>' +
        '</div>' +
        '<div class="lx-hero-side" aria-hidden="true">' +
          '<div class="lx-seal">索引</div>' +
          '<p class="lx-side-note">' + T('卷末 · 三百篇的索引', 'AT THE BACK<br />OF THE BOOK') + '</p>' +
        '</div>' +
      '</header>';
  }

  function paintStatic() {
    lxQ.placeholder = T('在词条里查：母亲、摩托、玻璃、雨…', 'Seek a headword: mother, motorbike, glass, rain…');
    lxQ.setAttribute('aria-label', T('在词条里查一个词', 'Seek a headword'));
    lxRand.textContent = T('随便翻一个 ✦', 'Turn a page at random ✦');
    lxRand.title = T('让索引随便挑一个词条翻开', 'Open a headword at random');
  }

  /* ---------------- 类目 ---------------- */
  function paintChips() {
    var html = '<button type="button" class="lx-chip' + (state.cat === 'all' ? ' on' : '') + '" data-cat="all" role="tab" aria-selected="' + (state.cat === 'all') + '">' + T('全部', 'All') + ' <i>' + TERMS.length + '</i></button>';
    LX.categories.forEach(function (c) {
      html += '<button type="button" class="lx-chip' + (state.cat === c.id ? ' on' : '') + '" data-cat="' + c.id + '" role="tab" aria-selected="' + (state.cat === c.id) + '">' + esc(isEn() ? c.en : c.zh) + ' <i>' + (CAT_N[c.id] || 0) + '</i></button>';
    });
    lxChips.innerHTML = html;
  }

  function paintRail() {
    var html = '<div class="lx-rail-title"><span>' + T('按类看', 'BY KIND') + '</span><span>' + T('KIND', '类') + '</span></div>';
    function item(id, label, sub, n) {
      return '<button type="button" class="lx-rail-item' + (state.cat === id ? ' on' : '') + '" data-cat="' + id + '">' +
        '<span class="rw">' + esc(label) + '</span><span class="re">' + esc(sub) + '</span><span class="rn">' + n + '</span></button>';
    }
    html += item('all', T('全部', 'All'), T('ALL', '全部'), TERMS.length);
    LX.categories.forEach(function (c) {
      html += item(c.id, isEn() ? c.en : c.zh, isEn() ? c.zh : c.en, CAT_N[c.id] || 0);
    });
    html += '<p class="lx-rail-note">' + T('点一类，只看这一类。也可以在上面直接打一个字，让索引替你把相关的词条和原文一起翻出来。', 'Choose a kind to narrow the index. Or type a word above and let the index hunt for thee.') + '</p>';
    lxRail.innerHTML = html;
  }

  /* ---------------- 词条 ---------------- */
  function entryHTML(t) {
    var isOpen = state.open === t.w;
    var hits = t.ids.map(function (si) {
      var s = STORIES[si];
      return '<a class="lx-hit" href="stories.html?s=' + encodeURIComponent(s.id) + '" data-s="' + esc(s.id) + '">' +
        '<span class="no">' + esc((s.id || '').replace(/^p/, '')) + '</span>' +
        '<span class="tx"><span class="tt">' + esc(s.t || '') + '<span class="go">' + T('到星图里读这篇 →', 'read in the star map →') + '</span></span>' +
        '<span class="sn">' + excerpt(s.b, t.re) + '</span></span></a>';
    });
    var limit = isOpen && state.showAll ? hits.length : Math.min(4, hits.length);
    var list = hits.slice(0, limit).join('');
    var more = hits.length > 4
      ? '<button type="button" class="lx-more" data-more="' + esc(t.w) + '">' + (isOpen && state.showAll ? T('先收起，只看前四篇', 'Fold up') : T('把 ' + hits.length + ' 篇都展开', 'All ' + hits.length + ' passages')) + '</button>'
      : '';
    var starLink = '<a class="lx-go" href="stories.html?q=' + encodeURIComponent(t.w) + '#top" data-skysearch="' + esc(t.w) + '">' + T('到上面星图里搜一搜「' + t.w + '」→', 'Search “' + t.w + '” in the star map →') + '</a>';
    var links = (t.links || []).map(function (l) {
      return '<a class="lx-go" href="' + esc(l.href) + '">' + T('也可以去别处看看：' + l.zh + ' →', 'Elsewhere: ' + l.en + ' →') + '</a>';
    }).join('');
    var rel = (REL[t.w] || []).map(function (w) {
      return '<button type="button" data-goto="' + esc(w) + '">' + esc(w) + '</button>';
    }).join('');
    var body = '';
    if (isOpen) {
      body = '<div class="lx-panel">' +
        '<p class="lx-gloss">' + esc(isEn() ? (t.glossEn || t.gloss) : t.gloss) + '</p>' +
        '<div class="lx-hitlist">' + list + '</div>' +
        '<div class="lx-efoot">' + more + starLink + links + '</div>' +
        (rel ? '<div class="lx-also"><span>' + T('相关的词还有：', 'SEE ALSO') + '</span>' + rel + '</div>' : '') +
      '</div>';
    }
    return '<article class="lx-entry' + (isOpen ? ' open' : '') + '" data-w="' + esc(t.w) + '">' +
      '<button type="button" class="lx-row" data-w="' + esc(t.w) + '" aria-expanded="' + isOpen + '">' +
        '<span class="lx-word">' + esc(t.w) + '</span>' +
        '<span class="lx-en">' + esc(isEn() ? (t.w || '') : (t.en || '')) + '</span>' +
        '<span class="lx-dots" aria-hidden="true"></span>' +
        '<span class="lx-n" title="' + esc(T('在 ' + t.n + ' 篇故事里出现过', t.n + ' stories')) + '">' + t.n + '</span>' +
      '</button>' + body +
    '</article>';
  }

  function renderCategory(c) {
    var list = TERMS.filter(function (t) { return t.cat === c.id; });
    var no = ('0' + (LX.categories.indexOf(c) + 1)).slice(-2);
    return '<section class="lx-cat" id="cat-' + c.id + '">' +
      '<header class="lx-cat-head">' +
        '<span class="lx-cat-no">' + no + '</span>' +
        '<h2>' + esc(isEn() ? c.en : c.zh) + '</h2>' +
        '<span class="lx-cat-en">' + esc(isEn() ? c.zh : c.en) + '</span>' +
        '<span class="lx-cat-hint">' + esc(isEn() ? (c.hintEn || '') : c.hint) + '</span>' +
        '<span class="lx-cat-n">' + list.length + '</span>' +
      '</header>' +
      '<div class="lx-list">' + list.map(entryHTML).join('') + '</div>' +
    '</section>';
  }

  function storyHit(s, q) {
    return '<a class="lx-hit" href="stories.html?s=' + encodeURIComponent(s.id) + '" data-s="' + esc(s.id) + '">' +
      '<span class="no">' + esc((s.id || '').replace(/^p/, '')) + '</span>' +
      '<span class="tx"><span class="tt">' + mark(s.t || '', escRe(q), 'gi') + '<span class="go">' + T('到星图里读这篇 →', 'read in the star map →') + '</span></span>' +
      '<span class="sn">' + literalExcerpt(s.b, q) + '</span></span></a>';
  }

  function paintSearch(qRaw, qLower) {
    var matched = TERMS.map(function (t) {
      var score = 0;
      if (t.w.toLowerCase() === qLower) score = 6;
      else if (t.w.toLowerCase().indexOf(qLower) >= 0) score = 5;
      else if ((t.en || '').toLowerCase() === qLower) score = 4;
      else if ((t.en || '').toLowerCase().indexOf(qLower) >= 0) score = 3;
      else { try { if (new RegExp(t.re).test(qRaw)) score = 2; } catch (e) { } }
      if (!score && ((t.gloss || '').toLowerCase().indexOf(qLower) >= 0 || (t.glossEn || '').toLowerCase().indexOf(qLower) >= 0)) score = 1;
      return { t: t, score: score };
    }).filter(function (o) { return o.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.t.idx - b.t.idx; })
      .map(function (o) { return o.t; });
    if (state.autoOpen) {
      state.autoOpen = false;
      var exact = matched.filter(function (t) { return t.w.toLowerCase() === qLower; })[0];
      if (exact) { state.open = exact.w; state.showAll = false; }
      else if (matched.length === 1) { state.open = matched[0].w; state.showAll = false; }
    }
    var literal = [];
    STORIES.forEach(function (s) {
      var hay = ((s.t || '') + ' ' + (s.b || '') + ' ' + (s.tags || []).join(' ')).toLowerCase();
      if (hay.indexOf(qLower) >= 0) literal.push(s);
    });

    if (!matched.length && !literal.length) {
      var sugg = ['母亲', '玻璃', '风', '糖', '河'];
      lxBody.innerHTML = '<div class="lx-empty">' +
        '<p class="lx-empty-big">「' + esc(qRaw) + '」这个词，我在索引里没找着，' + STORIES.length + ' 篇故事里也暂时没有提到。</p>' +
        '<p>' + T('也许是另一种写法，也许这件事还没有被写下来。要不换一个词再找找看：', 'Perchance another spelling; perchance it is not yet written. Try another word:') + '</p>' +
        '<div class="lx-sugg">' + sugg.map(function (w) { return '<button type="button" data-goto="' + w + '">' + w + '</button>'; }).join('') + '</div>' +
      '</div>';
      return;
    }

    var html = '<div class="lx-srch-note">' +
      '<span>' + T('你找的词是', 'Search') + ' <em>「' + esc(qRaw) + '」</em></span>' +
      '<span>' + T('索引里翻到', 'Headwords') + ' <b>' + matched.length + '</b> ' + T('个相关词条', 'related') + '</span>' +
      '<span>' + T('故事原文里提到', 'Passages') + ' <b>' + literal.length + '</b> ' + T('篇', 'stories') + '</span>' +
      '</div>';

    if (matched.length) {
      html += '<section class="lx-cat"><header class="lx-cat-head">' +
        '<span class="lx-cat-no">' + T('词条', 'HEADWORDS') + '</span>' +
        '<h2>' + T('索引里翻到了这些词条', 'Headwords found') + '</h2>' +
        '<span class="lx-cat-n">' + matched.length + '</span>' +
      '</header><div class="lx-list">' + matched.map(entryHTML).join('') + '</div></section>';
    }
    if (literal.length) {
      html += '<section class="lx-cat"><header class="lx-cat-head">' +
        '<span class="lx-cat-no">' + T('原文', 'TEXT') + '</span>' +
        '<h2>' + T('故事原文里也提到了这些', 'In the text') + '</h2>' +
        '<span class="lx-cat-en">“' + esc(qRaw) + '”</span>' +
        '<span class="lx-cat-n">' + literal.length + ' ' + T('篇', 'stories') + '</span>' +
      '</header><div class="lx-sresult">' + literal.map(function (s) { return storyHit(s, qRaw); }).join('') + '</div></section>';
    }
    lxBody.innerHTML = html;
  }

  function paintBody() {
    var qRaw = state.q.trim();
    var qLower = qRaw.toLowerCase();
    if (qRaw) { paintSearch(qRaw, qLower); return; }
    var cats = LX.categories.filter(function (c) { return state.cat === 'all' || c.id === state.cat; });
    lxBody.innerHTML = cats.map(renderCategory).join('');
  }

  /* ---------------- 交互 ---------------- */
  function pickCat(id) {
    state.cat = id;
    state.q = ''; state.open = ''; state.showAll = false; state.autoOpen = false;
    lxQ.value = ''; if (lxClear) lxClear.classList.remove('on');
    paintChips(); paintRail(); paintBody();
    var cols = root.querySelector('.lx-cols');
    if (cols && cols.getBoundingClientRect().top < navH() + 20) scrollToEl(cols, 16);
  }

  function toggleTerm(w) {
    if (state.open === w) { state.open = ''; state.showAll = false; }
    else { state.open = w; state.showAll = false; }
    paintBody();
    try { var row = lxBody.querySelector('.lx-row[data-w="' + w + '"]'); if (row) row.focus({ preventScroll: true }); } catch (e) { }
  }

  function gotoTerm(w) {
    if (!BYW[w]) return;
    state.cat = 'all';
    state.q = ''; lxQ.value = ''; if (lxClear) lxClear.classList.remove('on');
    state.open = w; state.showAll = false; state.autoOpen = false;
    paintChips(); paintRail(); paintBody();
    requestAnimationFrame(function () { scrollToTerm(w); });
  }

  function openStory(sid) {
    if (window.StorySky && window.StorySky.openId) { window.StorySky.openId(sid); return true; }
    return false;
  }

  root.addEventListener('click', function (e) {
    var hit = e.target.closest('.lx-hit');
    if (hit) {
      var sid = hit.getAttribute('data-s');
      if (sid && openStory(sid)) { e.preventDefault(); return; }
    }
    var skySearch = e.target.closest('[data-skysearch]');
    if (skySearch && window.StorySky && window.StorySky.search) {
      e.preventDefault();
      window.StorySky.search(skySearch.getAttribute('data-skysearch'));
      return;
    }
    var catBtn = e.target.closest('button[data-cat]');
    if (catBtn) { pickCat(catBtn.getAttribute('data-cat')); return; }
    var gotoBtn = e.target.closest('[data-goto]');
    if (gotoBtn) { gotoTerm(gotoBtn.getAttribute('data-goto')); return; }
    var row = e.target.closest('.lx-row');
    if (row) { toggleTerm(row.getAttribute('data-w')); return; }
    var more = e.target.closest('.lx-more');
    if (more) {
      state.showAll = !state.showAll;
      paintBody();
      try {
        var mb = lxBody.querySelector('.lx-more[data-more="' + more.getAttribute('data-more') + '"]');
        if (mb) mb.focus({ preventScroll: true });
      } catch (err) { }
    }
  });

  lxQ.addEventListener('input', function () {
    state.q = lxQ.value;
    state.open = ''; state.showAll = false; state.autoOpen = true;
    if (lxClear) lxClear.classList.toggle('on', !!lxQ.value);
    paintBody();
  });
  lxQ.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lxQ.value) {
      lxQ.value = ''; state.q = ''; state.autoOpen = false; state.open = ''; if (lxClear) lxClear.classList.remove('on');
      paintBody(); e.stopPropagation();
    }
  });
  if (lxClear) lxClear.addEventListener('click', function () {
    lxQ.value = ''; state.q = ''; state.open = ''; state.showAll = false; state.autoOpen = false;
    lxClear.classList.remove('on'); paintBody(); lxQ.focus();
  });
  if (lxRand) lxRand.addEventListener('click', function () {
    var pool = TERMS.filter(function (t) { return t.w !== state.open; });
    var pick = pool[Math.floor(Math.random() * pool.length)] || TERMS[0];
    if (pick) gotoTerm(pick.w);
  });

  document.addEventListener('langchange', function () { paintAll(); });

  function paintAll() {
    paintHero(); paintStatic(); paintChips(); paintRail(); paintBody();
  }

  /* ---------------- 启动 ---------------- */
  var params = new URLSearchParams(location.search);
  var initQ = params.get('iq');
  var initW = params.get('w');
  if (initQ) {
    state.q = initQ; state.autoOpen = true; lxQ.value = initQ; if (lxClear) lxClear.classList.add('on');
  } else if (initW && BYW[initW]) {
    state.open = initW;
  }
  paintAll();

  window.LexiconView = {
    goto: gotoTerm,
    search: function (q) { lxQ.value = q || ''; state.q = q || ''; state.autoOpen = !!q; paintBody(); scrollToEl(root, 14); },
    focus: function () { scrollToEl(root, 14); }
  };

  function jumpFromURL() {
    if (initW && BYW[initW] && !initQ) { scrollToTerm(initW); return; }
    if (initQ) { scrollToEl(root, 14); return; }
    if (location.hash === '#index') { setTimeout(function () { scrollToEl(root, 10); }, 120); }
  }
  setTimeout(jumpFromURL, 420);
})();
