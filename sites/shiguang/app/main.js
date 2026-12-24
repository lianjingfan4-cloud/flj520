/* ════════ 引导 · 路由 · 阅读面板 ════════ */
(function (root) {
  var SG = root.SG = root.SG || {};
  var V = SG.views = SG.views || {};
  var esc = SG.ch.esc, num = SG.ch.num;
  var card = SG.card, sec = SG.sec;
  var $ = function (s) { return document.querySelector(s); };
  var VIEWS = ['overview', 'browse', 'style', 'authors', 'search', 'shelf'];

  /* ── 主题 ── */
  function applyTheme() {
    var t = SG.prefs.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = t;
  }

  /* ── toast ── */
  var tmo;
  SG.toast = function (s) {
    var el = $('#toast'); el.textContent = s; el.hidden = false;
    requestAnimationFrame(function () { el.classList.add('on'); });
    clearTimeout(tmo);
    tmo = setTimeout(function () { el.classList.remove('on'); setTimeout(function () { el.hidden = true; }, 300); }, 1700);
  };

  /* ── tooltip ── */
  var tip = document.createElement('div'); tip.className = 'tooltip'; document.body.appendChild(tip);
  document.addEventListener('mousemove', function (e) {
    var t = e.target.closest ? e.target.closest('[data-tip]') : null;
    if (!t) { tip.style.opacity = 0; return; }
    tip.innerHTML = t.dataset.tip;
    tip.style.opacity = 1;
    var x = Math.min(e.clientX + 14, innerWidth - 280), y = e.clientY + 16;
    if (y > innerHeight - 90) y = e.clientY - tip.offsetHeight - 12;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }, { passive: true });

  /* ── 路由 ── */
  function parseHash() {
    var h = location.hash.replace(/^#\/?/, '') || 'overview';
    var seg = h.split('?'), view = seg[0];
    if (VIEWS.indexOf(view) < 0) view = 'overview';
    var p = {};
    (seg[1] || '').split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k = decodeURIComponent(kv.slice(0, i)), v = decodeURIComponent(kv.slice(i + 1));
      if (v !== '') p[k] = v;
    });
    return { view: view, p: p };
  }
  var renderToken = 0;
  function render() {
    SG.route = parseHash();
    var host = $('#view'), token = ++renderToken;
    if (SG.route.view !== 'authors' && SG._liveQ) SG._liveQ = '';
    document.querySelectorAll('.rail-nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.view === SG.route.view); });
    if (!SG.rows || !SG.rows.length) {
      host.innerHTML = '<div class="empty" style="padding-top:96px"><span class="spin"></span><br>正在载入书目索引…</div>';
      return;
    }
    var html;
    try { html = SG.views[SG.route.view](); } catch (e) {
      html = '<div class="empty">此页出错：' + esc(e.message) + '</div>';
      console.error(e);
    }
    host.innerHTML = html;
    host.scrollTop = 0;
    if (SG._refocusLive) {
      SG._refocusLive = false;
      var li = document.querySelector('[data-liveq]');
      if (li) { li.focus(); li.setSelectionRange(li.value.length, li.value.length); }
    }
    window.scrollTo({ top: 0, behavior: SG.instant ? 'auto' : 'smooth' });
    if (SG.route.view === 'shelf') SG.views.shelfAfter();
    if (SG.route.p.q && SG.route.view === 'search') SG.deferSearch(token);
  }
  SG.go = function (view, p) {
    var q = [];
    for (var k in (p || {})) if (p[k] !== '' && p[k] != null) q.push(k + '=' + encodeURIComponent(p[k]));
    location.hash = '#/' + view + (q.length ? '?' + q.join('&') : '');
  };
  SG.refresh = function () { render(); };
  SG.deferSearch = function (token) {
    if (SG._stok === token) return;
    SG._stok = token;
    setTimeout(function () { if (SG._stok === token && token === renderToken) render(); }, 60);
  };

  /* ── 点击派发 ── */
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); SG.reader.open(+o.dataset.open); return; }
    var n = e.target.closest('[data-nav]');
    if (n) {
      e.preventDefault();
      var parts = n.dataset.nav.split('&'), p = {};
      parts.forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) p[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); });
      var view = p.a != null ? 'authors' : 'browse';
      if (p.g !== undefined && Object.keys(p).length === 1) view = 'browse';
      SG.go(p.a != null ? 'browse' : view, p);
      return;
    }
    var f = e.target.closest('[data-facet]');
    if (f) {
      var a = f.dataset.facet.split(':'), p2 = {};
      p2[a[0]] = SG.route.p[a[0]] === a[1] ? '' : a[1];
      p2.pg = '';
      SG.go(SG.route.view, p2);
      return;
    }
    var m = e.target.closest('[data-more]');
    if (m) { SG._facetOpen[m.dataset.more] = 1; render(); return; }
    var l = e.target.closest('[data-less]');
    if (l) { delete SG._facetOpen[l.dataset.less]; render(); return; }
    var r = e.target.closest('[data-rand]');
    if (r) { e.preventDefault(); SG.route.p.sort = 'random'; SG.route.p.pg = String((Math.random() * 900 | 0) + 1); render(); return; }
    if (e.target.closest('[data-close]')) { SG.reader.close(); return; }
  });
  /* ── 作家名即时筛选（不离开本页，只改路由参数） ── */
  var lqTimer = null;
  document.addEventListener('input', function (e) {
    var i = e.target.closest('[data-liveq]');
    if (!i) return;
    clearTimeout(lqTimer);
    lqTimer = setTimeout(function () {
      SG._liveQ = i.value.trim();
      SG._refocusLive = true; render();
    }, 220);
  });

  /* ── 全局检索框 + 提示 ── */
  var inp = $('#qGlobal'), box = document.createElement('div');
  box.className = 'suggest'; box.hidden = true;
  $('.qsearch').appendChild(box);
  var sugIdx = -1, sugItems = [];
  function buildSuggest(q) {
    var out = [], M = SG.M;
    if (!q) return out;
    var t = SG.prefs.trad && SG.toT ? SG.toT(q) : q;
    for (var i = 0; i < M.authors.length && out.length < 7; i++) {
      var a = M.authors[i];
      if (a.c >= 4 && (a.n.indexOf(q) === 0 || a.n.indexOf(t) === 0)) out.push(['作者', a.n, a.c + ' 篇', '#/browse?a=' + i]);
    }
    for (i = 0; i < M.styles.length && out.length < 11; i++) {
      var s = M.styles[i];
      if (s[1].indexOf(q) >= 0 || s[3].indexOf(q) >= 0) out.push(['风格', s[1], s[4] + ' 篇', '#/browse?s=' + i]);
    }
    for (i = 0; i < M.books.length && out.length < 14; i++) if (M.books[i][1].indexOf(q) >= 0) out.push(['典籍', M.books[i][1], M.books[i][6] + ' 篇', '#/browse?b=' + i]);
    for (i = 0; i < M.subs.length && out.length < 20; i++) {
      var nm = M.subs[i];
      if (nm && nm.length <= 12 && (nm.indexOf(q) >= 0 || nm.indexOf(t) >= 0)) out.push(['调名', nm, '', '#/browse?t=' + (i + 1)]);
    }
    var seen = {};
    for (i = 0; i < SG.rows.length && out.length < 26; i++) {
      var r = SG.rows[i];
      if (!r || seen[r[0]]) continue;
      if (r[1].indexOf(q) >= 0 || r[1].indexOf(t) >= 0) { seen[r[0]] = 1; if (r[9] > 8) out.push(['篇名', r[1] + '　' + SG.auName(r[2]), r[9] + ' 字', '#open' + r[0]]); }
      if (i > 60000) break;
    }
    return out.slice(0, 12);
  }
  function showSuggest() {
    var q = inp.value.trim();
    sugItems = q.length ? buildSuggest(q) : [];
    sugIdx = -1;
    if (!sugItems.length) { box.hidden = true; return; }
    var h = '', last = '';
    for (var i = 0; i < sugItems.length; i++) {
      if (sugItems[i][0] !== last) { last = sugItems[i][0]; h += '<div class="hd">' + last + '</div>'; }
      h += '<div class="it" data-sug="' + i + '"><span>' + esc(SG.tr(sugItems[i][1])) + '</span><span class="k">' + esc(sugItems[i][2]) + '</span></div>';
    }
    box.innerHTML = h; box.hidden = false;
  }
  box.addEventListener('mousedown', function (e) {
    var it = e.target.closest('[data-sug]');
    if (!it) return;
    e.preventDefault();
    var x = sugItems[+it.dataset.sug];
    box.hidden = true;
    if (x[3].indexOf('#open') === 0) SG.reader.open(+x[3].slice(5)); else location.hash = x[3];
  });
  inp.addEventListener('input', showSuggest);
  inp.addEventListener('blur', function () { setTimeout(function () { box.hidden = true; }, 120); });
  inp.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + sugItems.length) % sugItems.length;
      box.querySelectorAll('.it').forEach(function (n, i) { n.classList.toggle('sel', i === sugIdx); });
      return;
    }
    if (e.key === 'Escape') { box.hidden = true; inp.blur(); return; }
    if (e.key !== 'Enter') return;
    box.hidden = true;
    if (sugIdx >= 0 && sugItems[sugIdx]) {
      var x = sugItems[sugIdx];
      if (x[3].indexOf('#open') === 0) return SG.reader.open(+x[3].slice(5));
      return location.hash = x[3];
    }
    SG.go('search', { q: inp.value.trim(), pg: '' });
  });

  /* ── 键盘 ── */
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === '/') { e.preventDefault(); inp.focus(); }
    else if (e.key === 'Escape') SG.reader.close();
    else if (SG.reader.id != null && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) SG.reader.step(e.key === 'ArrowRight' ? 1 : -1);
    else if (e.key === 'r') SG.reader.cycleRecite();
    else if (e.key === 'f') SG.reader.toggleTrad();
  });

  /* ══════════ 阅读面板 ══════════ */
  SG.reader = {
    id: null,
    open: function (id) {
      var self = this;
      if (!SG.rows[id]) return;
      SG.pushHist(id);
      self.id = id;
      var host = $('#reader'), body = $('#readerBody');
      host.hidden = false;
      document.body.style.overflow = 'hidden';
      body.innerHTML = '<div class="rd-head"><h3 class="rd-title">' + esc(SG.tr(SG.rowTitle(id))) + '</h3><p class="sub"><span class="spin"></span> 展卷中…</p></div>';
      SG.ensureText(id).then(function () { self.render(); });
    },
    close: function () {
      $('#reader').hidden = true;
      document.body.style.overflow = '';
      this.id = null;
    },
    step: function (d) {
      var n = this.id + d;
      if (n >= 0 && n < SG.M.tot[0]) this.open(n);
    },
    cycleRecite: function () {
      SG.prefs.recite = (SG.prefs.recite + 1) % 4;
      SG.savePrefs();
      if (this.id != null) this.render();
      SG.toast(['背诵关闭', '遮三成', '遮半数', '全遮'][SG.prefs.recite] + ' · 点字可显');
    },
    toggleTrad: function () {
      SG.prefs.trad = !SG.prefs.trad; SG.savePrefs();
      document.body.dataset.trad = SG.prefs.trad ? 1 : 0;
      if (this.id != null) this.render();
      if (SG.route.view) render();
    },
    render: function () {
      var id = this.id, r = SG.rows[id];
      if (!r) return;
      var txt = SG.rawText(id) || '', note = SG.rawNote(id) || '';
      var a = SG.au(r[2]), M = SG.M;
      var styles = r[6].split('.').filter(Boolean);
      var em = r[7];
      var recite = SG.prefs.recite;
      var lines = txt.split('\n').map(function (seg) {
        var sub = seg.split(/(?<=[。！？；])/).filter(function (x) { return x.trim(); });
        if (sub.length < 2 || seg.length <= 24) sub = [seg];
        return '<p class="stanza">' + sub.map(function (l) { return '<span class="ln">' + SG.mask(l, recite) + '</span>'; }).join('') + '</p>';
      }).join('');
      var sim = SG.similar(id, 6);
      var body = $('#readerBody');
      body.innerHTML =
        '<button class="close-x" data-close aria-label="关闭">✕</button>' +
        '<header class="rd-head"><h3 class="rd-title">' + esc(SG.tr(r[1])) + '</h3>' +
        '<div class="rd-meta">' +
        '<a href="' + '#/browse?a=' + r[2] + '">' + esc(SG.tr(a ? a.n : '佚名')) + '</a>' +
        '<a href="' + '#/browse?d=' + r[5] + '">' + esc(SG.tr(SG.dynName(r[5]))) + '</a>' +
        '<a href="' + '#/browse?b=' + r[3] + '">' + esc(SG.tr(SG.bookName(r[3]))) + '</a>' +
        (r[10] ? '<a href="' + '#/browse?t=' + r[10] + '">' + esc(SG.tr(SG.subName(r[10]))) + '</a>' : '') +
        (r[11] ? '<span>' + esc(SG.tr(SG.sgName(r[11]))) + '</span>' : '') +
        '<span>' + r[9] + ' 字</span>' +
        r[12].split('.').filter(Boolean).map(function (x) { return '<span style="color:var(--ochre)">入选' + esc(SG.tr(SG.selName(+x))) + '</span>'; }).join('') +
        '</div>' +
        '<div class="rd-meta">' + styles.map(function (x, i) {
          var s = M.styles[+x];
          return '<a class="chip" href="' + '#/browse?s=' + x + '" style="border-color:' + s[2] + '66;color:' + s[2] + '">' + esc(SG.tr(s[1])) + (i ? '' : ' · 主') + '</a>';
        }).join('') + '</div>' +
        '<div class="rd-tools">' +
        '<button class="btn sm" data-rt="trad">' + (SG.prefs.trad ? '简化' : '繁体') + '</button>' +
        '<button class="btn sm" data-rt="vert">' + (SG.prefs.vert ? '横排' : '竖排') + '</button>' +
        '<button class="btn sm" data-rt="recite">背诵·' + ['关', '三成', '半数', '全遮'][recite] + '</button>' +
        '<button class="btn sm" data-rt="fav">' + (SG.favSet[id] ? '★ 已藏' : '☆ 入藏') + '</button>' +
        '<button class="btn sm" data-rt="note">批注</button>' +
        '<button class="btn sm" data-rt="copy">抄录</button>' +
        '</div></header>' +
        '<div class="rd-main"><div class="rd-text' + (SG.prefs.vert ? ' vert' : '') + (recite ? ' hide' : '') + '" id="rdText">' + lines + '</div>' +
        '<div class="rd-tools" style="margin-top:14px">' +
        ['joy', 'sorrow', 'anger', 'longing', 'calm', 'heroic'].map(function (k, i) {
          var E = M.emotions[i];
          return '<span class="chip" style="border-color:' + E[2] + '55">' + esc(SG.tr(E[1])) + '<b style="font-family:var(--mono);color:' + E[2] + ';margin-left:4px">' + em[i] + '</b></span>';
        }).join('') +
        (r[8] ? '<span class="chip">意象 ' + esc(SG.tr(r[8])) + '</span>' : '') +
        '</div>' +
        (note ? '<div class="rd-notes"><h5>评 注</h5>' + note.split('\n').map(function (l) { return '<div>' + esc(SG.tr(l)) + '</div>'; }).join('') + '</div>' : '') +
        '<div class="rd-notes" id="rdNote"' + (SG.notes[id] ? '' : ' hidden') + '><h5>我 的 批 注</h5><div id="rdNoteBody" style="white-space:pre-wrap">' +
        esc(SG.notes[id] || '') + '</div><textarea id="rdNoteEdit" placeholder="写下你的读法，存在本机浏览器里" style="display:none;width:100%;min-height:96px;font-family:var(--serif);font-size:13.5px;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--paper2);color:var(--ink)"></textarea>' +
        '<div style="margin-top:8px"><button class="btn sm" data-rt="saveNote">存</button><button class="btn sm" data-rt="cancelNote">消</button></div></div>' +
        '</div>' +
        (sim.length ? '<div class="rd-sim"><h5>同 调 · 同 味</h5><div class="plist">' +
          sim.map(function (x) { return SG.pcard(SG.rows[x]); }).join('') + '</div></div>' : '') +
        '<nav class="rd-nav"><button class="btn" data-rt="prev">← 前一篇</button>' +
        '<button class="btn" data-rt="next">后一篇 →</button></nav>';
      body.scrollTop = 0;
    },
    bind: function () {
      var self = this;
      $('#readerBody').addEventListener('click', function (e) {
        var b = e.target.closest('[data-rt]');
        if (!b) return;
        var k = b.dataset.rt;
        if (k === 'trad') self.toggleTrad();
        else if (k === 'vert') { SG.prefs.vert = !SG.prefs.vert; SG.savePrefs(); self.render(); }
        else if (k === 'recite') self.cycleRecite();
        else if (k === 'fav') { var on = SG.toggleFav(self.id); b.textContent = on ? '★ 已藏' : '☆ 入藏'; SG.toast(on ? '已入书斋' : '已移出书斋'); }
        else if (k === 'note') {
          var w = $('#rdNote'); w.hidden = false;
          $('#rdNoteEdit').style.display = 'block'; $('#rdNoteBody').style.display = 'none';
          $('#rdNoteEdit').value = SG.notes[self.id] || ''; $('#rdNoteEdit').focus();
        } else if (k === 'saveNote') {
          SG.setNote(self.id, $('#rdNoteEdit').value.trim());
          $('#rdNoteEdit').style.display = 'none'; $('#rdNoteBody').style.display = '';
          $('#rdNoteBody').textContent = SG.notes[self.id] || '';
          SG.toast('批注已存于本机');
        } else if (k === 'cancelNote') { $('#rdNoteEdit').style.display = 'none'; $('#rdNoteBody').style.display = ''; }
        else if (k === 'copy') {
          navigator.clipboard ? navigator.clipboard.writeText(SG.rowTitle(self.id) + '\n' + (SG.rawText(self.id) || ''))
            .then(function () { SG.toast('已抄录全文'); }, function () { SG.toast('此浏览器不许剪贴'); }) : SG.toast('此浏览器不许剪贴');
        } else if (k === 'prev') self.step(-1);
        else if (k === 'next') self.step(1);
      });
    }
  };

  /* 遮字背诵 */
  SG.mask = function (line, level) {
    var e = esc(SG.tr(line));
    if (!level) return e;
    var i = 0;
    return e.replace(/[\u3400-\u9fff]/g, function (c) {
      i++;
      var keep = level === 1 ? i % 10 < 7 : level === 2 ? i % 2 : true;
      return keep ? '<em>' + c + '</em>' : c;
    });
  };

  /* ══════════ 书斋 ══════════ */
  V.shelf = function () {
    var M = SG.M, p = SG.route.p;
    var fav = SG.fav.filter(function (x) { return SG.rows[x]; });
    var hist = SG.hist.filter(function (x) { return SG.rows[x]; });
    var noted = Object.keys(SG.notes).filter(function (x) { return SG.rows[x]; });
    var h = '<div class="grid g-3">';
    h += card('我 之 所 藏', '<div class="stat-num">' + fav.length + '<small>篇</small></div>' +
      '<p class="card-note" style="margin-top:6px">收藏存于本机浏览器，不上传。清缓存即失，故备抄录之法于下。</p>' +
      '<div class="chips">' + (p.sf === '1' ? '' : '') + '<a class="chip" href="#/shelf?tab=fav">展卷 ▸</a></div>');
    h += card('批 注', '<div class="stat-num">' + noted.length + '<small>则</small></div>' +
      '<p class="card-note" style="margin-top:6px">读时点“批注”即可书写。<a href="#/shelf?tab=note" style="color:var(--azure)">查看 ▸</a></p>');
    h += card('近 读', '<div class="stat-num">' + hist.length + '<small>篇</small></div>' +
      '<p class="card-note" style="margin-top:6px">自动留下的阅读次序，最多四十篇。<a href="#/shelf?tab=hist" style="color:var(--azure)">查看 ▸</a></p>');
    h += '</div>';
    h += sec('设定', 'PREFS', card('',
      '<table class="tb"><tbody>' +
      [['tr', '繁体显示', SG.prefs.trad ? '繁' : '简'], ['vert', '篇章竖排', SG.prefs.vert ? '竖' : '横'],
      ['rec', '背诵遮字', ['关', '遮三成', '遮半数', '全遮'][SG.prefs.recite]],
      ['th', '明暗', (document.documentElement.dataset.theme === 'dark' ? '夜' : '昼')]]
        .map(function (x) { return '<tr><td>' + x[1] + '</td><td style="text-align:right"><button class="btn sm" data-pref="' + x[0] + '">' + x[2] + '</button></td></tr>'; }).join('') +
      '</tbody></table>' +
      '<div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="btn sm" data-pref="export">抄录备份（导出）</button>' +
      '<button class="btn sm" data-pref="import">自备份恢复</button>' +
      '<button class="btn sm" data-pref="wipe">尽撤收藏批注</button></div>' +
      '<p class="card-note" style="margin-top:10px">备份会下载一个 JSON 到你自己的电脑，含收藏与批注。</p>'),
      '本页一切只存于你这台电脑。整包用法、检索语法、常见疑问，见同一文件夹里的〈使用说明.md〉。');
    var tab = p.tab;
    if (tab === 'fav' || tab === 'note' || tab === 'hist') {
      var ids = tab === 'fav' ? fav : tab === 'hist' ? hist : noted.map(Number);
      var items = ids.map(function (x) { return SG.rows[x]; }).filter(Boolean);
      h += sec(tab === 'fav' ? '所 藏' : tab === 'hist' ? '近 读' : '批 注', 'MY ' + tab.toUpperCase(),
        tab === 'note'
          ? '<div>' + noted.map(function (k) {
            var r = SG.rows[k];
            return '<article class="sresult" data-open="' + k + '"><div class="rt">' + esc(SG.tr(r[1])) + '<span class="au">' + esc(SG.tr(SG.auName(r[2]))) + '</span></div>' +
              '<div class="rx" style="white-space:pre-wrap">' + esc(SG.tr(SG.notes[k])) + '</div></article>';
          }).join('') + '</div>'
          : (items.length ? '<div class="plist">' + items.map(function (r) { return SG.pcard(r); }).join('') + '</div>' : '<div class="empty">尚空。读到合意之篇，点“☆ 入藏”即可。</div>'),
        tab === 'fav' ? '<a class="btn sm" href="#/shelf">返回</a>' : '<a class="btn sm" href="#/shelf">返回</a>');
    }
    return h;
  };
  V.shelfAfter = function () {
    document.querySelectorAll('[data-pref]').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.pref;
        if (k === 'tr') SG.prefs.trad = !SG.prefs.trad;
        if (k === 'vert') SG.prefs.vert = !SG.prefs.vert;
        if (k === 'rec') SG.prefs.recite = (SG.prefs.recite + 1) % 4;
        if (k === 'th') SG.prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        if (k === 'export') {
          var data = JSON.stringify({ fav: SG.fav, notes: SG.notes, hist: SG.hist, prefs: SG.prefs }, null, 1);
          var a = document.createElement('a');
          a.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(data);
          a.download = '诗词古文观止-我的批注.json'; a.click();
          SG.toast('已导出到下载文件夹'); return;
        }
        if (k === 'import') {
          var i = document.createElement('input'); i.type = 'file'; i.accept = '.json';
          i.onchange = function () {
            var f = i.files[0]; if (!f) return;
            var rd = new FileReader();
            rd.onload = function () {
              try {
                var o = JSON.parse(rd.result);
                if (o.fav) { SG.fav = o.fav; SG.favSet = {}; SG.fav.forEach(function (x) { SG.favSet[x] = 1; }); }
                if (o.notes) SG.notes = o.notes;
                if (o.hist) SG.hist = o.hist;
                localStorage.setItem('sg.fav', JSON.stringify(SG.fav));
                localStorage.setItem('sg.notes', JSON.stringify(SG.notes));
                localStorage.setItem('sg.hist', JSON.stringify(SG.hist));
                SG.toast('已恢复'); render();
              } catch (e) { SG.toast('此文件读不得'); }
            };
            rd.readAsText(f);
          };
          i.click(); return;
        }
        if (k === 'wipe') {
          if (!confirm('撤销全部收藏与批注？此步不可回。')) return;
          SG.fav = []; SG.favSet = {}; SG.notes = {}; SG.hist = [];
          ['fav', 'notes', 'hist'].forEach(function (n) { localStorage.removeItem('sg.' + n); });
          SG.toast('已撤尽');
        }
        SG.savePrefs(); applyTheme(); render();
      };
    });
  };

  /* ══════════ 启动 ══════════ */
  function boot() {
    SG.M = SG.meta;
    SG.loadJs("data/s2t.js").catch(function () {});
    applyTheme();
    var tot = SG.M.tot;
    $('#corpusTag').textContent = tot[0].toLocaleString() + ' 篇 · ' + num(tot[1]) + '字 · ' + tot[2].toLocaleString() + ' 位作者 · ' + SG.M.books.length + ' 部典籍';
    $('#footStat').textContent = '先秦 — 清 · 诗 ' + num(SG.M.genre[0][3]) + ' / 词 ' + num(SG.M.genre[1][3]) + ' / 曲 ' + num(SG.M.genre[2][3]);
    var fill = $('#loadbarFill');
    $('#btnTheme').onclick = function () {
      SG.prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      SG.savePrefs(); applyTheme();
    };
    $('#btnRandom').onclick = function () { SG.reader.open(Math.floor(Math.random() * tot[0])); };
    SG.reader.bind();
    window.addEventListener('hashchange', render);
    SG.boot(function (pr) {
      var cov = pr.phase === 'idx' ? pr.done / pr.total * .2 : .2 + pr.done / pr.total * .8;
      fill.style.width = (cov * 100).toFixed(1) + '%';
      if (pr.phase === 'idx' && pr.done === pr.total) render();
      if (pr.phase === 'text' && (pr.done === 40 || pr.fin) && !SG.reader.id) render();
      if (pr.fin) { setTimeout(function () { fill.style.opacity = 0; }, 500); }
    }).then(function () { });
    render();
    /* 索引到位即可先渲染一次 */
    var iv = setInterval(function () {
      /* deploy-b fix: wait for all index shards before first overview render */
      if (SG.rows.length >= SG.M.tot[0]) { clearInterval(iv); render(); }
    }, 120);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window);
