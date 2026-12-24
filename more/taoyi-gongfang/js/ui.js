/* 陶艺工坊 · 界面框架 */
(function () {
  const UI = {};
  TY.UI = UI;
  TY.STEPS = TY.STEPS || [];

  let st = null;
  const CLEANUP = [];

  /* ---------- 基础 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  UI.$ = $; UI.esc = esc;

  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    const keys = path.split('.');
    let o = obj;
    keys.forEach(function (k, i) {
      if (i === keys.length - 1) o[k] = val;
      else { if (o[k] == null) o[k] = {}; o = o[k]; }
    });
  }

  /* ---------- 持久化 ---------- */
  const KEY = 'ty_state_v1', CKEY = 'ty_collection_v1';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
  function loadState() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.step) return s;
      }
    } catch (e) { }
    return null;
  }
  UI.collection = function () {
    try { return JSON.parse(localStorage.getItem(CKEY) || '[]'); } catch (e) { return []; }
  };
  UI.addToCollection = function (piece) {
    const list = UI.collection();
    list.unshift(piece);
    try { localStorage.setItem(CKEY, JSON.stringify(list.slice(0, 40))); } catch (e) { }
  };

  /* ---------- 音效（WebAudio 合成，无外部文件） ---------- */
  let actx = null, soundOn = true;
  function ac() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { } }
    return actx;
  }
  UI.sound = {
    on: function () { return soundOn; },
    toggle: function () { soundOn = !soundOn; return soundOn; },
    click: function () {
      if (!soundOn || !ac()) return;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'triangle'; o.frequency.value = 380;
      g.gain.setValueAtTime(.001, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(.06, actx.currentTime + .01);
      g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + .12);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + .13);
    },
    ting: function (n) {
      if (!soundOn || !ac()) return;
      n = n || 6;
      for (let i = 0; i < n; i++) {
        const t = actx.currentTime + i * (0.05 + Math.random() * 0.14);
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine';
        o.frequency.value = 1400 + Math.random() * 2400;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.05 + Math.random() * .04, t + .006);
        g.gain.exponentialRampToValueAtTime(.0001, t + .5 + Math.random() * .5);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.1);
      }
    },
    fire: function () {
      if (!soundOn || !ac()) return;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(90, actx.currentTime);
      o.frequency.linearRampToValueAtTime(220, actx.currentTime + 1.2);
      g.gain.setValueAtTime(.02, actx.currentTime);
      g.gain.linearRampToValueAtTime(.05, actx.currentTime + .4);
      g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + 1.6);
      o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + 1.6);
    }
  };

  /* ---------- 控件 ---------- */
  UI.ctlRange = function (label, path, val, min, max, step, unit, hint) {
    return '<div class="ctl">' +
      '<div class="ctl-top"><span class="ctl-label">' + label + '</span>' +
      '<span class="ctl-val" data-val="' + path + '">' + val + (unit || '') + '</span></div>' +
      '<input type="range" data-path="' + path + '" data-unit="' + (unit || '') + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '">' +
      (hint ? '<div class="ctl-hint">' + hint + '</div>' : '') +
      '</div>';
  };

  UI.ctlSelect = function (label, path, val, options, hint, refresh) {
    let html = '<div class="ctl"><div class="ctl-top"><span class="ctl-label">' + label + '</span></div>' +
      '<select data-path="' + path + '"' + (refresh ? ' data-refresh="1"' : '') + '>';
    let group = null;
    options.forEach(function (o) {
      if (o.group && o.group !== group) {
        if (group !== null) html += '</optgroup>';
        html += '<optgroup label="' + esc(o.group) + '">';
        group = o.group;
      }
      html += '<option value="' + esc(o.v) + '"' + (String(o.v) === String(val) ? ' selected' : '') + '>' + esc(o.label) + '</option>';
    });
    if (group !== null) html += '</optgroup>';
    html += '</select>' + (hint ? '<div class="ctl-hint">' + hint + '</div>' : '') + '</div>';
    return html;
  };

  UI.ctlToggle = function (label, path, val, hint) {
    return '<div class="ctl ctl-toggle"><label><input type="checkbox" data-path="' + path + '"' + (val ? ' checked' : '') +
      '><span class="sw"></span><span class="ctl-label">' + label + '</span></label>' +
      (hint ? '<div class="ctl-hint">' + hint + '</div>' : '') + '</div>';
  };

  UI.ctlButtons = function (label, path, val, options) {
    return '<div class="ctl"><div class="ctl-top"><span class="ctl-label">' + label + '</span></div><div class="seg">' +
      options.map(function (o) {
        return '<button type="button" class="seg-btn' + (String(o.v) === String(val) ? ' on' : '') + '" data-set="' + path + '" data-value="' + esc(o.v) + '">' + esc(o.label) + '</button>';
      }).join('') + '</div></div>';
  };

  UI.card = function (title, rows, cls) {
    return '<div class="info-card ' + (cls || '') + '"><div class="ic-title">' + title + '</div>' +
      rows.map(function (r) {
        return '<div class="ic-row"><span>' + r[0] + '</span><em>' + r[1] + '</em></div>';
      }).join('') + '</div>';
  };

  /* 指标条 */
  const METRICS = [
    { k: '塑性', fn: function () { return TY.Game.plasticity(st); }, max: 100, good: [55, 100], unit: '' },
    { k: '含铁', fn: function () { return TY.Game.iron(st); }, max: 12, good: [0, 1.2], unit: '%', inv: true },
    { k: '气泡', fn: function () { return TY.Game.bubble(st) * 100; }, max: 100, good: [0, 25], unit: '', inv: true },
    { k: '匀度', fn: function () { return TY.Game.evenness(st) * 100; }, max: 100, good: [70, 100], unit: '' },
    { k: '干燥应力', fn: function () { return TY.Game.dryStress(st) * 100; }, max: 100, good: [0, 35], unit: '', inv: true },
    { k: '装饰', fn: function () { return TY.Game.decorQuality(st); }, max: 100, good: [60, 100], unit: '' },
    { k: '釉层均匀', fn: function () { return TY.Game.glazeUniform(st) * 100; }, max: 100, good: [70, 100], unit: '' }
  ];

  /* ---------- 主渲染 ---------- */
  UI.current = function () { return st; };
  UI.step = function () { return TY.STEPS[st.step - 1]; };

  UI.render = function () {
    const step = UI.step();
    if (!step) return;
    // 顶部步骤条
    const nav = $('#steps');
    nav.innerHTML = TY.STEPS.map(function (s) {
      const cls = s.n < st.step ? ' done' : (s.n === st.step ? ' now' : '');
      return '<button class="step-chip' + cls + '" data-goto="' + s.n + '"><i>' + s.n + '</i><b>' + s.short + '</b></button>';
    }).join('');

    $('#stepTitle').textContent = step.title;
    $('#stepSub').textContent = step.sub || '';
    $('#stepNo').textContent = '第 ' + step.n + ' / ' + TY.STEPS.length + ' 步';
    $('#dateBadge').textContent = TY.Game.dateFull(st.day) + ' · ' + '第 ' + (st.day + 1) + ' 天';

    // 场景
    $('#sceneBody').innerHTML = step.scene ? step.scene(st) : '';
    if (step.afterScene) step.afterScene(st);

    // 控制台
    $('#panel').innerHTML = step.panel ? step.panel(st) : '';
    if (step.afterPanel) step.afterPanel(st);

    // 指标
    if ($('#metrics')) {
      $('#metrics').innerHTML = METRICS.map(function (m) {
        const v = Math.max(0, Math.min(m.max, m.fn()));
        const pct = Math.round(v / m.max * 100);
        const bad = m.inv ? (v > m.good[1]) : (v < m.good[0]);
        return '<div class="mbar"><div class="mb-top"><span>' + m.k + '</span><em class="' + (bad ? 'bad' : 'ok') + '">' + (m.unit === '%' ? v.toFixed(2) : Math.round(v)) + m.unit + '</em></div>' +
          '<div class="mb-track"><div class="mb-fill ' + (bad ? 'bad' : '') + '" style="width:' + pct + '%"></div></div></div>';
      }).join('');
    }

    // 日志
    if ($('#log')) {
      $('#log').innerHTML = st.log.slice(-4).reverse().map(function (l) {
        return '<div class="log-item"><em>' + l.d + '</em><span>' + l.t + '</span></div>';
      }).join('');
    }

    $('#nextBtn').innerHTML = step.n >= TY.STEPS.length ? '完成 · 归入家园' : (step.nextLabel || '确认 · 进入下一步');
    UI.bindPanel();
    save();
  };

  UI.bindPanel = function () {
    // 清理上一屏的动画
    while (CLEANUP.length) { try { CLEANUP.pop()(); } catch (e) { } }
  };
  UI.onCleanup = function (fn) { CLEANUP.push(fn); };

  UI.updateLive = function () {
    $$('#panel [data-val]').forEach(function (el) {
      const p = el.getAttribute('data-val'), u = el.getAttribute('data-unit') || '';
      const v = getPath(st, p);
      el.textContent = (typeof v === 'number' ? (Number.isInteger(v) ? v : v.toFixed(2)) : v) + u;
    });
    const step = UI.step();
    if (step && step.live) step.live(st);
    // 指标条局部刷新
    if ($('#metrics')) {
      const html = METRICS.map(function (m) {
        const v = Math.max(0, Math.min(m.max, m.fn()));
        const pct = Math.round(v / m.max * 100);
        const bad = m.inv ? (v > m.good[1]) : (v < m.good[0]);
        return '<div class="mbar"><div class="mb-top"><span>' + m.k + '</span><em class="' + (bad ? 'bad' : 'ok') + '">' + (m.unit === '%' ? v.toFixed(2) : Math.round(v)) + m.unit + '</em></div>' +
          '<div class="mb-track"><div class="mb-fill ' + (bad ? 'bad' : '') + '" style="width:' + pct + '%"></div></div></div>';
      }).join('');
      $('#metrics').innerHTML = html;
    }
  };

  /* ---------- 事件 ---------- */
  function bindGlobal() {
    const panel = $('#panel');
    panel.addEventListener('input', function (e) {
      const el = e.target;
      if (!el.dataset || !el.dataset.path) return;
      const isNum = el.type === 'range' || el.type === 'number';
      const v = el.type === 'checkbox' ? el.checked : (isNum ? parseFloat(el.value) : el.value);
      setPath(st, el.dataset.path, v);
      if (isNum) {
        const valEl = panel.querySelector('[data-val="' + el.dataset.path + '"]');
        if (valEl) valEl.textContent = (Number.isInteger(v) ? v : v.toFixed(2)) + (el.dataset.unit || '');
      }
      UI.updateLive();
      if (el.dataset.refresh) UI.render();
      save();
    });
    panel.addEventListener('change', function (e) {
      const el = e.target;
      if (el.tagName === 'SELECT' && el.dataset.path) {
        setPath(st, el.dataset.path, el.value);
        if (el.dataset.refresh) UI.render(); else UI.updateLive();
        save();
      }
    });
    panel.addEventListener('click', function (e) {
      const b = e.target.closest('[data-set]');
      if (b) {
        const path = b.dataset.set, v = b.dataset.value;
        const cur = getPath(st, path);
        const nv = (typeof cur === 'number') ? parseFloat(v) : v;
        setPath(st, path, nv);
        $$('[data-set="' + path + '"]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        if (b.dataset.refresh) UI.render(); else UI.updateLive();
        save();
        UI.sound.click();
      }
    });

    $('#nextBtn').addEventListener('click', function () { UI.next(); });

    $('#steps').addEventListener('click', function (e) {
      const b = e.target.closest('[data-goto]');
      if (!b) return;
      const n = parseInt(b.dataset.goto, 10);
      if (n < st.step) UI.peek(n);
      else if (n > st.step) UI.toast('先把当前这一步做完。');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') UI.closeModal();
      if (e.key === 'Enter' && document.activeElement && document.activeElement.tagName !== 'BUTTON') { /* 不劫持 */ }
    });
  }

  UI.peek = function (n) {
    const s = TY.STEPS[n - 1];
    const sc = st.scores[s.key];
    UI.modal(s.title, '<p class="mut">' + (s.sub || '') + '</p>' +
      (sc != null ? '<p>本步评分：<b>' + Math.round(sc) + '</b> 分</p>' : '') +
      (s.summary ? s.summary(st) : '') + '<p class="mut">已完成的历史步骤只作回顾，参数不可回改。</p>');
  };

  UI.next = function () {
    const step = UI.step();
    if (!step) return;
    if (step.n >= TY.STEPS.length) {
      if (step.commit) st.scores[step.key] = step.commit(st);
      save();
      if (TY.UI.finishPiece) TY.UI.finishPiece();
      else UI.finish();
      return;
    }
    let ok = true;
    if (step.lock) ok = step.lock(st);
    if (!ok) return;
    if (step.commit) st.scores[step.key] = step.commit(st);
    const days = step.days ? step.days(st) : 0;
    if (days) {
      st.day += days;
      st.log.push({ d: TY.Game.dateStr(st.day), t: (step.logText ? step.logText(st) : step.title + '完成') });
    } else if (step.logText) {
      st.log.push({ d: TY.Game.dateStr(st.day), t: step.logText(st) });
    }
    st.step = Math.min(TY.STEPS.length, st.step + 1);
    UI.sound.click();
    UI.render();
    const sc = $('#sceneBody');
    if (sc) { sc.classList.remove('fade-in'); void sc.offsetWidth; sc.classList.add('fade-in'); }
  };

  UI.finish = function () {
    UI.modal('归入家园', '<p>这件器物已经完成。回到「家园」把它摆上书架，或收进库房。</p>');
    const s = $('#nextBtn'); s.textContent = '完成 · 归入家园';
  };

  UI.toast = function (msg) {
    let t = $('#toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t);
    }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1900);
  };

  UI.modal = function (title, html) {
    const m = $('#modal');
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    m.classList.add('open');
  };
  UI.closeModal = function () {
    $('#modal').classList.remove('open');
    const box = $('.modal-box'); if (box) box.classList.remove('wide');
  };

  /* ---------- 器物预览 ---------- */
  const POT_PHOTOS = {
    'longquan': 'assets/pots/pot-celadon.png',
    'fenqing': 'assets/pots/pot-celadon.png',
    'douqing': 'assets/pots/pot-celadon.png',
    'miaose': 'assets/pots/pot-celadon.png',
    'qingbai': 'assets/pots/pot-celadon.png',
    'ru': 'assets/pots/pot-ru.png',
    'guan': 'assets/pots/pot-ru.png',
    'jian-hare': 'assets/pots/pot-hare.png',
    'jian-oil': 'assets/pots/pot-oil.png',
    'heiyou': 'assets/pots/pot-hare.png',
    'tiexiu': 'assets/pots/pot-hare.png',
    'yaobian': 'assets/pots/pot-oil.png',
    'blue': 'assets/pots/pot-blue.png',
    'youlihong': 'assets/pots/pot-blue.png',
    'dehua-white': 'assets/pots/pot-white.png',
    'shufu': 'assets/pots/pot-white.png',
    'ding': 'assets/pots/pot-white.png',
    'leadfree': 'assets/pots/pot-white.png',
    'jun': 'assets/pots/pot-jun.png',
    'lujun': 'assets/pots/pot-jun.png',
    'persimmon': 'assets/pots/pot-jun.png',
    'ge': 'assets/pots/pot-ge.png',
    'celadon-crystal': 'assets/pots/pot-crystal.png',
    'crystal': 'assets/pots/pot-crystal.png',
    'metal': 'assets/pots/pot-crystal.png',
    'rainbow': 'assets/pots/pot-crystal.png',
    'matte': 'assets/pots/pot-crystal.png'
  };
  UI.potPhoto = function (glazeId, clayId, shape) {
    if (clayId === 'zisha' && shape === 'hu') return 'assets/pots/pot-zisha.png';
    return POT_PHOTOS[glazeId] || 'assets/pots/pot-white.png';
  };

  UI.pot = function (opts) {
    const pal = TY.Game.palette(st);
    const s = Object.assign({
      shape: st.form.shape,
      height: st.form.height,
      width: st.form.width,
      glaze: TY.Game.glaze(st),
      glazed: true,
      fired: false,
      defects: [],
      seed: st.seed + st.day,
      decor: st.decor,
      paletteColor: pal ? pal.base : '#2c4a7c'
    }, opts || {});
    return TY.Pottery.render(s);
  };

  /* ---------- 曲线图 ---------- */
  UI.curveSvg = function (segs, w, h, marker) {
    w = w || 420; h = h || 180;
    segs = segs || [];
    let t = 20, time = 0;
    const pts = [], times = [];
    const Y = function (temp) { return h - 12 - (Math.max(0, temp) / 1400) * (h - 26); };
    pts.push([20, Y(20)]); times.push(0);
    segs.forEach(function (s) {
      const dt = s.rate ? Math.abs((s.to - t) / s.rate) * 60 : 0;
      time += dt;
      pts.push([time, Y(s.to)]);
      if (s.hold) { time += s.hold; pts.push([time, Y(s.to)]); }
      t = s.to;
    });
    const maxT = Math.max(120, time);
    const X = function (tt) { return 20 + (tt / maxT) * (w - 40); };
    const d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    let g = '<svg class="curve" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none">';
    for (let i = 0; i <= 4; i++) {
      const y = Y(i * 350);
      g += '<line x1="20" y1="' + y + '" x2="' + (w - 20) + '" y2="' + y + '" stroke="#8d7f6d" stroke-opacity=".25" stroke-dasharray="4 4"/>';
      g += '<text x="3" y="' + (y - 3) + '" class="cvt">' + (i * 350) + '</text>';
    }
    for (let i = 0; i <= 3; i++) {
      const x = X(maxT * i / 3);
      const hr = (maxT * i / 3 / 60).toFixed(1);
      g += '<text x="' + (x - 12) + '" y="' + (h - 2) + '" class="cvt">' + hr + 'h</text>';
    }
    g += '<path d="' + d + '" fill="none" stroke="#b4784a" stroke-width="2.2" stroke-linejoin="round"/>';
    g += '<path d="' + d + ' L' + (w - 20) + ' ' + (h - 12) + ' L20 ' + (h - 12) + ' Z" fill="#b4784a" fill-opacity=".08"/>';
    if (marker != null) {
      const my = Y(marker);
      g += '<line x1="20" y1="' + my + '" x2="' + (w - 20) + '" y2="' + my + '" stroke="#c0563a" stroke-opacity=".7"/>';
      g += '<text x="' + (w - 56) + '" y="' + (my - 4) + '" class="cvt hot">' + Math.round(marker) + '℃</text>';
    }
    g += '</svg>';
    return g;
  };

  /* ---------- 启动 ---------- */
  UI.boot = function () {
    st = loadState() || TY.Game.newState();
    if (!st.scores) st.scores = {};
    if (!st.log) st.log = [];
    if (st.glaze && st.glaze.dryHours == null) st.glaze.dryHours = 12;
    if (!st.displayRoom) st.displayRoom = 'study';
    if (st.form && st.form.coils == null) st.form.coils = 12;
    if (!st.decor) st.decor = { tech: 'none', pattern: 'chanzhilian', depth: 0.5, line: 0.5, color: 'blue', secondFire: false };
    if (st.decor.depth == null) st.decor.depth = 0.5;
    if (st.decor.line == null) st.decor.line = 0.5;
    // 调试跳跃：?jump=7 直接把前六道工序按默认参数跑一遍
    try {
      const jump = new URLSearchParams(location.search).get('jump');
      if (jump) {
        const n = Math.max(1, Math.min(TY.STEPS.length, parseInt(jump, 10)));
        for (let i = 1; i < n; i++) {
          const s = TY.STEPS[i - 1];
          if (!s) break;
          if (s.commit) st.scores[s.key] = s.commit(st);
          if (s.days) st.day += s.days(st);
        }
        st.step = n;
        if (n >= 13) st.opened = (new URLSearchParams(location.search).get('closed') === '1') ? false : true;
        if (st.result == null && n >= 13) st.result = TY.Game.evaluate(st);
      }
    } catch (e) { }
    bindGlobal();
    UI.render();
    $('#btnSound').addEventListener('click', function () {
      const on = UI.sound.toggle();
      this.classList.toggle('off', !on);
      this.title = on ? '音效已开' : '音效已关';
    });
    // 自检：?auto=1 自动走完十六步，出错时把错误写进标题
    try {
      if (new URLSearchParams(location.search).get('auto') === '1') {
        let n = 0;
        const timer = setInterval(function () {
          try {
            UI.next();
          } catch (e) {
            document.title = 'ERR ' + (e && e.message);
            clearInterval(timer);
            return;
          }
          if (++n >= 16) {
            clearInterval(timer);
            document.title = 'AUTO-OK step=' + st.step + ' pieces=' + UI.collection().length;
          }
        }, 40);
      }
    } catch (e) { }
    $('#btnArchive').addEventListener('click', function () { UI.openArchive('articles'); });
    $('#btnTeach').addEventListener('click', function () { UI.openTeach(); });
    try {
      const arc = new URLSearchParams(location.search).get('arc');
      if (arc) UI.openArchive(arc);
      const teach = new URLSearchParams(location.search).get('teach');
      if (teach) UI.openTeach(teach);
    } catch (e) { }
    $('#btnRestart').addEventListener('click', function () {
      UI.modal('重新开始', '<p>当前这一窑会丢弃，作品集保留。确定从采矿重新开始？</p><div class="modal-actions"><button class="ghost" onclick="TY.UI.closeModal()">再想想</button><button class="primary" onclick="TY.UI.restart()">重新开始</button></div>');
    });
    $('#modalClose').addEventListener('click', function () { UI.closeModal(); });
    $('#modal').addEventListener('click', function (e) { if (e.target === this) UI.closeModal(); });
  };

  UI.restart = function () {
    try { localStorage.removeItem(KEY); } catch (e) { }
    st = TY.Game.newState();
    UI.closeModal();
    UI.render();
    UI.toast('回到矿上了。');
  };

  /* ---------- 档案 ---------- */
  UI.openArchive = function (tab) {
    tab = tab || 'articles';
    const abox = $('.modal-box'); if (abox) abox.classList.remove('wide');
    let body = '<div class="arc-tabs">' +
      '<button class="arc-tab' + (tab === 'clay' ? ' on' : '') + '" data-arc="clay">泥料</button>' +
      '<button class="arc-tab' + (tab === 'glaze' ? ' on' : '') + '" data-arc="glaze">釉料</button>' +
      '<button class="arc-tab' + (tab === 'decor' ? ' on' : '') + '" data-arc="decor">装饰</button>' +
      '<button class="arc-tab' + (tab === 'kiln' ? ' on' : '') + '" data-arc="kiln">窑炉</button>' +
      '<button class="arc-tab' + (tab === 'defect' ? ' on' : '') + '" data-arc="defect">缺陷</button>' +
      '<button class="arc-tab' + (tab === 'articles' ? ' on' : '') + '" data-arc="articles">工艺</button>' +
      '</div><div class="arc-body">';
    if (tab === 'clay') {
      body += TY.DB.clays.map(function (c) {
        return '<div class="arc-item"><h4>' + c.name + ' <span class="tagx">' + c.tag + '</span></h4>' +
          '<div class="mut">' + c.place + ' · ' + c.coord + '</div>' +
          '<div class="arc-grid"><span>SiO₂</span><b>' + c.comp.SiO2 + '%</b><span>Al₂O₃</span><b>' + c.comp.Al2O3 + '%</b>' +
          '<span>Fe₂O₃</span><b>' + c.comp.Fe2O3 + '%</b><span>K₂O+Na₂O</span><b>' + (c.comp.K2O + c.comp.Na2O) + '%</b>' +
          '<span>烧后白度</span><b>' + c.whiteness + '</b><span>总收缩</span><b>' + c.shrinkage + '%</b></div>' +
          '<p>' + c.use + '</p><p class="mut">' + c.note + '</p></div>';
      }).join('');
    } else if (tab === 'glaze') {
      body += TY.DB.glazes.map(function (g) {
        return '<div class="arc-item"><h4>' + g.name + ' <span class="tagx ' + (g.cls === 'modern' ? 'modern' : '') + '">' + (g.cls === 'modern' ? '现代釉' : '传统釉') + '</span></h4>' +
          '<div class="mut">' + g.era + ' · ' + g.place + '</div>' +
          '<p>' + g.note + '</p>' +
          '<div class="recipe"><div class="rc-h">釉料与来处</div>' + g.recipe.map(function (r) {
            return '<div class="rc-row"><b>' + r.name + '</b><span>' + r.origin + '</span><em>' + r.process + '</em></div>';
          }).join('') + '</div>' +
          '<div class="firing">烧成 ' + g.firing.tmin + '–' + g.firing.tmax + '℃ · ' + (g.heat === 'oxidation' ? '氧化焰' : g.heat === 'reduction-strong' ? '强还原' : '还原焰') + '</div></div>';
      }).join('');
    } else if (tab === 'decor') {
      body += '<div class="arc-group">装饰技法</div>';
      body += TY.DB.decorTechs.map(function (t) {
        return '<div class="arc-item"><h4>' + t.name + ' <span class="tagx">' + t.stage + '</span></h4><div class="mut">' + t.need + '</div><p class="mut">' + t.note + '</p></div>';
      }).join('');
      body += '<div class="arc-group">传统纹样</div>';
      body += TY.DB.decorPatterns.map(function (p) {
        return '<div class="arc-item"><h4>' + p.name + '</h4><p class="mut">' + p.note + '</p></div>';
      }).join('');
      body += '<div class="arc-group">彩料</div>';
      body += TY.DB.palette.map(function (p) {
        return '<div class="arc-item"><h4>' + p.name + ' <span class="dotx" style="background:' + p.base + '"></span></h4><p class="mut">' + p.note + '</p></div>';
      }).join('');
    } else if (tab === 'kiln') {
      body += TY.DB.kilns.map(function (k) {
        return '<div class="arc-item"><h4>' + k.name + '</h4><div class="mut">' + k.place + ' · 燃料：' + k.fuel + ' · 上限 ' + k.tmax + '℃</div>' +
          '<p>' + k.note + '</p><div class="mut">气氛：' + k.atm + ' · 装窑量：' + k.capacity + '</div></div>';
      }).join('');
    } else if (tab === 'defect') {
      body += TY.DB.defects.map(function (d) {
        return '<div class="arc-item"><h4>' + d.name + '</h4><div class="mut">成因：' + d.cause + '</div><div class="mut">外观：' + d.look + '</div></div>';
      }).join('');
    } else {
      body += TY.DB.articles.map(function (a) {
        return '<div class="arc-item"><h4>' + a.title + '</h4><p>' + a.body + '</p></div>';
      }).join('');
    }
    body += '</div>';
    UI.modal('工艺档案', body);
    $$('.arc-tab').forEach(function (b) {
      b.addEventListener('click', function () { UI.openArchive(b.dataset.arc); });
    });
  };

  /* ---------- 陶艺学堂（教学资料） ---------- */
  UI.openTeach = function (chId) {
    const chapters = (TY.TEACH && TY.TEACH.chapters) || [];
    const cur = chapters.filter(function (c) { return c.id === chId; })[0] || chapters[0];
    const nav = chapters.map(function (c) {
      return '<button class="teach-nav' + (cur && c.id === cur.id ? ' active' : '') + '" data-id="' + esc(c.id) + '">' +
        '<b>' + esc(c.title) + '</b><span>' + esc(c.sub) + '</span></button>';
    }).join('');
    const article = cur ? cur.sections.map(function (sec) {
      const links = sec.links.map(function (l) {
        return '<a class="tl-item" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="tl-type t-' + esc(l.type) + '">' + esc(l.type) + '</span>' +
          '<span class="tl-main"><b>' + esc(l.t) + '</b><em>' + esc(l.note || '') + '</em></span>' +
          '<span class="tl-arrow">↗</span></a>';
      }).join('');
      return '<section class="teach-sec"><h4>' + esc(sec.h) + '</h4>' +
        sec.paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
        '<div class="teach-links">' + links + '</div></section>';
    }).join('') : '<p class="mut">暂无讲义。</p>';
    const body = '<div class="teach-layout">' +
      '<div class="teach-navcol">' + nav + '</div>' +
      '<div class="teach-article"><div class="teach-head"><h3>' + esc(cur.title) + '</h3><span>' + esc(cur.sub) + '</span></div>' + article + '</div>' +
      '</div>';
    UI.modal('陶艺学堂 · 从玩到学', body);
    const box = $('.modal-box'); if (box) box.classList.add('wide');
    $$('.teach-nav').forEach(function (b) {
      b.addEventListener('click', function () { UI.openTeach(b.dataset.id); });
    });
  };

  /* 页面加载 */
  document.addEventListener('DOMContentLoaded', function () {
    UI.boot();
    $$('.boot-hint').forEach(function (h) { h.remove(); });
  });
})();
