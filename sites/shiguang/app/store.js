/* ════════ 数据层：分块装载 · 检索 · 本地藏书 ════════ */
(function (root) {
  var SG = root.SG = root.SG || {};
  var CH_SIZE = 300, IX_SIZE = 8000;

  SG.rows = [];          // 行号即篇 id
  SG._facetOpen = {};    // 分类页已展开的分面
  SG._chunk = {};        // ci -> {texts, notes}
  SG._loaded = 0;
  SG._waiting = {};

  /* —— 由 data/text/*.js 回调 —— */
  SG.idx = function (i, rows) {
    for (var k = 0; k < rows.length; k++) {
      var r = rows[k];
      r[6] = r[6] ? '.' + r[6] + '.' : '.';      // 风格集合（含全部三档）
      r[12] = r[12] ? '.' + r[12] + '.' : '.';  // 选本集合
      SG.rows[r[0]] = r;
    }
  };
  SG.text = function (ci, head, texts, notes) {
    SG._chunk[ci] = { texts: texts, notes: notes };
    SG._loaded++;
    var w = SG._waiting[ci];
    if (w) { delete SG._waiting[ci]; for (var i = 0; i < w.length; i++) w[i](); }
  };

  /* —— 动态装载 <script>，file:// 亦可 —— */
  function loadJs(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res;
      s.onerror = function () { rej(new Error('装载失败：' + src)); };
      document.head.appendChild(s);
    });
  }
  SG.loadJs = loadJs;

  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
  function ensureText(ci) {
    if (SG._chunk[ci]) return Promise.resolve();
    var w = SG._waiting[ci];
    if (w) return w.p;
    var dfr, pr = new Promise(function (res) { dfr = res; });
    SG._waiting[ci] = { p: pr, resolve: dfr };
    return loadJs('data/text/c' + pad(ci, 3) + '.js').then(function () {
      var q = SG._waiting[ci]; delete SG._waiting[ci];
      if (q) q.resolve();
    });
  }
  SG.ensureText = function (id) { return ensureText((id / CH_SIZE) | 0); };
  SG.ensureRange = function (from, count) {
    var a = [];
    for (var ci = (from / CH_SIZE) | 0, e = ((from + count - 1) / CH_SIZE) | 0; ci <= e; ci++) a.push(ensureText(ci));
    return Promise.all(a);
  };

  /* —— 引导：先索引，后正文 —— */
  SG.boot = function (onProgress) {
    var M = SG.M;
    var nI = Math.ceil(M.tot[0] / IX_SIZE), done = 0, seq = Promise.resolve();
    for (var i = 0; i < nI; i++) {
      (function (n) {
        seq = seq.then(function () {
          return loadJs('data/text/i' + pad(n, 2) + '.js').then(function () {
            done++; onProgress({ phase: 'idx', done: done, total: nI });
          });
        });
      })(i);
    }
    return seq.then(function () {
      SG.buildAux();
      var nC = M.chunks.length, batch = 0;
      function done() { onProgress({ phase: 'text', done: nC, total: nC, fin: true }); }
      function nextBatch() {
        if (batch >= nC) return void done();
        var a = [];
        for (var k = 0; k < 10 && batch + k < nC; k++) a.push(ensureText(batch + k));
        batch += a.length;
        return Promise.all(a).then(function () {
          onProgress({ phase: 'text', done: batch, total: nC });
          return (root.requestIdleCallback || function (f) { setTimeout(f, 9); })(nextBatch);
        });
      }
      nextBatch();
    });
  };

  /* —— 辅助索引：作者↔篇目、词牌、常用字 —— */
  SG.buildAux = function () {
    var byAu = SG.byAu = [], n = SG.rows.length;
    for (var i = 0; i < SG.M.authors.length; i++) byAu.push([]);
    for (i = 0; i < n; i++) { var r = SG.rows[i]; if (r) byAu[r[2]].push(i); }
    var imCount = SG.imCount = {};
    for (i = 0; i < n; i++) {
      var q = SG.rows[i]; if (!q) continue;
      for (var k = 0; k < q[8].length; k++) imCount[q[8][k]] = (imCount[q[8][k]] || 0) + 1;
    }
  };

  /* —— 读取正文 —— */
  SG.rawText = function (id) {
    var c = SG._chunk[(id / CH_SIZE) | 0];
    return c ? c.texts[id % CH_SIZE] || '' : null;
  };
  SG.rawNote = function (id) {
    var c = SG._chunk[(id / CH_SIZE) | 0];
    return c ? c.notes[id % CH_SIZE] || '' : null;
  };

  /* —— 元数据快捷方式 —— */
  SG.au = function (i) { return SG.M.authors[i]; };
  SG.auName = function (i) { var a = SG.M.authors[i]; return a ? a.n : '佚名'; };
  SG.styleName = function (i) { return SG.M.styles[i][1]; };
  SG.styleColor = function (i) { return SG.M.styles[i][2]; };
  SG.bookName = function (i) { return SG.M.books[i][1]; };
  SG.dynName = function (i) { return SG.M.dyn[i][1]; };
  SG.genreName = function (i) { return SG.M.genre[i][1]; };
  SG.subName = function (i) { return i ? SG.M.subs[i - 1] : ''; };
  SG.sgName = function (i) { return i ? SG.M.sgs[i - 1] : ''; };
  SG.selName = function (i) { return i ? SG.M.sel[i - 1] || '' : ''; };
  SG.plain = function (s) { return (s || '').replace(/[，。！？；：、,.!?;:"“”‘’《》〈〉（）()\s　\-—…·\n]+/g, ''); };

  /* ══════════ 筛选 · 排序 ══════════ */
  var FIELD = {
    g: 4, d: 5, b: 3, t: 10, k: 11, a: 2
  };
  /* p: {g,d,b,t,k,a,l,s,min,max,sort} —— 值为字符串或数组 */
  SG.filter = function (p) {
    var out = [], rows = SG.rows, n = rows.length, i, r;
    var set = {};
    for (var key in FIELD) if (p[key] != null && p[key] !== '') set[key] = String(p[key]).split(',');
    var st = p.s != null && p.s !== '' ? String(p.s).split(',') : null;
    var sl = p.l != null && p.l !== '' ? String(p.l).split(',') : null;
    var im = p.im ? String(p.im).split(',') : null;
    var lo = p.min | 0, hi = p.max ? +p.max : 1e9;
    var emax = p.emax != null ? +p.emax : null, emin = p.emin != null ? +p.emin : null, emi = p.emi;
    var hit, z;
    for (i = 0; i < n; i++) {
      r = rows[i]; if (!r) continue;
      var ok = true, k2;
      for (k2 in set) if (set[k2].indexOf(String(r[FIELD[k2]])) < 0) { ok = false; break; }
      if (!ok) continue;
      if (st) { hit = false; for (z = 0; z < st.length; z++) if (r[6].indexOf('.' + st[z] + '.') >= 0) { hit = true; break; } if (!hit) continue; }
      if (sl) { hit = false; for (z = 0; z < sl.length; z++) if (r[12].indexOf('.' + sl[z] + '.') >= 0) { hit = true; break; } if (!hit) continue; }
      if (im) { hit = false; for (z = 0; z < im.length; z++) if (r[8].indexOf(im[z]) >= 0) { hit = true; break; } if (!hit) continue; }
      if (r[9] < lo || r[9] > hi) continue;
      if (emi != null) { var v = +r[7][+emi]; if (emax != null && v > +emax) continue; if (emin != null && v < +emin) continue; }
      out.push(r);
    }
    var sort = p.sort || 'chrono';
    if (sort === 'len') out.sort(function (a, b) { return b[9] - a[9]; });
    else if (sort === 'elen') out.sort(function (a, b) { return a[9] - b[9]; });
    else if (sort === 'title') out.sort(function (a, b) { return a[1].localeCompare(b[1], 'zh'); });
    else if (sort === 'random') for (i = out.length - 1; i > 0; i--) { var j = (Math.random() * (i + 1)) | 0, t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  };

  /* 汇总一批行的风格分布（供分面计数与图表复用） */
  SG.styleDist = function (rows) {
    var m = new Array(SG.M.styles.length).fill(0);
    for (var i = 0; i < rows.length; i++) {
      var a = rows[i][6].split('.'), j;
      for (j = 0; j < a.length; j++) if (a[j]) m[+a[j]]++;
    }
    return m;
  };
  SG.emAvg = function (rows) {
    var m = [0, 0, 0, 0, 0, 0];
    for (var i = 0; i < rows.length; i++) for (var j = 0; j < 6; j++) m[j] += +rows[i][7][j] || 0;
    for (j = 0; j < 6; j++) m[j] = rows.length ? +(m[j] / rows.length).toFixed(2) : 0;
    return m;
  };

  /* ══════════ 检索 ══════════ */
  var FIELD_ALIAS = {
    '作者': 'a', '家': 'a', '朝代': 'd', '代': 'd', '体裁': 'g', '类': 'g', '风格': 's', '味': 's',
    '书': 'b', '集': 'b', '典籍': 'b', '词牌': 't', '曲牌': 't', '调': 't', '调名': 't',
    '体': 'k', '子体裁': 'k', '形体': 'k',
    '选本': 'l', '意象': 'im', '题': 'ti', '字': 'txt', '篇': 'ti'
  };
  /* 单独一个词若恰是作家、风格、朝代、体裁、选本之名，径直当作筛选条件 */
  var _canon = null;
  function canonTable() {
    if (_canon) return _canon;
    var t = {}, i;
    for (i = 0; i < SG.M.styles.length; i++) t[SG.M.styles[i][1]] = ['s', i];
    for (i = 0; i < SG.M.dyn.length; i++) t[SG.M.dyn[i][1]] = ['d', i];
    for (i = 0; i < SG.M.genre.length; i++) t[SG.M.genre[i][1]] = ['g', i];
    for (i = 0; i < SG.M.sel.length; i++) t[SG.M.sel[i]] = ['l', i + 1];
    for (i = 0; i < SG.M.books.length; i++) t[SG.M.books[i][1]] = ['b', i];
    /* 常以一字代一朝代 */
    var DN = { xq: '先秦', hh: '两汉', wj: '魏晋南北朝', st: '隋唐五代', son: '宋', yua: '元', mm: '明清' };
    var di = {};
    for (i = 0; i < SG.M.dyn.length; i++) di[SG.M.dyn[i][1]] = i;
    var DAL = { 唐: 'st', 唐代: 'st', 初唐: 'st', 盛唐: 'st', 晚唐: 'st', 五代: 'st', 隋唐: 'st', 汉: 'hh', 两汉: 'hh', 西汉: 'hh', 东汉: 'hh', 魏晋: 'wj', 六朝: 'wj', 南北朝: 'wj', 先秦: 'xq', 战国: 'xq', 春秋: 'xq', 宋: 'son', 南宋: 'son', 北宋: 'son', 元: 'yua', 明: 'mm', 清: 'mm', 明清: 'mm' };
    for (var w in DAL) if (di[DN[DAL[w]]] != null) t[w] = ['d', di[DN[DAL[w]]]];
    for (i = 0; i < SG.M.authors.length; i++) t[SG.M.authors[i].n] = ['a', i];
    _canon = t; return t;
  }
  SG.parseQuery = function (q) {
    var p = {}, bare = [];
    function lookup(key, v) {
      var list = key === 's' ? SG.M.styles : key === 'd' ? SG.M.dyn : key === 'g' ? SG.M.genre :
        key === 'b' ? SG.M.books : null;
      var i;
      if (list) {
        for (i = 0; i < list.length; i++) if (String(list[i][1]) === v) return i;
        for (i = 0; i < list.length; i++) if (String(list[i][1]).indexOf(v) >= 0) return i;
        return null;
      }
      if (key === 'a') {
        for (i = 0; i < SG.M.authors.length; i++) if (SG.M.authors[i].n === v) return i;
        for (i = 0; i < SG.M.authors.length; i++) if (SG.M.authors[i].n.indexOf(v) >= 0) return i;
        return null;
      }
      var arr = key === 't' ? SG.M.subs : key === 'k' ? SG.M.sgs : SG.M.sel;
      for (i = 0; i < arr.length; i++) if (arr[i] === v) return i + 1;
      for (i = 0; i < arr.length; i++) if (arr[i] && arr[i].indexOf(v) >= 0) return i + 1;
      return null;
    }
    var rest = String(q || '').replace(/([^\s:：]+)[:：]\s*([^\s]+)/g, function (all, k, v) {
      var key = FIELD_ALIAS[k] || FIELD_ALIAS[k.replace(/名$/, '')];
      if (key === 'im') { p.im = (p.im ? p.im + ',' : '') + v; return ''; }
      if (key === 'ti' || key === 'txt') { bare.push(v); return ''; }
      if (!key || ['a', 'd', 'g', 'b', 's', 't', 'k', 'l'].indexOf(key) < 0) return all;
      var id = lookup(key, v);
      if (id == null) return all;
      p[key] = p[key] == null ? String(id) : p[key] + ',' + id;
      return '';
    });
    rest.split(/[\s,，、]+/).forEach(function (w) { if (w) bare.push(w); });
    var tb = canonTable(), keep = [];
    for (var bi = 0; bi < bare.length; bi++) {
      var c = tb[bare[bi]];
      if (c) p[c[0]] = p[c[0]] == null ? String(c[1]) : p[c[0]] + ',' + c[1];
      else keep.push(bare[bi]);
    }
    p._bare = keep;
    return p;
  };

  /* 全文检索：先以分面收窄，再比对去标点后的正文（跨逗号亦能命中） */
  var _plain = {};
  SG.plainText = function (id) {
    var ci = (id / CH_SIZE) | 0, c = SG._chunk[ci];
    if (!c) return null;
    var slot = _plain[ci] || (_plain[ci] = new Array(c.texts.length));
    var k = id % CH_SIZE;
    if (slot[k] === undefined) slot[k] = SG.plain(c.texts[k] || '');
    return slot[k];
  };
  SG.search = function (opts) {
    var p = opts.p || {}, bare = p._bare || [], rows = SG.filter(p);
    var out = { total: 0, ids: [], snip: {}, byText: bare.length > 0 }, i, k, z;
    if (!bare.length) { for (z = 0; z < rows.length; z++) out.ids.push(rows[z][0]); out.total = rows.length; return out; }
    var terms = [];
    for (k = 0; k < bare.length; k++) { var pl = SG.plain(bare[k]); if (pl) terms.push(pl); }
    if (!terms.length) { for (z = 0; z < rows.length; z++) out.ids.push(rows[z][0]); out.total = rows.length; return out; }
    var hits = [];
    for (i = 0; i < rows.length; i++) {
      var r = rows[i], id = r[0], sc = 0, pos = -1, inTitle = true;
      for (k = 0; k < bare.length; k++) if (r[1].indexOf(bare[k]) < 0) { inTitle = false; break; }
      if (inTitle) { hits.push([id, 12, -1]); continue; }
      var txt = SG.plainText(id);
      if (txt == null) continue;
      var ok = true;
      for (k = 0; k < terms.length; k++) {
        var q = txt.indexOf(terms[k]);
        if (q < 0) { ok = false; break; }
        sc += 2; if (pos < 0) pos = q;
      }
      if (!ok) continue;
      hits.push([id, sc + (r[9] < 300 ? 1 : 0), pos]);
    }
    if (opts.sortRel !== false) hits.sort(function (a, b) { return b[1] - a[1] || a[0] - b[0]; });
    out.total = hits.length;
    for (i = 0; i < hits.length; i++) { out.ids.push(hits[i][0]); out.snip[hits[i][0]] = [hits[i][2], hits[i][1]]; }
    return out;
  };

  /* 由“去标点后的偏移”回推原文，截一段上下文 */
  var NOTC = /[，。！？；：、,.!?;:"“”‘’《》〈〉（）()\s　\-—…·]/;
  SG.snippet = function (id, pos, terms, rad) {
    var txt = SG.rawText(id) || '';
    if (pos < 0) return txt.replace(/\n/g, ' ').slice(0, 70);
    rad = rad || 26;
    var count = 0, srcPos = 0;
    for (var i = 0; i < txt.length; i++) {
      if (NOTC.test(txt[i])) continue;
      if (count === pos) { srcPos = i; break; }
      count++;
    }
    var a = Math.max(0, srcPos - rad), b = Math.min(txt.length, srcPos + rad * 2);
    return (a > 0 ? '…' : '') + txt.slice(a, b).replace(/\n/g, ' ') + (b < txt.length ? '…' : '');
  };

  /* ══════════ 本地藏书 · 偏好 ══════════ */
  function read(k, d) { try { var v = localStorage.getItem('sg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem('sg.' + k, JSON.stringify(v)); } catch (e) { } }
  SG.prefs = read('prefs', { theme: '', trad: false, vert: true, recite: 0 });
  SG.savePrefs = function () { write('prefs', SG.prefs); };
  SG.fav = read('fav', []);
  SG.favSet = {}; for (var fi = 0; fi < SG.fav.length; fi++) SG.favSet[SG.fav[fi]] = 1;
  SG.toggleFav = function (id) {
    if (SG.favSet[id]) { delete SG.favSet[id]; SG.fav = SG.fav.filter(function (x) { return x !== id; }); }
    else { SG.favSet[id] = 1; SG.fav.push(id); }
    write('fav', SG.fav); return !!SG.favSet[id];
  };
  SG.notes = read('notes', {});
  SG.setNote = function (id, v) { if (v) SG.notes[id] = v; else delete SG.notes[id]; write('notes', SG.notes); };
  SG.hist = read('hist', []);
  SG.pushHist = function (id) {
    SG.hist = [id].concat(SG.hist.filter(function (x) { return x !== id; })).slice(0, 40);
    write('hist', SG.hist);
  };

  /* 相似推荐：同风格 + 同意象 + 同作者 */
  SG.similar = function (id, n) {
    var r = SG.rows[id]; if (!r) return [];
    var mine = r[6], im = r[8] || [], sc = [];
    var cand = SG.byAu[r[2]] || [];
    var pool = cand.length > 12 ? cand.slice(0, 400).map(function (x) { return SG.rows[x]; }) : SG.rows;
    for (var i = 0; i < pool.length; i++) {
      var q = pool[i]; if (!q || q[0] === id) continue;
      var s = 0;
      if (q[2] === r[2]) s += 4;
      if (q[11] === r[11]) s += 1;
      for (var k = 0; k < im.length; k++) if (q[8].indexOf(im[k]) >= 0) s += 1.6;
      var a = mine.split('.'), b = q[6];
      for (k = 0; k < a.length; k++) if (a[k] && b.indexOf('.' + a[k] + '.') >= 0) s += k === 0 ? 5 : 2.2;
      if (s > 2) sc.push([q[0], s]);
      if (sc.length > 900 && pool !== SG.rows) break;
    }
    sc.sort(function (x, y) { return y[1] - x[1]; });
    return sc.slice(0, n || 6).map(function (x) { return x[0]; });
  };
})(typeof window !== 'undefined' ? window : globalThis);
