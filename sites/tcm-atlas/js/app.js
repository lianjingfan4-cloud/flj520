/* 本草方剂 · 科学核查手册 —— 交互逻辑（无依赖，可直接双击 index.html 打开） */
(function () {
  var T = window.TCM;
  var meta = T.meta;
  var NAM = T.naming;
  var herbIndex = NAM.buildIndex(T.herbs);

  var data = { herb: T.herbs, formula: T.formulas, topic: T.topics };
  var ids = { herb: {}, formula: {}, topic: {} };
  Object.keys(data).forEach(function (k) {
    data[k].forEach(function (x) { ids[k][x.id] = x; });
  });

  var RISK = { toxic: 1, banned: 1, ethics: 1 };
  var EV_ORDER = { A: 0, B: 1, C: 2, D: 3, E: 4 };

  var store = {
    get: function (k, d) {
      try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
    },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };

  var state = {
    part: 'herb',
    cat: null,
    sub: null,
    q: '',
    ev: new Set(),
    safety: new Set(),
    riskOnly: store.get('tcm.risk', false),
    sort: store.get('tcm.sort', 'tree'),
    view: null,
    open: new Set(),
    fav: store.get('tcm.fav', []),
    recent: store.get('tcm.recent', [])
  };

  var booted = false;

  var el = {
    tabs: document.getElementById('partTabs'),
    tree: document.getElementById('tree'),
    treeTitle: document.getElementById('treeTitle'),
    list: document.getElementById('list'),
    listTitle: document.getElementById('listTitle'),
    listMeta: document.getElementById('listMeta'),
    listEmpty: document.getElementById('listEmpty'),
    detail: document.getElementById('detail'),
    detailPane: document.getElementById('detailPane'),
    search: document.getElementById('search'),
    hint: document.getElementById('searchHint'),
    evChips: document.getElementById('evChips'),
    safetyChips: document.getElementById('safetyChips'),
    riskOnly: document.getElementById('riskOnly'),
    sortBy: document.getElementById('sortBy'),
    clearCat: document.getElementById('clearCat'),
    resetFilters: document.getElementById('resetFilters'),
    legend: document.getElementById('legendModal'),
    legendBody: document.getElementById('legendBody'),
    toast: document.getElementById('toast'),
    favCount: document.getElementById('favCount'),
    recentCount: document.getElementById('recentCount'),
    showFav: document.getElementById('showFav'),
    showRecent: document.getElementById('showRecent')
  };

  document.getElementById('siteTitle').textContent = meta.title;
  document.getElementById('siteSubtitle').textContent =
    '收录 ' + T.herbs.length + ' 味药材 · ' + T.formulas.length + ' 首方剂 · ' + T.topics.length +
    ' 个专题 · v' + meta.version;
  document.title = meta.title;

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function hl(s) {
    var t = esc(s);
    var q = state.q.trim();
    if (!q) return t;
    var needle = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    try {
      return t.replace(new RegExp('(' + needle + ')', 'gi'), '<mark>$1</mark>');
    } catch (e) { return t; }
  }
  function norm(s) { return String(s == null ? '' : s).toLowerCase(); }
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.hidden = true; }, 1600);
  }
  function arr(v) { return Array.isArray(v) ? v.join(' ') : (v || ''); }
  function hay(x) {
    return norm([x.name, x.title, x.pinyin, (x.alias || []).join(' '), x.cat, x.sub,
      arr(x.act), arr(x.use), arr(x.ind), arr(x.modern),
      x.verdict, x.works, x.lead, arr(x.sci), arr(x.myth),
      arr(x.warn), arr(x.risks), x.source, x.nature, x.dose].join(' '));
  }
  function matchesQuery(x) {
    var q = norm(state.q.trim());
    if (!q) return true;
    var h = hay(x);
    if (h.indexOf(q) >= 0) return true;
    var parts = q.split(/\s+/);
    return parts.length > 1 && parts.every(function (p) { return h.indexOf(p) >= 0; });
  }
  function relScore(x) {
    var q = norm(state.q.trim());
    var name = norm(x.name || x.title || '');
    if (!q) return 0;
    if (name === q) return 0;
    if (name.indexOf(q) === 0) return 1;
    if (name.indexOf(q) > 0) return 2;
    if (norm((x.alias || []).join(' ')).indexOf(q) >= 0) return 3;
    if (norm(x.pinyin).indexOf(q) >= 0) return 4;
    return 5;
  }
  function passFilters(x) {
    if (state.ev.size && !state.ev.has(x.ev)) return false;
    if (state.safety.size && !state.safety.has(x.safety)) return false;
    if (state.riskOnly && !(RISK[x.safety] || x.ev === 'E')) return false;
    return true;
  }
  function inView(list, key) {
    if (!state.view) return list;
    var want = state.view === 'fav' ? state.fav : state.recent;
    var set = new Set(want);
    return list.filter(function (x) { return set.has(key(x)); });
  }
  function sortList(list) {
    if (state.sort === 'risk') {
      return list.slice().sort(function (a, b) {
        return (EV_ORDER[b.ev] - EV_ORDER[a.ev]) || String(a.name || a.title).localeCompare(b.name || b.title, 'zh');
      });
    }
    if (state.sort === 'name') {
      return list.slice().sort(function (a, b) {
        return String(a.name || a.title).localeCompare(String(b.name || b.title), 'zh');
      });
    }
    return list;
  }
  function key(x) { return state.part + ':' + x.id; }

  /* ---------- 顶栏与筛选控件 ---------- */
  function renderTabs() {
    el.tabs.innerHTML = meta.parts.map(function (p) {
      return '<button class="part-btn" role="tab" data-part="' + p.id + '" aria-selected="' + (p.id === state.part) + '">' +
        p.icon + ' ' + esc(p.name) + '</button>';
    }).join('');
  }
  el.tabs.addEventListener('click', function (e) {
    var b = e.target.closest('.part-btn');
    if (!b) return;
    state.part = b.dataset.part;
    state.cat = state.sub = null;
    state.view = null;
    state.filterPart = null;
    renderTabs(); renderTree(); renderList(); syncViewButtons();
  });

  function chipRow(host, dict, set, order) {
    host.innerHTML = order.map(function (k) {
      var d = dict[k];
      return '<button class="chip' + (set.has(k) ? ' on' : '') + '" data-k="' + k + '" title="' + esc(d.desc || '') + '">' +
        esc(d.label || k) + '</button>';
    }).join('');
  }
  function renderChips() {
    chipRow(el.evChips, meta.evidence, state.ev, ['A', 'B', 'C', 'D', 'E']);
    chipRow(el.safetyChips, meta.safety, state.safety, ['ok', 'caution', 'toxic', 'ethics', 'banned']);
    el.riskOnly.checked = state.riskOnly;
    el.sortBy.value = state.sort;
  }
  el.evChips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    toggle(state.ev, b.dataset.k); renderChips(); renderList();
  });
  el.safetyChips.addEventListener('click', function (e) {
    var b = e.target.closest('.chip'); if (!b) return;
    toggle(state.safety, b.dataset.k); renderChips(); renderList();
  });
  function toggle(set, k) { set.has(k) ? set.delete(k) : set.add(k); }
  el.riskOnly.addEventListener('change', function () {
    state.riskOnly = this.checked; store.set('tcm.risk', state.riskOnly); renderTree(); renderList();
  });
  el.sortBy.addEventListener('change', function () {
    state.sort = this.value; store.set('tcm.sort', state.sort); renderList();
  });
  function clearCategory() {
    state.cat = state.sub = null; state.view = null; state.filterPart = null;
    syncViewButtons(); renderTree(); renderList();
  }
  el.clearCat.addEventListener('click', clearCategory);
  el.resetFilters.addEventListener('click', function () {
    state.q = ''; el.search.value = ''; el.hint.textContent = '';
    state.ev.clear(); state.safety.clear();
    state.riskOnly = false; el.riskOnly.checked = false; store.set('tcm.risk', false);
    clearCategory(); renderChips();
  });

  /* ---------- 分类树 ---------- */
  function treeSpec() {
    if (state.part === 'herb') return meta.herbTree;
    if (state.part === 'formula') return meta.formulaTree;
    var cats = [];
    T.topics.forEach(function (t) {
      var c = cats.filter(function (x) { return x.cat === t.cat; })[0];
      if (!c) cats.push({ cat: t.cat, items: [t] });
      else c.items.push(t);
    });
    return cats.map(function (c) { return { cat: c.cat, subs: c.items.map(function (t) { return { item: t }; }) }; });
  }
  function countFor(cat, sub) {
    return data[state.part].filter(function (x) {
      return x.cat === cat && (sub == null || x.sub === sub) && (!state.q || matchesQuery(x));
    }).length;
  }
  function renderTree() {
    var spec = treeSpec();
    var isTopic = state.part === 'topic';
    el.treeTitle.textContent = { herb: '药材分类（按功效）', formula: '方剂分类（按方义）', topic: '专题分类' }[state.part];
    el.tree.innerHTML = '<div class="leaf' + (!state.cat && !state.view ? ' active' : '') + '" data-all="1">' +
      '<span class="node-name">全部条目</span><span class="node-num">' +
      data[state.part].filter(function (x) { return passFilters(x) && (!state.q || matchesQuery(x)); }).length +
      '</span></div>' + spec.map(function (node) {
      var open = state.open.has(node.cat);
      var total = countFor(node.cat, null);
      var subs = node.subs.map(function (s) {
        var n, active, attrs;
        if (isTopic) {
          var item = s.item;
          n = 1;
          active = !!(state.link && state.link.kind === 'topic' && state.link.id === item.id);
          attrs = ' data-kind="topic" data-id="' + esc(item.id) + '"';
        } else {
          n = countFor(node.cat, s);
          if (state.q && !n) return '';
          active = state.cat === node.cat && state.sub === s;
          attrs = ' data-cat="' + esc(node.cat) + '" data-sub="' + esc(s) + '"';
        }
        var label = isTopic ? s.item.title : s;
        return '<div class="leaf' + (active ? ' active' : '') + '" data-cat="' + esc(node.cat) + '"' + attrs + '>' +
          '<span class="node-name">' + esc(label) + '</span><span class="node-num">' + n + '</span></div>';
      }).join('');
      return '<div class="node' + (open ? ' open' : '') + '">' +
        '<div class="node-row' + (state.cat === node.cat && !state.sub ? ' active' : '') + '" data-cat="' + esc(node.cat) + '" aria-expanded="' + open + '">' +
        '<span class="twisty" title="' + (open ? '折叠这一类' : '展开这一类') + '">▶</span>' +
        '<span class="node-name">' + esc(node.cat) + '</span>' +
        '<span class="node-num">' + total + '</span></div>' +
        '<div class="subs">' + subs + '</div></div>';
    }).join('');
  }
  el.tree.addEventListener('click', function (e) {
    var row = e.target.closest('.node-row');
    var leaf = e.target.closest('.leaf');
    if (row && e.target.closest('.twisty')) { toggleOpen(row.dataset.cat); return; }
    if (leaf) {
      if (leaf.dataset.all) {
        state.cat = state.sub = null; state.view = null; state.filterPart = state.part;
        syncViewButtons(); renderTree(); renderList(); return;
      }
      if (leaf.dataset.kind === 'topic') { go('topic', leaf.dataset.id); return; }
      state.cat = leaf.dataset.cat; state.sub = leaf.dataset.sub; state.view = null;
      state.filterPart = state.part;
      state.open.add(leaf.dataset.cat);
      syncViewButtons(); renderTree(); renderList();
      return;
    }
    if (row) {
      state.cat = row.dataset.cat; state.sub = null; state.view = null;
      state.filterPart = state.part;
      state.open.add(row.dataset.cat);
      syncViewButtons(); renderTree(); renderList();
    }
  });
  function toggleOpen(cat) {
    state.open.has(cat) ? state.open.delete(cat) : state.open.add(cat);
    renderTree();
  }
  document.getElementById('expandAll').addEventListener('click', function () {
    treeSpec().forEach(function (n) { state.open.add(n.cat); }); renderTree();
  });
  document.getElementById('collapseAll').addEventListener('click', function () {
    state.open.clear(); renderTree();
  });

  /* ---------- 列表 ---------- */
  function currentList() {
    if (state.q.trim()) {
      var all = data.herb.concat(data.formula, data.topic);
      var out = all.filter(function (x) {
        if (state.ev.size && !state.ev.has(x.ev)) return false;
        if (state.safety.size && !state.safety.has(x.safety)) return false;
        if (state.riskOnly && !(RISK[x.safety] || x.ev === 'E')) return false;
        return matchesQuery(x);
      });
      if (state.view) {
        var set = new Set(state.view === 'fav' ? state.fav : state.recent);
        out = out.filter(function (x) { return set.has(kindOf(x) + ':' + x.id); });
      }
      if (state.sort !== 'tree') return sortList(out);
      return out.sort(function (a, b) { return relScore(a) - relScore(b); });
    }
    var base = data[state.part].filter(function (x) {
      if (state.cat && x.cat !== state.cat) return false;
      if (state.sub && x.sub !== state.sub) return false;
      return passFilters(x);
    });
    return sortList(inView(base, key));
  }
  function kindOf(x) {
    if (x.verdict && x.nature) return 'herb';
    if (x.works) return 'formula';
    return 'topic';
  }
  function badgeRow(x) {
    var out = [];
    var kind = kindOf(x);
    if (kind === 'topic') out.push('<span class="badge">' + esc(x.cat) + ' · 专题</span>');
    if (kind === 'herb') out.push('<span class="badge">' + esc(x.cat) + ' · ' + esc(x.sub) + '</span>');
    if (kind === 'formula') out.push('<span class="badge">' + esc(x.cat) + ' · ' + esc(x.sub) + '</span>');
    if (x.ev) out.push('<span class="badge ev-' + x.ev + '" title="' + esc((meta.evidence[x.ev] || {}).desc || '') + '">' + meta.evidence[x.ev].label + '</span>');
    if (x.safety) out.push('<span class="badge s-' + x.safety + '" title="' + esc((meta.safety[x.safety] || {}).desc || '') + '">' + esc(meta.safety[x.safety].label) + '</span>');
    return out.length ? '<div class="badge-row">' + out.join('') + '</div>' : '';
  }
  function snippet(x) {
    var kind = kindOf(x);
    if (kind === 'topic') return x.lead;
    if (kind === 'formula') return x.works || arr(x.act) || arr(x.ind);
    return x.verdict || arr(x.act);
  }
  function renderList() {
    var list = currentList();
    var head;
    if (state.q.trim()) {
      head = '搜索：“' + state.q.trim() + '”';
    } else if (state.view === 'fav') {
      head = '我的收藏';
    } else if (state.view === 'recent') {
      head = '最近查看';
    } else {
      head = state.sub ? state.cat + ' · ' + state.sub : (state.cat || (meta.parts.filter(function (p) { return p.id === state.part; })[0] || {}).name);
    }
    el.listTitle.textContent = head;
    el.listMeta.textContent = list.length + ' 条' + (state.cat && state.q.trim() ? '（搜索跨三个部分）' : '');
    el.list.innerHTML = list.map(function (x) {
      var kind = kindOf(x);
      var k = kind + ':' + x.id;
      var active = state.link && state.link.kind === kind && state.link.id === x.id;
      var star = state.fav.indexOf(k) >= 0 ? ' <span class="star">★</span>' : '';
      var title = x.name || x.title;
      var subInfo = kind === 'topic' ? x.cat : (x.pinyin || '');
      return '<li class="item' + (active ? ' active' : '') + '" data-kind="' + kind + '" data-id="' + esc(x.id) + '">' +
        '<div class="item-top"><span class="item-name">' + hl(title) + star + '</span>' +
        '<span class="item-sub">' + esc(subInfo) + '</span></div>' +
        '<div class="item-line">' + hl(String(snippet(x) || '').slice(0, 110)) + '</div>' +
        badgeRow(x) + '</li>';
    }).join('');
    el.listEmpty.hidden = list.length > 0;
    el.clearCat.hidden = !(state.cat || state.sub);
  }
  el.list.addEventListener('click', function (e) {
    var li = e.target.closest('.item'); if (!li) return;
    go(li.dataset.kind, li.dataset.id);
  });

  /* ---------- 详情 ---------- */
  function markFav(k) { return state.fav.indexOf(k) >= 0; }
  function go(kind, id, noHash) {
    var x = ids[kind] && ids[kind][id];
    if (!x) return;
    state.part = kind;
    if (state.filterPart && state.filterPart !== kind) {
      state.cat = state.sub = null; state.filterPart = null;
    }
    state.link = { kind: kind, id: id };
    var rk = kind + ':' + id;
    state.recent = [rk].concat(state.recent.filter(function (v) { return v !== rk; })).slice(0, 14);
    store.set('tcm.recent', state.recent);
    if (!noHash && location.hash !== '#' + rk) location.hash = rk;
    if (x.cat) state.open.add(x.cat);
    renderTabs(); renderCounts(); renderTree(); renderList();
    revealInTree(x.cat);
    el.detail.innerHTML = kind === 'herb' ? herbHtml(x) : kind === 'formula' ? formulaHtml(x) : topicHtml(x);
    el.detailPane.scrollTop = 0;
    var active = el.list.querySelector('.item.active');
    if (active && active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    if (booted && el.detailPane.scrollIntoView && matchMedia('(max-width: 1180px)').matches) {
      el.detailPane.scrollIntoView({ block: 'start' });
    }
  }

  function revealInTree(cat) {
    if (!cat || !el.tree.scrollIntoView) return;
    var rows = el.tree.querySelectorAll('.node-row');
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].dataset.cat === cat && rows[i].scrollIntoView) {
        rows[i].scrollIntoView({ block: 'nearest' });
        return;
      }
    }
  }

  function positionOf() {
    var list = currentList(), pos = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === state.link.id && kindOf(list[i]) === state.link.kind) { pos = i; break; }
    }
    return { pos: pos, total: list.length, list: list };
  }
  function step(dir) {
    if (!state.link) return;
    var p = positionOf();
    if (p.pos < 0) { toast('当前条目不在左侧列表中'); return; }
    var n = p.list[p.pos + dir];
    if (!n) { toast(dir > 0 ? '已经是最后一条' : '已经是第一条'); return; }
    go(kindOf(n), n.id);
  }

  function renderCounts() {
    el.favCount.textContent = state.fav.length;
    el.recentCount.textContent = state.recent.length;
  }
  function syncViewButtons() {
    el.showFav.setAttribute('aria-pressed', String(state.view === 'fav'));
    el.showRecent.setAttribute('aria-pressed', String(state.view === 'recent'));
  }

  function headHtml(x, kind) {
    var k = kind + ':' + x.id;
    var title = x.name || x.title;
    var p = state.link && state.link.kind === kind && state.link.id === x.id ? positionOf() : { pos: -1, total: 0 };
    var nav = p.pos >= 0
      ? '<button class="ghost-btn" data-act="prev"' + (p.pos === 0 ? ' disabled' : '') + '>← 上一条</button>' +
      '<span class="pos">' + (p.pos + 1) + ' / ' + p.total + '</span>' +
      '<button class="ghost-btn" data-act="next"' + (p.pos >= p.total - 1 ? ' disabled' : '') + '>下一条 →</button>'
      : '';
    return '<div class="entry-headwrap"><div class="crumb"><a href="#' + kind + '">' + partName(kind) + '</a> › ' + esc(x.cat) +
      (x.sub ? ' › ' + esc(x.sub) : '') + '</div>' +
      '<div class="entry-head"><h2 class="entry-title">' + hl(title) + '</h2>' +
      (x.pinyin ? '<span class="pinyin">' + esc(x.pinyin) + '</span>' : '') +
      '<div class="head-actions">' + nav +
      '<button class="ghost-btn" data-act="fav">' + (markFav(k) ? '★ 已收藏' : '☆ 收藏') + '</button>' +
      '<button class="ghost-btn" data-act="print">打印/存 PDF</button>' +
      '</div></div></div>' + badgeRow(x) +
      (x.source ? '<div class="src">出处：' + esc(x.source) + '</div>' : '');
  }
  function partName(kind) {
    var p = meta.parts.filter(function (v) { return v.id === kind; })[0];
    return p ? p.name : kind;
  }
  function listBlock(items, cls) {
    if (!items || !items.length) return '';
    return '<ul class="dot ' + (cls || '') + '">' + items.map(function (t) { return '<li>' + hl(t) + '</li>'; }).join('') + '</ul>';
  }
  function blk(title, inner) { return '<section class="blk"><div class="blk-title">' + title + '</div>' + inner + '</section>'; }

  function herbHtml(h) {
    var formulas = formulasWith(h);
    return '<article>' + headHtml(h, 'herb') +
      '<div class="lead"><b>一句话评价：</b>' + hl(h.verdict) + '</div>' +
      blk('基本信息', '<dl class="kv">' +
        '<dt>类别</dt><dd>' + esc(h.cat) + ' · ' + esc(h.sub) + '</dd>' +
        (h.alias && h.alias.length ? '<dt>别名</dt><dd>' + h.alias.map(esc).join('、') + '</dd>' : '') +
        '<dt>性味归经</dt><dd>' + esc(h.nature) + '；归' + esc(h.chan) + '</dd>' +
        '<dt>功效</dt><dd>' + (h.act || []).map(esc).join('、') + '</dd>' +
        '<dt>常用主治</dt><dd>' + (h.use || []).map(esc).join('；') + '</dd>' +
        '<dt>药典剂量</dt><dd>' + esc(h.dose) + '</dd></dl>') +
      blk('成分与研究', listBlock(h.cons) + listBlock(h.find, 'modern')) +
      blk('科学在哪', listBlock(h.sci, 'science')) +
      blk('迷信与误传在哪', listBlock(h.myth, 'myth')) +
      blk('风险与禁忌', listBlock(h.warn, 'risk')) +
      (formulas.length ? blk('本手册中含它的方剂（' + formulas.length + ' 首）',
        '<div class="related">' + formulas.map(function (f) {
          return '<button class="rel-btn" data-go="formula:' + f.id + '">' + esc(f.name) + '</button>';
        }).join('') + '</div>') : '') +
      '</article>';
  }

  function formulaHtml(f) {
    var comps = (f.comps || []).map(function (c) {
      var raw = c[0] || '';
      var hid = NAM.resolve(raw, herbIndex);
      var herb = hid ? ids.herb[hid] : null;
      var name = herb ? herb.name : String(raw).split(/[（(]/)[0];
      return '<tr><td>' + (herb
        ? '<a class="hlink" href="#herb:' + herb.id + '">' + esc(name) + '</a>'
        : '<span class="item-sub">' + esc(raw) + '</span>') + '</td>' +
        '<td>' + esc(c[1] || '—') + '</td>' +
        '<td>' + (c[2] ? '<span class="role ' + esc(c[2]) + '">' + esc(c[2]) + '</span>' : '') + '</td></tr>';
    }).join('');
    var risk = (f.risks || []).length ? '<div class="callout danger"><h4>风险</h4>' + listBlock(f.risks, 'risk') + '</div>' : '';
    return '<article>' + headHtml(f, 'formula') +
      '<div class="lead"><b>有没有用：</b>' + hl(f.works) + '</div>' +
      blk('组成（点击药味可跳转到药材条目）',
        '<table class="comps"><thead><tr><th>药味</th><th>剂量</th><th>君臣佐使</th></tr></thead><tbody>' + comps + '</tbody></table>') +
      blk('用法', '<dl class="kv">' +
        '<dt>制法服法</dt><dd>' + esc(f.method) + '</dd>' +
        '<dt>功效</dt><dd>' + (Array.isArray(f.act) ? f.act.map(esc).join('、') : esc(f.act)) + '</dd>' +
        '<dt>主治</dt><dd>' + esc(f.ind) + '</dd></dl>') +
      (f.modern && f.modern.length ? blk('现代应用与研究', listBlock(f.modern, 'modern')) : '') +
      blk('科学在哪', listBlock(f.sci, 'science')) +
      blk('迷信与误传在哪', listBlock(f.myth, 'myth')) +
      risk +
      (f.note ? blk('附注', '<p class="body-p">' + hl(f.note) + '</p>') : '') +
      '</article>';
  }

  function topicHtml(t) {
    return '<article>' + headHtml(t, 'topic') +
      '<div class="lead">' + hl(t.lead) + '</div>' +
      blk('展开说明', (t.body || []).map(function (p) { return '<p class="body-p">' + hl(p) + '</p>'; }).join('')) +
      blk('要点', listBlock(t.bullets, 'science')) +
      '<div class="callout danger"><h4>看到这些说法就该警惕</h4>' + listBlock(t.redflags, 'risk') + '</div>' +
      '<div class="callout note"><h4>相关条目</h4><div class="related">' + relatedTopics(t).map(function (x) {
        return '<button class="rel-btn" data-go="topic:' + x.id + '">' + esc(x.title) + '</button>';
      }).join('') + '</div></div>' +
      '</article>';
  }
  function relatedTopics(t) {
    var tags = new Set(t.tags || []);
    return T.topics.filter(function (x) {
      return x.id !== t.id && ((x.cat === t.cat) || (x.tags || []).some(function (g) { return tags.has(g); }));
    }).slice(0, 6);
  }
  function formulasWith(h) {
    return T.formulas.filter(function (f) {
      return (f.comps || []).some(function (c) { return NAM.resolve(c[0], herbIndex) === h.id; });
    }).slice(0, 40);
  }

  /* ---------- 详情区点击 ---------- */
  el.detail.addEventListener('click', function (e) {
    var goBtn = e.target.closest('[data-go]');
    if (goBtn) {
      var p = goBtn.dataset.go.split(':');
      go(p[0], p[1]);
      return;
    }
    var act = e.target.closest('[data-act]');
    if (!act) return;
    if (act.dataset.act === 'prev') return step(-1);
    if (act.dataset.act === 'next') return step(1);
    if (act.dataset.act === 'fav') {
      var k = state.link.kind + ':' + state.link.id;
      if (markFav(k)) state.fav = state.fav.filter(function (v) { return v !== k; });
      else state.fav.push(k);
      store.set('tcm.fav', state.fav);
      renderCounts(); renderList();
      go(state.link.kind, state.link.id, true);
      toast(markFav(k) ? '已收藏' : '已取消收藏');
    }
    if (act.dataset.act === 'print') window.print();
  });

  /* ---------- 搜索 ---------- */
  var timer;
  el.search.addEventListener('input', function () {
    clearTimeout(timer);
    var v = this.value;
    timer = setTimeout(function () {
      state.q = v;
      state.view = null;
      syncViewButtons();
      renderTree(); renderList();
      el.hint.textContent = v.trim() ? countAll(v) + ' 命中' : '';
    }, 120);
  });
  function countAll(q) {
    var save = state.q; state.q = q;
    var n = data.herb.concat(data.formula, data.topic).filter(matchesQuery).length;
    state.q = save; return n;
  }
  document.getElementById('clearSearch').addEventListener('click', function () {
    el.search.value = ''; state.q = ''; el.hint.textContent = ''; renderTree(); renderList();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== el.search) { e.preventDefault(); el.search.focus(); }
    if (document.activeElement !== el.search &&
      (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      step(e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
    }
    if (e.key === 'Escape') {
      if (!el.legend.hidden) { el.legend.hidden = true; return; }
      if (document.activeElement === el.search) { el.search.value = ''; state.q = ''; el.hint.textContent = ''; renderTree(); renderList(); el.search.blur(); }
    }
  });

  /* ---------- 收藏 / 最近 ---------- */
  el.showFav.addEventListener('click', function () {
    state.view = state.view === 'fav' ? null : 'fav'; state.cat = state.sub = null;
    syncViewButtons(); renderTree(); renderList();
  });
  el.showRecent.addEventListener('click', function () {
    state.view = state.view === 'recent' ? null : 'recent'; state.cat = state.sub = null;
    syncViewButtons(); renderTree(); renderList();
  });

  /* ---------- 说明弹窗 ---------- */
  function legendHtml() {
    var ev = ['A', 'B', 'C', 'D', 'E'].map(function (k) {
      var d = meta.evidence[k];
      return '<tr><td><span class="badge ev-' + k + '">' + esc(d.label) + '</span></td><td>' + esc(d.desc) + '</td></tr>';
    }).join('');
    var sf = ['ok', 'caution', 'toxic', 'ethics', 'banned'].map(function (k) {
      var d = meta.safety[k];
      return '<tr><td><span class="badge s-' + k + '">' + esc(d.label) + '</span></td><td>' + esc(d.desc) + '</td></tr>';
    }).join('');
    return '<h2 style="font-family:var(--serif)">评级说明与免责声明</h2>' +
      '<table class="legend-table"><thead><tr><th>证据等级</th><th>含义</th></tr></thead><tbody>' + ev + '</tbody></table>' +
      '<table class="legend-table" style="margin-top:14px"><thead><tr><th>安全标记</th><th>含义</th></tr></thead><tbody>' + sf + '</tbody></table>' +
      '<h3 style="font-family:var(--serif)">免责声明</h3><ol class="disc">' +
      meta.disclaimer.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ol>' +
      '<p style="font-size:12.5px;color:var(--ink-3)">版本 ' + esc(meta.version) + ' · 更新于 ' + esc(meta.updated) +
      ' · 共收录 ' + T.herbs.length + ' 味药材、' + T.formulas.length + ' 首方剂、' + T.topics.length + ' 个专题。' +
      '《中药学》收载数百味、古方数以万计，本手册收录的是主流教材体系与争议条目中的代表性内容，不是穷举。</p>';
  }
  document.getElementById('openLegend').addEventListener('click', function () {
    el.legendBody.innerHTML = legendHtml(); el.legend.hidden = false;
  });
  document.getElementById('closeLegend').addEventListener('click', function () { el.legend.hidden = true; });
  el.legend.addEventListener('click', function (e) { if (e.target === el.legend) el.legend.hidden = true; });

  /* ---------- 主题 ---------- */
  var theme = store.get('tcm.theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function applyTheme() { document.documentElement.dataset.theme = theme; }
  applyTheme();
  document.getElementById('toggleTheme').addEventListener('click', function () {
    theme = theme === 'dark' ? 'light' : 'dark';
    store.set('tcm.theme', theme); applyTheme();
  });

  /* ---------- 路由 ---------- */
  window.addEventListener('hashchange', route);
  function route() {
    var h = decodeURIComponent(location.hash.slice(1));
    if (!h) return;
    var p = h.split(':');
    if (p.length === 2 && ids[p[0]] && ids[p[0]][p[1]]) { go(p[0], p[1], true); return; }
    if (data[p[0]]) { state.part = p[0]; state.cat = state.sub = null; renderTabs(); renderTree(); renderList(); }
  }

  /* ---------- 启动 ---------- */
  renderTabs();
  treeSpec().slice(0, 3).forEach(function (n) { state.open.add(n.cat); });
  renderTree();
  renderChips();
  renderCounts();
  syncViewButtons();
  renderList();
  var h = decodeURIComponent(location.hash.slice(1)).split(':');
  if (h.length === 2 && ids[h[0]] && ids[h[0]][h[1]]) go(h[0], h[1], true);
  else go('herb', T.herbs[0].id, true);
  booted = true;
})();
