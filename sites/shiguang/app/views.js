/* ════════ 视图层 ════════ */
(function (root) {
  var SG = root.SG = root.SG || {};
  var V = SG.views = {};
  var esc = SG.ch.esc, num = SG.ch.num;

  /* —— 小工具 —— */
  function S(id) { return SG.M.styles[id]; }
  function tr(s) { return SG.prefs.trad && SG.toT && s ? SG.toT(s) : s; }
  SG.tr = tr;
  function url(extra) {
    var p = SG.route.p, q = [];
    for (var k in p) q.push(k + '=' + encodeURIComponent(p[k]));
    for (k in extra) if (extra[k] === '' || extra[k] == null) q = q.filter(function (x) { return x.indexOf(k + '=') !== 0; });
    else q.push(k + '=' + encodeURIComponent(extra[k]));
    return '#/' + SG.route.view + '?' + q.join('&');
  }
  SG.url = url;
  function card(title, inner, o) {
    o = o || {};
    return '<section class="card ' + (o.cls || '') + '"' + (o.style ? ' style="' + o.style + '"' : '') + '>' +
      (title ? '<div class="card-title"><span>' + esc(title) + '</span>' + (o.hint ? '<span class="hint">' + o.hint + '</span>' : '') + '</div>' : '') +
      (o.note ? '<p class="card-note">' + o.note + '</p>' : '') + inner + '</section>';
  }
  function sec(title, en, inner, note) {
    return '<h2 class="sec"><span>' + esc(title) + '</span><span class="rule"></span><span class="en">' + (en || '') + '</span></h2>' +
      (note ? '<p class="sub">' + note + '</p>' : '') + inner;
  }
  function chips(items, o) {
    var p = SG.route.p, out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], on = String(p[o.key]) === String(it[0]);
      out.push('<a class="chip' + (on ? ' on' : '') + '" href="' + url(setk(o.key, on ? '' : it[0])) + '"' +
        (it[3] ? ' style="border-color:' + it[3] + '55"' : '') + '>' + esc(it[1]) +
        (it[2] != null ? ' <span class="n">' + num(it[2]) + '</span>' : '') + '</a>');
    }
    return '<div class="chips">' + out.join('') + '</div>';
  }
  function setk(k, v) { var o = {}; o[k] = v; return o; }
  function stylesOf(r) {
    var a = r[6].split('.').filter(Boolean), out = [];
    for (var i = 0; i < a.length; i++) {
      var s = S(+a[i]);
      out.push('<a class="tag s" href="#/browse?s=' + a[i] + '" style="background:' + s[2] + '18;color:' + s[2] + '">' + tr(s[1]) + '</a>');
    }
    return out.join('');
  }
  function pcard(r) {
    var a = SG.au(r[2]);
    return '<article class="pcard" data-open="' + r[0] + '">' +
      '<span class="cnt">' + r[9] + '字</span>' +
      '<h4>' + esc(tr(r[1])) + '</h4>' +
      '<div class="meta"><b>' + esc(tr(a ? a.n : '佚名')) + '</b><span>' + esc(tr(SG.dynName(r[5]))) + '</span><span>' +
      esc(tr(SG.bookName(r[3]))) + '</span>' + (r[10] ? '<span>' + esc(tr(SG.subName(r[10]))) + '</span>' : '') + '</div>' +
      '<div class="excerpt">' + esc(tr((SG.rawText(r[0]) || '　').replace(/\n/g, ' '))) + '</div>' +
      '<div class="tags">' + stylesOf(r) + '</div></article>';
  }
  SG.pcard = pcard;
  SG.card = card;
  SG.sec = sec;
  function listBlock(rows, page, per) {
    per = per || 24;
    var a = rows.slice((page - 1) * per, page * per), h = [];
    for (var i = 0; i < a.length; i++) h.push(pcard(a[i]));
    return '<div class="plist">' + (h.join('') || '<div class="empty">无匹配之作</div>') + '</div>' + pager(rows.length, page, per);
  }
  function pager(total, page, per) {
    var np = Math.max(1, Math.ceil(total / per));
    if (np < 2) return '';
    function L(n) { return '<a class="btn sm' + (n === page ? ' solid' : '') + '" href="' + url({ pg: n }) + '">' + n + '</a>'; }
    var out = [];
    out.push(L(Math.max(1, page - 1)));
    var s = Math.max(1, Math.min(page - 2, np - 4)), e = Math.min(np, s + 4);
    if (s > 1) out.push(L(1) + '<span class="pg">…</span>');
    for (var i = s; i <= e; i++) out.push(L(i));
    if (e < np) out.push('<span class="pg">…</span>' + L(np));
    out.push(L(Math.min(np, page + 1)));
    return '<div class="pager">' + out.join('') + '<span class="pg">／ 共 ' + num(total) + ' 篇</span></div>';
  }

  /* ══════════ 总览 ══════════ */
  V.overview = function () {
    var M = SG.M, t = M.tot, p = SG.route.p, pg = +p.pg || 1;
    var daily = SG.daily = SG.daily != null ? SG.daily : (SG.daily = (Date.now() / 86400000 | 0) % t[0]);
    var genre = [], dyn = [], books = [];
    for (var i = 0; i < M.genre.length; i++) genre.push([M.genre[i][1], M.genre[i][3], ['#a8322a', '#2f6a72', '#96703a', '#6b4f7a', '#4f7a52', '#b8607f', '#8b8172'][i % 7]]);
    for (i = 0; i < M.dyn.length; i++) dyn.push([M.dyn[i][1], M.dyn[i][5], ['#8b8172', '#b8607f', '#4f7a52', '#a8322a', '#2f6a72', '#96703a', '#6b4f7a'][i % 7]]);
    for (i = 0; i < M.books.length; i++) if (M.books[i][6] > 8) books.push([M.books[i][1], M.books[i][6], null, i]);
    var st = M.styles.slice().map(function (x, i) { return [x[1], x[4], x[2], i]; }).sort(function (a, b) { return b[1] - a[1]; });
    var au = [];
    for (i = 0; i < Math.min(14, M.authors.length); i++) {
      var A = M.authors[i];
      if (A.c < 40) continue;
      au.push([A.n, A.c, null, 'a=' + i]);
    }
    var h = '';
    h += '<section class="card hero-ink"><div class="daily"><div>' +
      '<div class="daily-t"><span class="big">' + esc(tr(SG.rowTitle(daily))) + '</span>' + esc(tr(SG.rowAuthor(daily))) +
      '　' + esc(tr(SG.dynName(SG.rows[daily][5]))) + ' · ' + esc(tr(SG.bookName(SG.rows[daily][3]))) + '</div>' +
      '<div class="rd-text" style="font-size:16.5px;line-height:2.2;margin-top:10px">' + SG.textPreview(daily, 4) + '</div></div>' +
      '<div style="text-align:right">' +
      '<div class="stat-lb">今 日 一 首</div>' +
      '<div style="margin:12px 0 16px">' + SG.ch.radar(SG.emAvg([SG.rows[daily]]), M.emotions.map(function (e) { return e[1]; }), { w: 190, h: 170 }) + '</div>' +
      '<a class="btn solid" href="#/" data-open="' + daily + '">展卷 read</a> ' +
      '<a class="btn" href="' + url({ pg: pg + 1, d: '' }) + '" data-rand="1">换一首</a>' +
      '</div></div></section>';

    h += '<div class="grid g-5" style="margin-top:16px">' +
      [['篇', num(t[0]), '自先秦至清'], ['字', num(t[1]), '约 ' + (t[1] / 10000).toFixed(0) + ' 万言'],
      ['位', num(t[2]), '具名作者'], ['部', String(M.books.length), '典籍出处'],
      ['体', '22', '风格类型']]
        .map(function (x) { return card('', '<div class="stat-num">' + x[1] + '<small>' + x[0] + '</small></div><div class="stat-lb">' + x[2] + '</div>', { cls: 'tight' }); }).join('') + '</div>';

    h += sec('时代长河', 'TIMELINE', card('', SG.ch.timeline(M.dyn, { h: 220 }),
      { note: '条宽示年代跨度，条高示现存篇数（开方比例）。点按其下即入该代之目录。' }), '');
    h += '<div class="grid g-2" style="margin-top:16px">' +
      card('体裁之属', SG.ch.donut(genre, { nav: function (x) { return 'g=' + M.genre.findIndex(function (y) { return y[1] === x[0]; }); }, center: t[0], centerLabel: '篇' }),
        { hint: '诗·词·曲·赋·文·经·蒙' }) +
      card('典籍分布', SG.ch.bars(books.slice(0, 12), { nav: function (x) { return 'b=' + x[3]; }, unit: ' 篇' }),
        { hint: '点按即入该书' }) + '</div>';
    h += '<div class="grid g-2" style="margin-top:16px">' +
      card('名家之冠', SG.ch.bars(au, { nav: function (x) { return x[3]; }, unit: ' 篇' }), { hint: '现存可考之作' }) +
      card('风格之盛', (function () {
        var items = st.slice(0, 10).map(function (x) { return [x[0], x[1], null, x[2]]; });
        return SG.ch.bars(items, { nav: function (x) { return 's=' + st.slice(0, 10)[items.indexOf(x)][3]; }, unit: ' 篇' });
      })(), { hint: '算法判定的首要风格' }) + '</div>';

    h += sec('风格 · 朝代', 'STYLE × DYNASTY', card('', SG.ch.heat(M.dynStyle, M.styles.map(function (x) { return x[1]; }), M.dyn.map(function (x) { return x[1]; }), { labelW: 74 }),
      { note: '每格为某朝某派之篇数，色深者众。可由此看出“边塞盛于唐、长调盛于宋”一类的消长。' }));
    h += '<div class="grid g-2" style="margin-top:16px">' +
      card('意象', SG.ch.cloud(M.topIm.slice(0, 34), { nav: function (x) { return 'im=' + encodeURIComponent(x[0]); } }),
        { hint: '月·酒·花·柳·舟·钟鼓' }) +
      card('字频', SG.ch.cloud(SG.commonChars(M.topChar), { nav: function (x) { return 'q=' + encodeURIComponent(x[0]); } }),
        { hint: '已剔除虚字' }) + '</div>';
    h += sec('随机披阅', 'SAMPLE', '<div class="quickbar">' + chips([
      ['1', '豪放之作', st[0][1]], ['3', '婉约之作', st[1][1]]], { key: 'x' }) + '</div>' +
      listBlock(SG.filter({ sort: 'random' }).slice(0, 12), 1, 12), '以下十二篇每换一页即不同，点开可阅全文。');
    return h;
  };

  /* ══════════ 分类浏览 ══════════ */
  V.browse = function () {
    var M = SG.M, p = SG.route.p, pg = +p.pg || 1, per = 24;
    var rows = SG.filter(p);
    var h = '';
    /* 分面侧栏 */
    var facetGroups = [
      ['朝代', 'd', M.dyn.map(function (x, i) { return [i, x[1], x[5]]; })],
      ['体裁', 'g', M.genre.map(function (x, i) { return [i, x[1], x[3]]; })],
      ['典籍', 'b', M.books.map(function (x, i) { return [i, x[1], x[6]]; }).filter(function (x) { return x[2]; })],
      ['风格', 's', M.styles.map(function (x, i) { return [i, x[1], x[4], x[2]]; })],      ['选本', 'l', M.sel.map(function (x, i) { return [i + 1, x, M.selCount[i]]; })],
      ['形体', 'k', M.topSg.map(function (x) { return [x[0], SG.sgName(x[0]) || x[0], x[1][0]]; })],
      ['词曲牌', 't', M.topPai.slice(0, 40).map(function (x) { return [x[0], SG.subName(x[0]), x[1][0]]; })]
    ];
    var side = '<div class="tabs">';
    var FOPEN = SG._facetOpen;
    for (var gi = 0; gi < facetGroups.length; gi++) {
      var g = facetGroups[gi];
      side += '<div class="grp">' + g[0] + '</div>';
      var cur = p[g[1]] != null ? String(p[g[1]]) : null;
      var open = cur != null || g[1] === 'd' || g[1] === 'g' || g[1] === 's' || FOPEN[g[1]];
      var lim = open ? g[2].length : Math.min(6, g[2].length);
      for (var i = 0; i < lim; i++) {
        var it = g[2][i], on = cur === String(it[0]);
        side += '<button' + (on ? ' class="on"' : '') + ' data-facet="' + g[1] + ':' + it[0] + '"' +
          (it[3] ? ' style="color:' + (on ? '#fff' : it[3]) + '"' : '') + '><span>' + esc(tr(it[1])) + '</span><span class="n">' + num(it[2]) + '</span></button>';
      }
      if (!open && g[2].length > lim) side += '<button data-more="' + g[1] + '" style="color:var(--ink4);font-size:11.5px">展开全文 ' + (g[2].length - lim) + ' 项 ▾</button>';
      else if (FOPEN[g[1]] && cur == null) side += '<button data-less="' + g[1] + '" style="color:var(--ink4);font-size:11.5px">收起 ▴</button>';
    }
    side += '</div>';

    /* 顶部条件条 */
    var crumb = [];
    var names = { d: '朝代', g: '体裁', b: '典籍', s: '风格', l: '选本', k: '形体', t: '调名', a: '作者', im: '意象', q: '关键词' };
    for (var k in names) if (p[k] != null && p[k] !== '') {
      var label = k === 'd' ? SG.dynName(+p[k]) : k === 'g' ? SG.genreName(+p[k]) : k === 'b' ? SG.bookName(+p[k]) :
        k === 's' ? SG.styleName(+p[k]) : k === 'l' ? SG.selName(+p[k]) : k === 'k' ? SG.sgName(+p[k]) :
          k === 't' ? SG.subName(+p[k]) : k === 'a' ? SG.auName(+p[k]) : p[k];
      crumb.push('<span class="chip on" style="cursor:default">' + esc(names[k]) + '·' + esc(tr(label)) +
        '<a href="' + url(setk(k, '')) + '" style="color:inherit;opacity:.75;text-decoration:none">✕</a></span>');
    }
    if (!crumb.length) crumb.push('<span class="chip">未设条件 · 全库 ' + num(SG.M.tot[0]) + ' 篇</span>');

    h += '<div class="facets">' + crumb.join('') + '<span class="facet">共 <b style="font-family:var(--kai);font-size:16px">' + num(rows.length) + '</b> 篇</span>' +
      '<span style="flex:1"></span>' +
      '<span class="facet">排序 ' + ['chrono:依时代', 'len:长篇先', 'elen:短篇先', 'random:随机'].map(function (x) {
        var a = x.split(':');
        return '<a class="chip' + ((p.sort || 'chrono') === a[0] ? ' on' : '') + '" href="' + url({ sort: a[0], pg: '' }) + '">' + a[1] + '</a>';
      }).join(' ') + '</span></div>';

    if (p.s != null && p.s !== '') {
      var stl = S(+p.s);
      h += card('', '<div class="card-title"><span style="color:' + stl[2] + ';font-size:18px">' + esc(tr(stl[1])) + '</span>' +
        '<span class="hint">' + num(rows.length) + ' 篇 · 占全库 ' + (rows.length / M.tot[0] * 100).toFixed(1) + '%</span></div>' +
        '<p class="card-note" style="margin:6px 0 8px">' + esc(tr(stl[3])) + '</p>' +
        SG.ch.radar(SG.emAvg(rows), M.emotions.map(function (e) { return e[1]; }), { w: 200, h: 176, color: stl[2] + '22', stroke: stl[2] }), { cls: 'hero-ink' });
    }
    h += '<div class="split">' + side + '<div>' + listBlock(rows, pg, per) + '</div></div>';
    return h;
  };

  /* ══════════ 风格 ══════════ */
  V.style = function () {
    var M = SG.M, p = SG.route.p;
    if (p.s != null && p.s !== '') return V.browse();
    var byAu = {};
    for (var i = 0; i < M.styles.length; i++) byAu[i] = [];
    var h = '<p class="sub">风格由篇中语汇、题目、词牌三者合参而得，并附情感六维与代表篇目。判读非出于人工标注，聊备一格。</p><div class="grid g-3">';
    for (i = 0; i < M.styles.length; i++) {
      var s = M.styles[i], sample = SG.filter({ s: String(i) }).slice(0, 5);
      var names = [];
      for (var j = 0; j < sample.length; j++) names.push(SG.rows[sample[j][0]] ? esc(tr(sample[j][1])) : '');
      h += '<article class="book" data-nav="s=' + i + '" style="--c:' + s[2] + '">' +
        '<h4 style="color:' + s[2] + '">' + esc(tr(s[1])) + '<span style="font-family:var(--mono);font-size:10.5px;color:var(--ink4);margin-left:8px">' + num(s[4]) + '</span></h4>' +
        '<p>' + esc(tr(s[3])) + '</p>' +
        '<div style="margin-top:10px" class="chips">' + names.map(function (x) { return '<span class="tag" style="font-size:11px;padding:1px 7px;border-radius:999px;background:var(--paper3);color:var(--ink3)">' + x + '</span>'; }).join('') + '</div>' +
        '<div class="bm"><span>入此派者 ' + num(s[4]) + ' 篇</span><span style="color:' + s[2] + '">浏览 →</span></div>' +
        '<i style="position:absolute;right:-16px;top:-16px;width:66px;height:66px;border-radius:50%;background:' + s[2] + ';opacity:.09"></i></article>';
    }
    h += '</div>';
    h += sec('流派消长', 'EVOLUTION', card('', SG.ch.heat(M.dynStyle, M.styles.map(function (x) { return x[1]; }), M.dyn.map(function (x) { return x[1]; }), { labelW: 74 }),
      { note: '横为风格，纵为朝代。' }));
    return h;
  };

  /* ══════════ 作家 ══════════ */
  V.authors = function () {
    var M = SG.M, p = SG.route.p, per = 30, pg = +p.pg || 1;
    if (p.a != null && p.a !== '') return V.author(+p.a);
    var kw = (p.q || '').trim(), list = M.authors;
    if (kw) list = list.filter(function (a, i) { return a.n.indexOf(tr(kw)) >= 0 || a.n.indexOf(kw) >= 0; });
    var by = p.by === 'c' ? 'c' : p.by === 'w' ? 'w' : 'rank';
    if (by === 'c') list = list.slice().sort(function (a, b) { return b.c - a.c; });
    if (by === 'w') list = list.slice().sort(function (a, b) { return b.w - a.w; });
    var lq = p.q || SG._liveQ || '';
    if (lq) list = list.filter(function (a) { return a.n.indexOf(lq) >= 0; });
    var rows = '';
    var idx = list.slice((pg - 1) * per, pg * per);
    for (var i = 0; i < idx.length; i++) {
      var a = idx[i], ai = M.authors.indexOf(a), mx = Math.max.apply(null, a.st) || 1, top = [];
      for (var j = 0; j < a.st.length; j++) if (a.st[j] > mx * .18) top.push([M.styles[j][1], a.st[j], null, M.styles[j][2]]);
      top.sort(function (x, y) { return y[1] - x[1]; });
      rows += '<tr data-nav="a=' + ai + '" class="hit"><td><b style="font-family:var(--kai);font-size:15.5px">' + esc(tr(a.n)) + '</b>' +
        (a.bio ? '<div style="font-size:11.5px;color:var(--ink4);line-height:1.6;max-width:420px">' + esc(tr(a.bio.slice(0, 54))) + '…</div>' : '') + '</td>' +
        '<td>' + esc(tr(SG.dynName(a.d))) + '</td>' +
        '<td class="num">' + num(a.c) + '</td><td class="num">' + num(a.w) + '</td>' +
        '<td class="bar-cell"><i style="width:' + Math.min(100, a.c / (M.authors[0].c / 100)) + '%"></i><span>' +
        top.slice(0, 3).map(function (x) { return '<span style="color:' + x[3] + '">' + esc(tr(x[0])) + '</span>'; }).join(' · ') + '</span></td></tr>';
    }
    return '<div class="facets"><span class="facet">' + num(list.length) + ' 位</span>' +
      ['rank:以传世篇次', 'c:以现存篇数', 'w:以存字数'].map(function (x) {
        var q = x.split(':');
        return '<a class="chip' + ((p.by || 'rank') === q[0] ? ' on' : '') + '" href="' + url({ by: q[0], pg: '' }) + '">' + q[1] + '</a>';
      }).join(' ') + '<span class="facet">检索 <input class="btn" style="width:120px" data-liveq value="' + esc(lq) + '" placeholder="作者名"></span></div>' +
      '<table class="tb"><thead><tr><th>作家</th><th>朝代</th><th class="num">篇</th><th class="num">字</th><th>风格之冠</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="pager">' + pager(list.length, pg, per).replace(/<div class="pager">|<\/div>/g, '') + '</div>';
  };
  V.author = function (i) {
    var M = SG.M, a = M.authors[i], rows = SG.filter({ a: String(i) }), pg = +SG.route.p.pg || 1;
    var top = [];
    for (var j = 0; j < a.st.length; j++) if (a.st[j]) top.push([M.styles[j][1], a.st[j], null, M.styles[j][2]]);
    top.sort(function (x, y) { return y[1] - x[1]; });
    var sg = Object.keys(a.sg).map(function (k) { return [k, a.sg[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var books = Object.keys(a.bk).map(function (k) { return [M.books[+k][1], a.bk[k]]; }).sort(function (x, y) { return y[1] - x[1]; });
    var h = '<a class="btn sm" href="#/authors">← 返回作家</a>';
    h += '<section class="card hero-ink" style="margin-top:12px"><div class="card-title"><span style="font-family:var(--kai);font-size:24px">' +
      esc(tr(a.n)) + '</span><span class="hint">' + esc(tr(SG.dynName(a.d))) + '</span></div>' +
      '<div class="rd-meta"><span>' + num(a.c) + ' 篇</span><span>' + num(a.w) + ' 字</span><span>见于 ' + books.length + ' 部典籍</span></div>' +
      (a.bio ? '<p style="margin:12px 0 0;font-size:13.5px;color:var(--ink2);line-height:1.95">' + esc(tr(a.bio)) + '</p>' : '') +
      '<div style="margin-top:14px" class="chips">' + top.slice(0, 6).map(function (x) {
        return '<a class="chip" href="#/browse?a=' + i + '&s=' + M.styles.findIndex(function (s) { return s[1] === x[0]; }) + '">' + esc(tr(x[0])) + ' <span class="n">' + num(x[1]) + '</span></a>';
      }).join('') + '</div></section>';
    h += '<div class="grid g-3" style="margin-top:16px">' +
      card('风格谱', SG.ch.bars(top.slice(0, 7).map(function (x) { return [x[0], x[1], null, x[3]]; }), { unit: ' 篇' })) +
      card('形体', SG.ch.bars(sg.slice(0, 7), { unit: ' 篇' })) +
      card('出处', SG.ch.bars(books.slice(0, 7).map(function (x) { return [x[0], x[1]]; }), { unit: ' 篇' })) + '</div>';
    h += sec('作品', 'WORKS', listBlock(rows, pg, 24), '依时代先后排列。');
    return h;
  };

  /* ══════════ 检索 ══════════ */
  V.search = function () {
    var M = SG.M, p = SG.route.p, pg = +p.pg || 1, per = 20;
    var q = p.q || '';
    var parsed = SG.parseQuery(q);
    var keys = Object.keys(p);
    for (var i = 0; i < keys.length; i++) if (['d', 'g', 'b', 's', 'l', 'k', 't', 'a', 'im'].indexOf(keys[i]) >= 0 && p[keys[i]] != null) parsed[keys[i]] = String(p[keys[i]]);
    var res = q ? SG.search({ p: parsed }) : null;
    var h = '<div class="facets"><span class="facet">语法</span>' +
      ['作者:李白', '朝代:宋', '体裁:词', '风格:豪放', '词牌:水调歌头', '选本:千家诗', '意象:月', '书:楚辞'].map(function (x) {
        return '<a class="chip" href="#/search?q=' + encodeURIComponent(x) + '">' + esc(x) + '</a>';
      }).join('') + '</div>';
    if (!res) return h + '<div class="empty">请输入关键词。亦可径点篇名、语句、字面。<br><span style="font-size:12px;color:var(--ink4)">支持多词并列，以空格分</span></div>';
    var cov = SG.coverage();
    h += '<p class="sub">得 ' + num(res.total) + ' 篇' + (res.byText ? (cov < 1 ? '　<span style="color:var(--ochre)">正文载入 ' + (cov * 100).toFixed(0) + '%，此刻仅及已载入之部分</span>' : '') : '　（仅题名列下匹配）') + '</p>';
    var rows = res.ids.slice((pg - 1) * per, pg * per), out = '';
    for (i = 0; i < rows.length; i++) {
      var id = rows[i], r = SG.rows[id], sn = res.snip[id];
      var excerpt = sn ? SG.snippetFor(id, sn[0], parsed._bare) : '';
      out += '<article class="sresult" data-open="' + id + '">' +
        '<div class="rt">' + SG.hl(tr(r[1]), parsed._bare) + '<span class="au">' + esc(tr(SG.auName(r[2]))) + '　' + esc(tr(SG.dynName(r[5]))) + ' · ' + esc(tr(SG.bookName(r[3]))) + '</span></div>' +
        '<div class="rx">' + excerpt + '</div>' +
        '<div class="rf"><span>' + r[9] + ' 字</span>' + (r[10] ? '<span>调名 ' + esc(tr(SG.subName(r[10]))) + '</span>' : '') +
        '<span>' + r[6].split('.').filter(Boolean).slice(0, 3).map(function (x) { return esc(tr(SG.styleName(+x))); }).join(' / ') + '</span>' +
        '<span style="margin-left:auto">展开全文 →</span></div></article>';
    }
    return h + (out || '<div class="empty">无匹配。可少输几字，或改用“作者:”等限定。</div>') + pager(res.total, pg, per);
  };

  SG.coverage = function () { return SG.M ? Math.min(1, SG._loaded / SG.M.tot[5]) : 0; };
  SG.hl = function (s, terms) {
    var out = esc(s);
    for (var i = 0; i < (terms || []).length; i++) {
      var t = esc(terms[i]);
      if (!t) continue;
      out = out.split(t).join('<mark class="hl">' + t + '</mark>');
    }
    return out;
  };
  SG.snippetFor = function (id, pos, bare) {
    var txt = SG.rawText(id);
    if (txt == null) return '<span class="spin"></span>';
    var segs = txt.split('\n'), pick = '';
    for (var i = 0; i < segs.length; i++) for (var k = 0; k < bare.length; k++) if (segs[i].indexOf(bare[k]) >= 0) { pick = segs[i]; break; }
    if (!pick) { pick = SG.snippet(id, pos, bare, 20); }
    return SG.hl(tr(pick.slice(0, 110)), bare);
  };
  SG.rowTitle = function (id) { var r = SG.rows[id]; return r ? r[1] : ''; };
  SG.rowAuthor = function (id) { var r = SG.rows[id]; return r ? SG.auName(r[2]) : ''; };
  SG.commonChars = function (top) {
    var stop = '之一不其人有了我是大来上他地也子手之行有以無曰之乎者也矣焉哉而則其於';
    var out = [];
    for (var i = 0; i < top.length && out.length < 40; i++) {
      var c = top[i][0];
      if (stop.indexOf(c) >= 0 || /[〇\d]/.test(c)) continue;
      out.push([c, top[i][1]]);
    }
    return out;
  };
  SG.textPreview = function (id, maxLines) {
    var t = SG.rawText(id);
    if (t == null) return '<span class="spin"></span>';
    return t.split('\n').slice(0, maxLines || 4).map(function (l) { return '<span class="ln">' + esc(tr(l)) + '</span>'; }).join('');
  };
})(typeof window !== 'undefined' ? window : globalThis);
