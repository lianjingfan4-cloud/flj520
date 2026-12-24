/* ============================================================
   writing-ui.js — 写作页的四种阅读装置（原生 JS，无依赖）
   ------------------------------------------------------------
   渐进增强：先读页面里已经写好的 .wr-list（无脚本也能直接访问），
   读成功后把它换成：
     01 番茄小说 12 本 → 封面流转（3D coverflow）
     02 原作 12 册     → 册页翻读（十二张真实叠页的书）
     03 续写 12 册     → 手稿卡扇（shuffle deck，自动流转可暂停）
     04 写作工程 5 项  → 书脊档案（可键盘操作的 tab 面板）
   没有脚本时，.wr-list 本身就是一份体面的目录。
   ============================================================ */
(function () {
  'use strict';

  var RM = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function reduce() { return !!(RM && RM.matches); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function reflow(el) { return el.offsetWidth; }
  /* 四个装置登记到这里：没有控件聚焦时，左右方向键作用于视野正中的那个装置 */
  var ARROWS = [];
  function registerArrows(el, fn) { ARROWS.push({ el: el, fn: fn }); }
  function globalArrows() {
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (document.documentElement.classList.contains('pv-open')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"], .theme-panel, .settings-panel, .music-panel, .eras, .keys-box')) return;
      var cy = window.innerHeight / 2, best = null, bestScore = Infinity;
      ARROWS.forEach(function (w) {
        var r = w.el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        var score = cy < r.top ? r.top - cy : (cy > r.bottom ? cy - r.bottom : 0);
        if (score < bestScore) { bestScore = score; best = w; }
      });
      if (!best || bestScore > window.innerHeight * 0.6) return;
      e.preventDefault();
      best.fn(e.key === 'ArrowRight' ? 1 : -1);
    });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function textOf(html) {
    var d = document.createElement('div');
    d.innerHTML = html;
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }

  /* ---------- 从静态列表里读数据（静态 HTML 是唯一数据源） ---------- */
  function readList(list) {
    return $$('.wr-item', list).map(function (a) {
      var meta = $('p', a);
      var lines = meta ? meta.innerHTML.split(/<br\s*\/?>/i).map(textOf).filter(Boolean) : [];
      var nEl = $('.wr-item-n', a), goEl = $('.wr-item-go', a);
      return {
        href: a.getAttribute('href') || '',
        download: a.getAttribute('download'),
        target: a.getAttribute('target'),
        rel: a.getAttribute('rel'),
        n: nEl ? nEl.textContent.trim() : '',
        title: $('h3', a).textContent.trim(),
        lines: lines,
        go: goEl ? goEl.textContent.trim() : ''
      };
    });
  }

  /* ============================================================
     一、封面图案（书衣）与图标
     ============================================================ */
  function svgWrap(inner) {
    return '<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  function ringTicks(cx, cy, r1, r2, count, phase, w) {
    var s = '', i, a;
    for (i = 0; i < count; i++) {
      a = (i * (360 / count) + (phase || 0)) * Math.PI / 180;
      s += '<line x1="' + (cx + Math.sin(a) * r1).toFixed(1) + '" y1="' + (cy - Math.cos(a) * r1).toFixed(1) + '" x2="' + (cx + Math.sin(a) * r2).toFixed(1) + '" y2="' + (cy - Math.cos(a) * r2).toFixed(1) + '"' + (w ? ' stroke-width="' + w + '"' : '') + '/>';
    }
    return s;
  }
  function doorsGrid() {
    var s = '', r, c, x, y, n = 0;
    for (r = 0; r < 3; r++) for (c = 0; c < 4; c++) {
      n++; x = 38 + c * 33; y = 44 + r * 40;
      s += '<rect x="' + x + '" y="' + y + '" width="23" height="31" rx="1.5"' + (n === 7 ? ' fill="currentColor" stroke="none"' : '') + '/>';
      if (n !== 7) s += '<circle cx="' + (x + 17) + '" cy="' + (y + 16) + '" r="1.6" fill="currentColor" stroke="none"/>';
    }
    return s;
  }

  var MOTIFS = {
    mirror: function () {
      return '<circle cx="100" cy="86" r="56"/><circle cx="100" cy="86" r="43" stroke-dasharray="2 5"/><circle cx="100" cy="86" r="27"/><circle cx="100" cy="86" r="8" fill="currentColor" stroke="none"/><path d="M100 12 V30 M100 142 V156"/><path d="M18 158 H182 M36 169 H164 M54 180 H146 M76 191 H124" opacity=".8"/>';
    },
    lattice: function () {
      return '<rect x="46" y="46" width="108" height="108"/><rect x="62" y="62" width="76" height="76"/><rect x="78" y="78" width="44" height="44"/><path d="M100 46 V78 M100 122 V154 M46 100 H78 M122 100 H154"/><rect x="91" y="91" width="18" height="18" fill="currentColor" stroke="none"/><path d="M26 32 h14 M26 32 v14 M174 32 h-14 M174 32 v14 M26 168 h14 M26 168 v-14 M174 168 h-14 M174 168 v-14"/>';
    },
    sundial: function () {
      return '<circle cx="100" cy="102" r="64"/><circle cx="100" cy="102" r="49" stroke-dasharray="1.5 7"/>' +
        ringTicks(100, 102, 54, 66, 24, 0) + ringTicks(100, 102, 52, 66, 4, 0, 2.4) +
        '<path d="M100 102 L100 50 M100 102 L144 134"/><circle cx="100" cy="102" r="5" fill="currentColor" stroke="none"/><path d="M34 186 H166"/>';
    },
    spine: function () {
      return '<path d="M100 18 V182" stroke-dasharray="1.5 6" opacity=".7"/>' +
        '<ellipse cx="100" cy="44" rx="25" ry="11"/><ellipse cx="100" cy="76" rx="33" ry="12"/><ellipse cx="100" cy="110" rx="40" ry="13"/><ellipse cx="100" cy="146" rx="31" ry="12"/>' +
        '<circle cx="100" cy="44" r="3.6" fill="currentColor" stroke="none"/><circle cx="100" cy="76" r="4" fill="currentColor" stroke="none"/><circle cx="100" cy="110" r="4.4" fill="currentColor" stroke="none"/><circle cx="100" cy="146" r="4" fill="currentColor" stroke="none"/>' +
        '<path d="M46 76 h10 M144 76 h10 M36 110 h10 M154 110 h10 M52 146 h10 M138 146 h10" opacity=".65"/>';
    },
    runes: function () {
      return '<g stroke-width="2.6">' +
        '<path d="M42 48 V88 M42 60 L62 48 M42 70 L62 82"/>' +
        '<path d="M92 48 L76 88 M92 48 L108 88 M84 72 H100"/>' +
        '<path d="M136 48 V88 M136 48 L154 66 L136 84 M154 66 H166"/>' +
        '<path d="M44 120 V162 M44 120 L62 138 L44 156"/>' +
        '<path d="M88 120 L104 140 L120 120 M104 140 V162"/>' +
        '<path d="M140 120 L158 141 L140 162 L122 141 Z M140 120 V162"/>' +
        '</g><path d="M26 178 H174" opacity=".45"/>';
    },
    quote: function () {
      return '<circle cx="100" cy="92" r="66" stroke-dasharray="2 6" opacity=".8"/>' +
        '<path d="M82 110 C 66 110 56 98 56 82 C 56 64 70 50 90 46 L90 58 C 80 61 74 68 74 78 L 88 78 V110 Z" fill="currentColor" stroke="none"/>' +
        '<path d="M130 110 C 114 110 104 98 104 82 C 104 64 118 50 138 46 L138 58 C 128 61 122 68 122 78 L136 78 V110 Z" fill="currentColor" stroke="none"/>' +
        '<path d="M74 160 H126 M90 172 H110"/>';
    },
    pages: function () {
      return '<g transform="rotate(-20 100 128)"><rect x="60" y="38" width="80" height="92" rx="2"/></g>' +
        '<g transform="rotate(-7 100 128)"><rect x="60" y="38" width="80" height="92" rx="2"/></g>' +
        '<g transform="rotate(7 100 128)"><rect x="60" y="38" width="80" height="92" rx="2"/></g>' +
        '<g transform="rotate(20 100 128)"><rect x="60" y="38" width="80" height="92" rx="2"/></g>' +
        '<path d="M76 58 H124 M76 72 H116" opacity=".5"/><circle cx="100" cy="156" r="5" fill="currentColor" stroke="none"/><path d="M78 174 H122"/>';
    },
    stars: function () {
      return '<g stroke-width="1.2"><path d="M36 138 L66 108 L96 118 L124 72 L156 58 L168 92 L140 106 L124 72"/><path d="M96 118 L92 152 L60 164" opacity=".55"/><path d="M36 138 L52 60 L92 52" opacity=".3"/></g>' +
        '<g fill="currentColor" stroke="none"><circle cx="36" cy="138" r="3.6"/><circle cx="66" cy="108" r="4.4"/><circle cx="96" cy="118" r="3.4"/><circle cx="124" cy="72" r="5"/><circle cx="156" cy="58" r="4"/><circle cx="168" cy="92" r="3"/><circle cx="140" cy="106" r="3"/><circle cx="92" cy="152" r="3"/><circle cx="60" cy="164" r="2.6"/><circle cx="52" cy="60" r="2.4"/><circle cx="92" cy="52" r="2.6"/></g>' +
        '<g stroke-width="1.6"><path d="M54 50 V62 M48 56 H60"/><path d="M170 140 V150 M165 145 H175"/><path d="M28 92 V100 M24 96 H32"/></g>';
    },
    clouds: function () {
      return '<path d="M38 112 C 20 112 16 92 32 86 C 38 62 68 56 82 76 C 92 50 128 48 140 74 C 162 70 180 88 170 104 C 166 110 158 112 148 112 Z"/>' +
        '<path d="M62 112 C 68 102 82 102 82 112 M118 111 C 124 100 138 100 138 111"/>' +
        '<path d="M52 138 H150 M70 152 H132 M90 166 H112"/><circle cx="160" cy="42" r="11" opacity=".8"/><path d="M172 60 l8-4 M168 70 l8 2" opacity=".55"/>';
    },
    plum: function () {
      return '<path d="M22 178 C 54 164 62 138 86 124 C 100 116 108 104 110 90"/>' +
        '<g transform="translate(108 74)"><circle cx="0" cy="-22" r="15"/><circle cx="21" cy="-7" r="15"/><circle cx="13" cy="18" r="15"/><circle cx="-13" cy="18" r="15"/><circle cx="-21" cy="-7" r="15"/><circle r="6" fill="currentColor" stroke="none"/></g>' +
        '<g transform="translate(144 154)"><circle cx="-17" cy="-17" r="8"/><circle cx="17" cy="-17" r="8"/><circle r="22"/><circle cx="-8" cy="-3" r="2.2" fill="currentColor" stroke="none"/><circle cx="8" cy="-3" r="2.2" fill="currentColor" stroke="none"/><path d="M-5 6 Q0 11 5 6"/></g>' +
        '<circle cx="52" cy="52" r="3" fill="currentColor" stroke="none"/><circle cx="166" cy="82" r="2.4" fill="currentColor" stroke="none"/>';
    },
    inkstone: function () {
      return '<path d="M128 28 A 62 62 0 1 0 128 152 A 48 48 0 1 1 128 28 Z" fill="currentColor" stroke="none"/>' +
        '<rect x="48" y="160" width="104" height="26" rx="9"/><ellipse cx="100" cy="173" rx="30" ry="6"/><path d="M32 48 l10-8 M34 72 l10-2" opacity=".5"/>';
    },
    seal: function () {
      return '<rect x="50" y="28" width="100" height="136" rx="5"/><rect x="58" y="36" width="84" height="120" rx="2" opacity=".55"/>' +
        '<text x="100" y="94" text-anchor="middle" font-family="\'Noto Serif SC\', \'Songti SC\', serif" font-weight="600" font-size="46" fill="currentColor" stroke="none">铁</text>' +
        '<text x="100" y="140" text-anchor="middle" font-family="\'Noto Serif SC\', \'Songti SC\', serif" font-weight="600" font-size="46" fill="currentColor" stroke="none">砚</text>';
    }
  };
  function motifSVG(name) {
    var fn = MOTIFS[name];
    return svgWrap(fn ? fn() : MOTIFS.mirror());
  }

  var COVER_SPECS = [
    { scheme: 'ink', tpl: 'vert', motif: 'mirror', len: 's' },
    { scheme: 'paper', tpl: 'vert', motif: 'lattice', len: 'xl' },
    { scheme: 'cinnabar', tpl: 'post', motif: 'sundial', len: 'm' },
    { scheme: 'moss', tpl: 'stack', motif: 'spine', len: 's' },
    { scheme: 'ink', tpl: 'stack', motif: 'runes', len: 'm' },
    { scheme: 'paper', tpl: 'stack', motif: 'quote', len: 'xl' },
    { scheme: 'cinnabar', tpl: 'stack', motif: 'pages', len: 'l' },
    { scheme: 'ink', tpl: 'vert', motif: 'stars', len: 'm' },
    { scheme: 'moss', tpl: 'stack', motif: 'clouds', len: 's' },
    { scheme: 'paper', tpl: 'post', motif: 'plum', len: 'm' },
    { scheme: 'ink', tpl: 'vert', motif: 'inkstone', len: 'l' },
    { scheme: 'cinnabar', tpl: 'vert', motif: 'seal', len: 'l' }
  ];

  /* ---------- 原作 12 册的图版徽记 ---------- */
  var EMBLEMS = {
    1: '<path d="M46 96 L100 48 L154 96"/><path d="M58 92 V150 H142 V92"/><path d="M86 150 V118 Q100 104 114 118 V150"/><path d="M72 108 V116 M128 108 V116"/><circle cx="100" cy="72" r="7"/>',
    2: '<path d="M48 134 L40 76 L76 104 L100 64 L124 104 L160 76 L152 134 Z"/><path d="M52 148 H148"/><circle cx="40" cy="70" r="4"/><circle cx="100" cy="58" r="4"/><circle cx="160" cy="70" r="4"/><circle cx="100" cy="118" r="6" fill="currentColor" stroke="none"/>',
    3: '<rect x="62" y="46" width="76" height="112" rx="4"/><rect x="76" y="62" width="48" height="96"/><circle cx="100" cy="98" r="11"/><path d="M100 109 L95 132 H105 Z" fill="currentColor" stroke="none"/>',
    4: '<path d="M38 120 C 60 96 84 92 100 104 C 118 88 142 96 162 120"/><path d="M30 136 C 46 128 62 144 78 136 C 94 128 110 144 126 136 C 142 128 158 144 172 136"/><path d="M30 154 C 46 146 62 162 78 154 C 94 146 110 162 126 154 C 142 146 158 162 172 154"/><circle cx="136" cy="64" r="12"/><path d="M118 54 H130 M118 64 H128 M118 74 H130" opacity=".5"/>',
    5: '<circle cx="100" cy="100" r="52"/><circle cx="100" cy="100" r="42" stroke-dasharray="2 6"/><path d="M100 50 L110 90 L150 100 L110 110 L100 150 L90 110 L50 100 L90 90 Z"/><circle cx="100" cy="100" r="5" fill="currentColor" stroke="none"/>',
    6: '<path d="M100 44 V156 M52 72 L148 128 M148 72 L52 128"/><path d="M100 62 L86 48 M100 62 L114 48 M100 138 L86 152 M100 138 L114 152 M62 78 L56 96 M62 78 L80 72 M138 122 L144 104 M138 122 L120 128 M138 78 L144 96 M138 78 L120 72 M62 122 L56 104 M62 122 L80 128"/><circle cx="100" cy="100" r="7" fill="currentColor" stroke="none"/>',
    7: '<path d="M52 52 H148 V148 H52 V78 H128 V124 H76 V100 H106"/>',
    8: '<rect x="62" y="72" width="76" height="64" rx="10"/><rect x="76" y="86" width="48" height="24" rx="3"/><circle cx="78" cy="140" r="8"/><circle cx="122" cy="140" r="8"/><path d="M84 62 H116 M100 52 V62 M100 122 H100"/><circle cx="100" cy="98" r="9" fill="currentColor" stroke="none"/>',
    9: '<path d="M100 38 V54 M56 50 H144 M70 50 L84 74 M130 50 L116 74"/><circle cx="100" cy="86" r="16"/><path d="M100 102 V134 M76 112 L100 108 L124 112 M86 166 L96 134 M114 166 L104 134"/>',
    10: '<rect x="76" y="100" width="14" height="48" rx="7"/><rect x="92" y="76" width="14" height="72" rx="7"/><rect x="108" y="64" width="14" height="84" rx="7"/><rect x="124" y="82" width="14" height="66" rx="7"/><path d="M136 122 C 150 112 158 120 150 134 L134 158 H94 C 80 158 72 148 72 134 V128"/>',
    11: '<path d="M76 58 L100 84 L124 58 L156 76 L142 146 H58 L44 76 Z"/><path d="M100 84 V146 M86 62 L100 84 L114 62"/><path d="M74 100 H88 M112 100 H126"/><circle cx="100" cy="113" r="3" fill="currentColor" stroke="none"/><circle cx="100" cy="127" r="3" fill="currentColor" stroke="none"/>',
    12: '<path d="M40 150 V98 H64 V72 H88 V108 H112 V58 H136 V92 H160 V150 Z"/><path d="M52 118 H56 M52 132 H56 M74 110 H78 M100 90 H104 M100 108 H104 M100 126 H104 M124 84 H128 M124 104 H128 M124 124 H128 M146 108 H150 M146 126 H150"/><path d="M32 150 H168"/><path d="M100 58 V42 M94 46 L100 38 L106 46"/>'
  };
  function emblemSVG(vol) {
    var inner = EMBLEMS[vol] || EMBLEMS[1];
    return '<svg viewBox="0 0 160 160" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      '<circle cx="80" cy="80" r="76" stroke-width="1.1"/><circle cx="80" cy="80" r="69" stroke-width="1" stroke-dasharray="2 5" opacity=".6"/>' +
      '<g transform="translate(80 80) scale(.45) translate(-100 -100)" stroke-width="5.4">' + inner + '</g></svg>';
  }

  /* ---------- 续写 12 册的稿笺小图 ---------- */
  var GLYPHS = {
    13: '<circle cx="100" cy="90" r="42"/><circle cx="100" cy="90" r="10"/><path d="M100 48 V132 M58 90 H142 M70 60 L130 120 M130 60 L70 120"/><path d="M70 168 H130 M100 132 V168 M78 158 L100 168 L122 158"/>',
    14: '<path d="M100 34 L62 104 H82 L52 150 H148 L118 104 H138 Z"/><path d="M100 150 V174 M78 170 H122"/><circle cx="156" cy="48" r="11"/><path d="M36 60 l7-7 M38 42 v9" opacity=".6"/>',
    15: '<path d="M38 150 H162"/><path d="M52 150 V98 L72 80 L92 98 V150 M92 150 V112 H116 V150 M116 150 V86 L138 68 L160 86 V150"/><path d="M64 112 H78 M66 130 H76 M132 100 H144 M132 118 H144 M132 134 H144"/><circle cx="154" cy="44" r="10"/>',
    16: '<circle cx="104" cy="56" r="13"/><path d="M104 70 V124 M84 90 L104 80 L124 90 M104 124 L90 166 M104 124 L118 166"/><path d="M54 172 C 74 156 132 158 164 172" opacity=".65"/><path d="M126 170 C 140 160 154 160 172 164" opacity=".65"/>',
    17: '<rect x="46" y="78" width="108" height="70" rx="4"/><path d="M46 84 L100 122 L154 84"/><path d="M46 54 C 70 38 92 42 112 52 M96 48 l16 4 -6 14" opacity=".7"/><path d="M148 164 C 158 156 170 156 180 160" stroke-dasharray="2 8" opacity=".6"/>',
    18: '<path d="M50 104 L100 58 L150 104"/><path d="M64 100 V140 H136 V100"/><path d="M88 140 V112 H112 V140"/><path d="M74 140 L62 170 M88 140 L84 170 M112 140 L116 170 M126 140 L138 170"/><path d="M36 118 H50 M150 118 H164" opacity=".5"/>',
    19: '<path d="M38 156 V96 H62 V72 H88 V110 H112 V56 H138 V92 H162 V156 Z"/><path d="M52 118 H56 M52 134 H56 M74 112 H78 M74 128 H78 M100 92 H104 M100 110 H104 M100 128 H104 M124 86 H128 M124 104 H128 M124 122 H128 M146 110 H150 M146 128 H150"/><path d="M32 156 H168"/><circle cx="100" cy="38" r="9"/><path d="M146 44 l5-5 M152 34 v7" opacity=".7"/>',
    20: doorsGrid(),
    21: '<path d="M62 164 V70 L100 44 L138 70 V164 Z"/><path d="M84 164 V94 H116 V164"/><path d="M52 164 H148"/><path d="M88 118 C 94 108 106 108 112 118 C 106 128 94 128 88 118 Z"/><circle cx="100" cy="118" r="3" fill="currentColor" stroke="none"/><path d="M100 60 V74" opacity=".5"/>',
    22: '<path d="M74 96 H126 L114 128 H86 Z"/><path d="M100 128 V150 M78 166 H122 M86 150 H114"/><path d="M100 58 V78 M62 74 L74 84 M138 74 L126 84 M52 108 H66 M148 108 H134 M68 46 L78 58 M132 46 L122 58"/>',
    23: '<path d="M62 166 V54 H138 V166" opacity=".4"/><circle cx="100" cy="72" r="13"/><path d="M100 86 V132 M82 104 L100 94 L118 104 M100 132 L88 166 M100 132 L112 166"/><path d="M152 88 H128 M136 78 L126 88 L136 98"/>',
    24: '<path d="M44 164 H156"/><path d="M58 164 V96 H142 V164"/><path d="M44 96 L100 54 L156 96 Z"/><path d="M80 164 V128 C 80 110 120 110 120 128 V164"/><circle cx="100" cy="132" r="5" fill="currentColor" stroke="none"/><path d="M100 137 V150"/><path d="M70 78 H130" opacity=".6"/>'
  };
  function glyphSVG(vol) {
    return svgWrap('<g stroke-width="4.6">' + (GLYPHS[vol] || GLYPHS[13]) + '</g>');
  }

  /* ============================================================
     二、番茄小说 · 封面流转
     ============================================================ */
  function coverHTML(b, spec) {
    return '<span class="fx-cover" data-scheme="' + spec.scheme + '" data-tpl="' + spec.tpl + '" data-len="' + spec.len + '" aria-hidden="true">' +
      '<span class="fx-tex"></span><span class="fx-frame"></span>' +
      '<span class="fx-serial">Nº ' + esc(b.n) + ' <i>/ ' + pad2(COVER_SPECS.length) + '</i></span>' +
      '<span class="fx-imprint">番茄小说</span>' +
      '<span class="fx-motif">' + motifSVG(spec.motif) + '</span>' +
      '<span class="fx-ctitle">' + esc(b.title) + '</span>' +
      '<span class="fx-cauthor">寒砚清 著</span>' +
      '<span class="fx-seal">砚</span><span class="fx-sheen"></span>' +
      '</span>';
  }

  var ICON_PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ICON_NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------- 试读：轻量字数表（完整节选在 js/writing-previews.js，点开才加载） ---------- */
  var READ_META = /* __READ_META_START__ */ {"fanqie-01":{"c":3732,"m":8},"fanqie-02":{"c":3855,"m":9},"fanqie-03":{"c":3938,"m":9},"fanqie-04":{"c":3875,"m":9},"fanqie-05":{"c":3803,"m":8},"fanqie-06":{"c":3941,"m":9},"fanqie-07":{"c":3924,"m":9},"fanqie-08":{"c":3918,"m":9},"fanqie-09":{"c":3812,"m":8},"fanqie-10":{"c":3768,"m":8},"fanqie-11":{"c":3683,"m":8},"fanqie-12":{"c":3637,"m":8},"orig-01":{"c":3845,"m":9},"orig-02":{"c":3856,"m":9},"orig-03":{"c":3889,"m":9},"orig-04":{"c":3782,"m":8},"orig-05":{"c":3845,"m":9},"orig-06":{"c":3807,"m":8},"orig-07":{"c":3860,"m":9},"orig-08":{"c":3853,"m":9},"orig-09":{"c":3858,"m":9},"orig-10":{"c":3852,"m":9},"orig-11":{"c":3576,"m":8},"orig-12":{"c":3722,"m":8},"seq-13":{"c":3890,"m":9},"seq-14":{"c":3865,"m":9},"seq-15":{"c":3853,"m":9},"seq-16":{"c":3897,"m":9},"seq-17":{"c":3864,"m":9},"seq-18":{"c":3864,"m":9},"seq-19":{"c":3875,"m":9},"seq-20":{"c":3868,"m":9},"seq-21":{"c":3851,"m":9},"seq-22":{"c":3883,"m":9},"seq-23":{"c":3866,"m":9},"seq-24":{"c":3843,"m":9}} /* __READ_META_END__ */;
  function readCount(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function readId(section, i) {
    if (section === 'fanqie') return 'fanqie-' + pad2(i + 1);
    if (section === 'orig') return 'orig-' + pad2(i + 1);
    return 'seq-' + pad2(i + 13);
  }
  function readBtn(id, title, cls) {
    var m = READ_META[id] || { c: 0, m: 1 };
    return '<button type="button" class="wr-read ' + (cls || '') + '" data-preview="' + id + '"' +
      ' data-pv-title="' + esc(title) + '" data-pv-chars="' + m.c + '" aria-haspopup="dialog"' +
      ' aria-label="试读《' + esc(title) + '》节选 · 约 ' + readCount(m.c) + ' 字">' +
      '<span class="wr-rd-star" aria-hidden="true">✦</span>' +
      '<span class="wr-rd-t">试读</span>' +
      '<span class="wr-rd-n">' + readCount(m.c) + ' 字</span></button>';
  }
  function readAlt(id, title, cls, label) {
    var m = READ_META[id] || { c: 0, m: 1 };
    return '<button type="button" class="wr-read-alt ' + (cls || '') + '" data-read-trigger="' + id + '"' +
      ' data-pv-title="' + esc(title) + '" data-pv-chars="' + m.c + '" aria-haspopup="dialog"' +
      ' aria-label="试读《' + esc(title) + '》节选 · 约 ' + readCount(m.c) + ' 字">' +
      '<span class="wr-rd-star" aria-hidden="true">✦</span>' +
      '<span class="wr-rd-t">' + (label || '试读节选') + '</span>' +
      '<span class="wr-rd-n">' + readCount(m.c) + ' 字</span></button>';
  }

  function buildCoverflow(list) {
    var data = readList(list);
    var N = data.length;
    if (!N) return;

    var host = document.createElement('div');
    host.className = 'wr-cf';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-roledescription', '封面流转');
    host.setAttribute('aria-label', '番茄小说十二本作品：左右切换封面，点中间一本去番茄读');
    host.innerHTML =
      '<div class="cf-top"><p class="cf-top-l"><span class="cf-dot" aria-hidden="true"></span>封面流转<i>Coverflow</i></p><p class="cf-count" aria-hidden="true"><b>01</b><span>/ ' + pad2(N) + '</span></p></div>' +
      '<div class="cf-stage"><div class="cf-track"></div></div>' +
      '<div class="cf-ctl">' +
        '<button type="button" class="wr-btn cf-prev" aria-label="上一本">' + ICON_PREV + '</button>' +
        '<div class="cf-ticks" role="group" aria-label="翻到某一本"></div>' +
        '<button type="button" class="wr-btn cf-next" aria-label="下一本">' + ICON_NEXT + '</button>' +
      '</div>' +
      '<div class="cf-cap"></div>' +
      '<p class="sr-only" aria-live="polite"></p>';

    var stage = $('.cf-stage', host), track = $('.cf-track', host);
    var ticksWrap = $('.cf-ticks', host), capEl = $('.cf-cap', host);
    var counter = $('.cf-count b', host), live = $('.sr-only', host);
    var prevBtn = $('.cf-prev', host), nextBtn = $('.cf-next', host);
    var cards = [], slots = [], reads = [], ticks = [], cur = 0;

    data.forEach(function (b, i) {
      var id = readId('fanqie', i);
      var slot = document.createElement('div');
      slot.className = 'cf-slot';
      slot.setAttribute('data-i', String(i));
      var a = document.createElement('a');
      a.className = 'cf-card';
      a.href = b.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.draggable = false;
      a.setAttribute('data-i', String(i));
      a.innerHTML = coverHTML(b, COVER_SPECS[i] || COVER_SPECS[0]);
      slot.appendChild(a);
      slot.insertAdjacentHTML('beforeend', readBtn(id, b.title, 'cf-read'));
      track.appendChild(slot);
      cards.push(a);
      slots.push(slot);
      reads.push($('.cf-read', slot));

      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'cf-tick';
      t.setAttribute('aria-label', '翻到第 ' + (i + 1) + ' 本 · ' + b.title);
      t.addEventListener('click', function () { go(i); });
      ticksWrap.appendChild(t);
      ticks.push(t);
    });

    /* 位置表：x 以封面宽为单位；y/z 为 px；ry 为侧面内转角度 */
    var CFG = {
      wide: [
        { x: 0, y: 0, z: 70, ry: 0, s: 1, o: 1 },
        { x: 0.80, y: 10, z: -10, ry: 31, s: 0.84, o: 0.95 },
        { x: 1.31, y: 26, z: -120, ry: 41, s: 0.68, o: 0.62 },
        { x: 1.57, y: 42, z: -200, ry: 47, s: 0.56, o: 0.24 },
        { x: 1.8, y: 52, z: -260, ry: 50, s: 0.5, o: 0 }
      ],
      compact: [
        { x: 0, y: 0, z: 40, ry: 0, s: 1, o: 1 },
        { x: 0.70, y: 8, z: -10, ry: 28, s: 0.8, o: 0.92 },
        { x: 1.0, y: 20, z: -120, ry: 36, s: 0.6, o: 0.42 },
        { x: 1.16, y: 28, z: -180, ry: 40, s: 0.52, o: 0 },
        { x: 1.3, y: 34, z: -230, ry: 44, s: 0.46, o: 0 }
      ]
    };

    function layout() {
      var cw = cards[0].offsetWidth || 250;
      var compact = stage.clientWidth < 640;
      var set = compact ? CFG.compact : CFG.wide;
      slots.forEach(function (slot, k) {
        var o = k - cur;
        if (o > N / 2) o -= N;
        if (o < -N / 2) o += N;
        var a = Math.min(Math.abs(o), 4);
        var c = set[a];
        var sign = o < 0 ? -1 : 1;
        var el = cards[k];
        var far = a >= 4;
        var out = Math.abs(o) >= 3;
        slot.style.setProperty('--x', (o === 0 ? 0 : sign * c.x * cw).toFixed(1) + 'px');
        slot.style.setProperty('--y', c.y + 'px');
        slot.style.setProperty('--z', c.z + 'px');
        slot.style.setProperty('--ry', (sign * c.ry) + 'deg');
        slot.style.setProperty('--s', String(c.s));
        slot.style.setProperty('--o', String(c.o));
        slot.style.zIndex = String(100 - Math.abs(o));
        slot.classList.toggle('is-active', o === 0);
        slot.classList.toggle('is-far', far);
        slot.classList.toggle('is-out', out);
        el.classList.toggle('is-active', o === 0);
        el.classList.toggle('is-far', far);
        el.tabIndex = out ? -1 : 0;
        reads[k].tabIndex = out ? -1 : 0;
        if (out) {
          el.setAttribute('aria-hidden', 'true');
          reads[k].setAttribute('aria-hidden', 'true');
          slot.setAttribute('inert', '');
        } else {
          el.removeAttribute('aria-hidden');
          reads[k].removeAttribute('aria-hidden');
          slot.removeAttribute('inert');
        }
        el.setAttribute('aria-label', o === 0
          ? '去番茄小说读《' + data[k].title + '》（新标签页打开）'
          : '把《' + data[k].title + '》转到中间（第 ' + (k + 1) + ' 本，共 ' + N + ' 本）');
        reads[k].setAttribute('aria-label', '试读《' + data[k].title + '》节选 · 约 ' +
          readCount((READ_META[readId('fanqie', k)] || { c: 0 }).c) + ' 字');
      });
    }

    function capHTML(b, i) {
      var id = readId('fanqie', i);
      return '<div class="cf-cap-main">' +
        '<p class="cf-cap-k">Nº ' + esc(b.n) + ' · 番茄小说 · 共 ' + N + ' 本</p>' +
        '<h3 class="cf-cap-t">' + esc(b.title) + '</h3>' +
        '<p class="cf-cap-m">' + b.lines.map(esc).join('<br />') + '</p>' +
        '</div>' +
        '<div class="cf-cap-acts">' +
          readAlt(id, b.title, 'cf-read-alt', '试读节选') +
          '<button type="button" class="wr-cta cf-cta" aria-label="去番茄小说读《' + esc(b.title) + '》（新标签页打开）"><span>去读</span><i class="arr" aria-hidden="true">→</i></button>' +
        '</div>';
    }

    function syncUI(animate) {
      var b = data[cur];
      counter.textContent = pad2(cur + 1);
      if (animate) { counter.classList.remove('is-tick'); reflow(counter); counter.classList.add('is-tick'); }
      ticks.forEach(function (t, i) {
        if (i === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      capEl.innerHTML = capHTML(b, cur);
      capEl.classList.remove('is-enter');
      if (animate) { reflow(capEl); capEl.classList.add('is-enter'); }
      var cta = $('.cf-cta', capEl);
      cta.addEventListener('click', function () { cards[cur].click(); });
      prevBtn.disabled = false;
      nextBtn.disabled = false;
      live.textContent = '第 ' + (cur + 1) + ' 本，共 ' + N + ' 本：' + b.title;
    }

    function go(i, animate) {
      i = ((i % N) + N) % N;
      var changed = i !== cur;
      cur = i;
      layout();
      syncUI(changed && animate !== false);
    }

    cards.forEach(function (a, k) {
      a.addEventListener('click', function (e) {
        if (suppressClick) { e.preventDefault(); return; }
        if (k !== cur) { e.preventDefault(); go(k); }
      });
    });
    prevBtn.addEventListener('click', function () { go(cur - 1); });
    nextBtn.addEventListener('click', function () { go(cur + 1); });

    host.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
    });

    /* 拖拽 / 滑动 */
    var drag = null, suppressClick = false;
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        drag.moved = true;
        stage.classList.add('is-dragging');
      }
      if (drag.moved) {
        drag.dx = dx;
        track.style.setProperty('--drag', clamp(dx, -stage.clientWidth * 0.4, stage.clientWidth * 0.4).toFixed(1) + 'px');
      }
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      stage.classList.remove('is-dragging');
      track.style.removeProperty('--drag');
      if (d.moved) {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 80);
        if (Math.abs(d.dx) > 38) go(cur + (d.dx < 0 ? 1 : -1));
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', function () { layout(); });

    registerArrows(host, function (d) { go(cur + d); });
    list.parentNode.insertBefore(host, list);
    list.parentNode.removeChild(list);
    layout();
    syncUI(false);
    host.classList.add('is-ready');
  }

  /* ============================================================
     三、原作 12 册 · 册页翻读（真实叠页）
     ============================================================ */
  function buildBook(list) {
    var data = readList(list);
    var N = data.length;
    if (!N) return;
    data.forEach(function (b, i) {
      b.vol = parseInt(b.n, 10) || (i + 1);
      b.name = b.title.replace(/^第\s*\d+\s*册\s*[·・]\s*/, '');
      b.meta = b.lines[0] || '';
      b.parts = b.meta.split('·').map(function (s) { return s.trim(); }).filter(Boolean);
      b.size = b.parts[1] || '';
    });

    var host = document.createElement('div');
    host.className = 'wr-pf';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-roledescription', '册页');
    host.setAttribute('aria-label', '潘宫的秘密原作十二册：点右页、拖拽或按左右方向键翻页');
    host.innerHTML =
      '<div class="pf-top"><span>册页 · 点右页或左右滑动翻页</span><span class="pf-top-r"><b>司徒平安</b> 原作 · 十二册</span></div>' +
      '<div class="pf-stage"><div class="pf-book"></div></div>' +
      '<div class="pf-ctl">' +
        '<button type="button" class="wr-btn pf-prev" aria-label="翻到上一册">' + ICON_PREV + '</button>' +
        '<span class="pf-count" aria-hidden="true"></span>' +
        '<div class="pf-ticks" role="group" aria-label="翻到某一册"></div>' +
        '<button type="button" class="wr-btn pf-next" aria-label="翻到下一册">' + ICON_NEXT + '</button>' +
      '</div>' +
      '<p class="sr-only" aria-live="polite"></p>';

    var book = $('.pf-book', host), ticksWrap = $('.pf-ticks', host);
    var countEl = $('.pf-count', host), live = $('.sr-only', host);
    var prevBtn = $('.pf-prev', host), nextBtn = $('.pf-next', host);

    function plateHTML(b) {
      return '<div class="pf-plate-top"><span>潘宫的秘密 · 原作</span><span>司徒平安</span></div>' +
        '<div class="pf-plate-mid"><span class="pf-plate-no">' + pad2(b.vol) + '</span><span class="pf-plate-rule"></span>' +
        '<div class="pf-medal">' + emblemSVG(b.vol) + '</div></div>' +
        '<div class="pf-plate-bot"><span>第 ' + b.vol + ' 册</span><span>插图本 · 共十二册</span></div>';
    }
    function infoHTML(b) {
      var id = readId('orig', b.vol - 1);
      var fullTitle = '第 ' + b.vol + ' 册 · ' + b.name;
      var parts = b.parts.map(function (p) { return '<span>' + esc(p) + '</span>'; }).join('<i aria-hidden="true"></i>');
      return '<div class="pf-info-top"><span class="pf-vol">第 <b>' + b.vol + '</b> 册</span><span class="pf-origin">司徒平安 · 原作</span></div>' +
        '<h3 class="pf-name">' + esc(b.name) + '</h3>' +
        '<p class="pf-sub">潘宫的秘密</p>' +
        '<div class="pf-rule" aria-hidden="true"></div>' +
        '<div class="pf-meta">' + parts + '</div>' +
        '<p class="pf-line">带插图，用 Word 打开就能看。</p>' +
        '<div class="pf-spacer"></div>' +
        '<div class="pf-actions">' +
          readBtn(id, fullTitle, 'pf-read') +
          '<a class="pf-dl" href="' + esc(b.href) + '"' + (b.download ? ' download="' + esc(b.download) + '"' : '') + '>' +
            '<span class="pf-dl-main">下载 <i class="arr" aria-hidden="true">↓</i></span>' +
            '<span class="pf-dl-size">DOCX · ' + esc(b.size) + '</span>' +
          '</a>' +
        '</div>' +
        '<div class="pf-info-foot"><span>潘宫的秘密 · 原作</span><span>' + pad2(b.vol) + ' / ' + pad2(N) + '</span></div>';
    }
    function endHTML() {
      return '<div class="pf-plate-top"><span>潘宫的秘密 · 原作</span><span>终</span></div>' +
        '<div class="pf-plate-mid"><span class="pf-plate-no">十二</span><span class="pf-plate-rule"></span><div class="pf-medal">' + emblemSVG(12) + '</div></div>' +
        '<div class="pf-plate-bot"><span>司徒平安</span><span>全十二册</span></div>';
    }

    var base = document.createElement('div');
    base.className = 'pf-base';
    base.innerHTML = '<div class="pf-plate">' + plateHTML(data[0]) + '</div>';
    book.appendChild(base);

    var leaves = [], fronts = [], backs = [], ticks = [];
    data.forEach(function (b, i) {
      var leaf = document.createElement('div');
      leaf.className = 'pf-leaf';
      leaf.setAttribute('data-i', String(i));
      var front = document.createElement('div');
      front.className = 'pf-face pf-front pf-info';
      front.innerHTML = infoHTML(b);
      var back = document.createElement('div');
      back.className = 'pf-face pf-back pf-plate' + (i === N - 1 ? ' pf-end' : '');
      back.innerHTML = i < N - 1 ? plateHTML(data[i + 1]) : endHTML();
      leaf.appendChild(front);
      leaf.appendChild(back);
      book.appendChild(leaf);
      leaves.push(leaf); fronts.push(front); backs.push(back);

      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'pf-tick';
      t.setAttribute('aria-label', '翻到第 ' + b.vol + ' 册 · ' + b.name);
      t.addEventListener('click', function () { jump(i); });
      ticksWrap.appendChild(t);
      ticks.push(t);
    });

    var cur = 0, busy = false, timers = [];
    var DUR = 960, STAG = 80;

    function clearTimers() { timers.forEach(clearTimeout); timers = []; }

    function syncState() {
      leaves.forEach(function (leaf, k) {
        var flipped = k < cur;
        leaf.classList.toggle('is-flipped', flipped);
        leaf.classList.remove('is-turning', 'rev');
        if (!leaf.classList.contains('hide-z')) leaf.style.zIndex = String(flipped ? 40 + k : 20 - k);
      });
      fronts.forEach(function (f, k) {
        var on = k === cur;
        if (on) { f.removeAttribute('inert'); f.removeAttribute('aria-hidden'); }
        else { f.setAttribute('inert', ''); f.setAttribute('aria-hidden', 'true'); }
      });
      backs.forEach(function (b, k) {
        var on = k === cur - 1;
        if (on) { b.removeAttribute('inert'); b.removeAttribute('aria-hidden'); }
        else { b.setAttribute('inert', ''); b.setAttribute('aria-hidden', 'true'); }
      });
      base.setAttribute('aria-hidden', cur === 0 ? 'false' : 'true');
    }

    function syncUI(announce) {
      var b = data[cur];
      countEl.innerHTML = '第 <b>' + pad2(b.vol) + '</b> 册 · 共 ' + N + ' 册';
      ticks.forEach(function (t, i) {
        if (i === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      /* 翻页中不禁用按钮：禁用会让键盘焦点掉回 body，方向键就失灵了 */
      prevBtn.disabled = cur === 0;
      nextBtn.disabled = cur === N - 1;
      book.setAttribute('aria-busy', busy ? 'true' : 'false');
      if (announce !== false) live.textContent = '第 ' + b.vol + ' 册，共 ' + N + ' 册：' + b.name;
    }

    function turn(target, dir) {
      if (busy || target === cur || target < 0 || target >= N) return;
      if (reduce()) {
        cur = target;
        syncState();
        syncUI(true);
        return;
      }
      busy = true;
      var moving = [], order = 0, k;
      if (dir === 'next') {
        for (k = cur; k < target; k++) moving.push(k);
      } else {
        for (k = cur - 1; k >= target; k--) moving.push(k);
      }
      var count = moving.length;
      clearTimers();
      book.classList.add('is-turning');
      syncUI(false);
      moving.forEach(function (leafIdx, ord) {
        var leaf = leaves[leafIdx];
        leaf.style.zIndex = String(900 + ord);
        leaf.classList.add('is-turning');
        if (dir === 'prev') leaf.classList.add('rev');
        var t = setTimeout(function () {
          if (dir === 'next') leaf.classList.add('is-flipped');
          else leaf.classList.remove('is-flipped');
        }, ord * STAG);
        timers.push(t);
      });
      var total = (count - 1) * STAG + DUR + 70;
      timers.push(setTimeout(function () {
        cur = target;
        busy = false;
        book.classList.remove('is-turning');
        syncState();
        syncUI(true);
      }, total));
    }

    function step(d) { turn(cur + d, d > 0 ? 'next' : 'prev'); }
    function jump(i) {
      i = clamp(i, 0, N - 1);
      if (i === cur) return;
      turn(i, i > cur ? 'next' : 'prev');
    }

    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    host.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'Home') { e.preventDefault(); jump(0); }
      else if (e.key === 'End') { e.preventDefault(); jump(N - 1); }
    });

    /* 点右页翻下一册，点左页翻回上一册；下载按钮保持原样 */
    var suppressClick = false;
    book.addEventListener('click', function (e) {
      if (suppressClick) { e.preventDefault(); e.stopPropagation(); suppressClick = false; return; }
      if (e.target.closest('a, button')) return;
      if (busy) return;
      var r = book.getBoundingClientRect();
      if (e.clientX - r.left > r.width / 2) step(1); else step(-1);
    }, true);

    /* 拖拽 / 滑动翻页 */
    var drag = null;
    book.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) drag.moved = true;
      if (drag.moved) drag.dx = dx;
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      if (d.moved && Math.abs(d.dx) > 46) {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 90);
        if (d.dx < 0) step(1); else step(-1);
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    registerArrows(host, function (d) { step(d); });
    list.parentNode.insertBefore(host, list);
    list.parentNode.removeChild(list);
    syncState();
    syncUI(false);
  }

  /* ============================================================
     四、续写 12 册 · 手稿卡扇
     ============================================================ */
  function buildDeck(list) {
    var data = readList(list);
    var N = data.length;
    if (!N) return;
    data.forEach(function (b, i) {
      b.vol = parseInt(b.n, 10) || (13 + i);
      b.name = b.title.replace(/^第\s*\d+\s*册\s*[·・]\s*/, '');
      b.metaLine = b.lines[0] || 'DOCX';
      b.size = b.metaLine.replace(/^DOCX\s*[·・]\s*/i, '').trim();
    });

    var host = document.createElement('div');
    host.className = 'wr-dk';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-roledescription', '手稿卡扇');
    host.setAttribute('aria-label', '潘宫的秘密续写十二册：翻卡查看，点最前一张下载 DOCX');
    host.innerHTML =
      '<div class="dk-main">' +
        '<div class="dk-info">' +
          '<span class="dk-ghost" aria-hidden="true"></span>' +
          '<p class="dk-kicker"><span class="dk-badge">续写</span><span class="dk-no"></span><i aria-hidden="true">·</i><span class="dk-total"></span></p>' +
          '<h3 class="dk-name"></h3>' +
          '<p class="dk-meta"></p>' +
          '<p class="dk-line">点最前一张卡片，直接下载这一册的 DOCX；点后面的卡片，或两侧的箭头，把它换到最前。</p>' +
          '<div class="dk-actions">' +
            '<button type="button" class="wr-read-alt dk-read-alt" data-read-trigger="seq-13"><span class="wr-rd-star" aria-hidden="true">✦</span><span class="wr-rd-t">试读节选</span><span class="wr-rd-n"></span></button>' +
            '<button type="button" class="wr-cta dk-dl"><span class="dk-dl-main">下载 <i class="arr" aria-hidden="true">↓</i></span><span class="dk-dl-size"></span></button>' +
          '</div>' +
        '</div>' +
        '<div class="dk-fan-wrap"><div class="dk-stage"><div class="dk-fan"></div></div></div>' +
      '</div>' +
      '<div class="dk-ctl">' +
        '<button type="button" class="wr-btn dk-prev" aria-label="上一册">' + ICON_PREV + '</button>' +
        '<div class="dk-ticks" role="group" aria-label="翻到某一册"></div>' +
        '<button type="button" class="wr-btn dk-next" aria-label="下一册">' + ICON_NEXT + '</button>' +
        '<button type="button" class="dk-auto" aria-pressed="true" aria-label="自动流转"><i aria-hidden="true"></i><span>自动流转</span></button>' +
      '</div>' +
      '<p class="sr-only" aria-live="polite"></p>';

    var info = $('.dk-info', host), fan = $('.dk-fan', host), stage = $('.dk-stage', host);
    var ticksWrap = $('.dk-ticks', host), live = $('.sr-only', host);
    var prevBtn = $('.dk-prev', host), nextBtn = $('.dk-next', host);
    var autoBtn = $('.dk-auto', host), cta = $('.dk-dl', host);
    var cards = [], slots = [], reads = [], ticks = [], cur = 0;
    var suppressClick = false;

    data.forEach(function (b, i) {
      var id = readId('seq', i);
      var fullTitle = '第 ' + b.vol + ' 册 · ' + b.name;
      var slot = document.createElement('div');
      slot.className = 'dk-slot';
      slot.setAttribute('data-i', String(i));
      var a = document.createElement('a');
      a.className = 'dk-card';
      a.href = b.href;
      a.draggable = false;
      if (b.download) a.setAttribute('download', b.download);
      a.setAttribute('data-i', String(i));
      a.setAttribute('data-tint', String(i % 3));
      a.innerHTML =
        '<span class="dk-card-rule" aria-hidden="true"></span>' +
        '<span class="dk-card-ghost" aria-hidden="true">' + b.vol + '</span>' +
        '<span class="dk-card-top"><span class="dk-tag">续写</span><span class="dk-card-no">NO. ' + b.vol + '</span></span>' +
        '<span class="dk-card-mid"><span class="dk-card-name">' + esc(b.name) + '</span><span class="dk-card-glyph" aria-hidden="true">' + glyphSVG(b.vol) + '</span></span>' +
        '<span class="dk-card-bot"><span>第 ' + b.vol + ' 册</span></span>';
      slot.appendChild(a);
      slot.insertAdjacentHTML('beforeend', readBtn(id, fullTitle, 'dk-read'));
      fan.appendChild(slot);
      cards.push(a);
      slots.push(slot);
      reads.push($('.dk-read', slot));

      var t = document.createElement('button');
      t.type = 'button';
      t.className = 'dk-tick';
      t.textContent = String(b.vol);
      t.setAttribute('aria-label', '翻到第 ' + b.vol + ' 册 · ' + b.name);
      t.addEventListener('click', function () { go(i); });
      ticksWrap.appendChild(t);
      ticks.push(t);
    });

    function render() {
      var compact = stage.clientWidth < 480;
      var step = compact ? 3.9 : 5.6;
      slots.forEach(function (slot, i) {
        var card = cards[i];
        var r = (i - cur + N) % N;
        var k = Math.ceil(r / 2);
        var side = r === 0 ? 0 : (r % 2 === 1 ? -1 : 1);
        var ang = side * k * step;
        var sc = r === 0 ? 1.045 : Math.max(.86, 1 - k * .021);
        slot.style.setProperty('--rot', ang.toFixed(2) + 'deg');
        slot.style.setProperty('--sc', sc.toFixed(3));
        slot.style.setProperty('--tx', '0px');
        slot.style.setProperty('--ty', r === 0 ? '-4px' : (k * 0.8).toFixed(1) + 'px');
        slot.style.setProperty('--z', String(100 - r));
        slot.style.setProperty('--o', r === 0 ? '1' : String(Math.max(.72, .97 - k * .03)));
        slot.classList.toggle('is-front', r === 0);
        card.classList.toggle('is-front', r === 0);
        card.tabIndex = r <= 6 ? 0 : -1;
        reads[i].tabIndex = r <= 6 ? 0 : -1;
        if (r > 6) slot.setAttribute('inert', ''); else slot.removeAttribute('inert');
        if (r === 0) {
          card.setAttribute('aria-label', '下载《' + data[i].name + '》DOCX（第 ' + data[i].vol + ' 册，续写）');
        } else {
          card.setAttribute('aria-label', '把《' + data[i].name + '》换到最前（第 ' + data[i].vol + ' 册，续写）');
        }
        reads[i].setAttribute('aria-label', '试读《第 ' + data[i].vol + ' 册 · ' + data[i].name + '》节选 · 约 ' +
          readCount((READ_META[readId('seq', i)] || { c: 0 }).c) + ' 字');
      });
    }

    function syncInfo(animate) {
      var b = data[cur];
      $('.dk-ghost', info).textContent = pad2(b.vol);
      $('.dk-no', info).textContent = '第 ' + b.vol + ' 册';
      $('.dk-total', info).textContent = '共 24 册';
      $('.dk-name', info).textContent = b.name;
      $('.dk-meta', info).innerHTML = '<span>DOCX</span><i aria-hidden="true"></i><span>' + esc(b.size) + '</span><i aria-hidden="true"></i><span>续写 · 第 ' + b.vol + ' 册</span>';
      $('.dk-dl-size', info).textContent = 'DOCX · ' + b.size;
      cta.setAttribute('aria-label', '下载《' + b.name + '》DOCX（第 ' + b.vol + ' 册，续写）');
      var altRead = $('.dk-read-alt', info);
      var rid = readId('seq', cur);
      var rmeta = READ_META[rid] || { c: 0, m: 1 };
      var fullTitle = '第 ' + b.vol + ' 册 · ' + b.name;
      altRead.setAttribute('data-read-trigger', rid);
      altRead.setAttribute('data-pv-title', fullTitle);
      altRead.setAttribute('data-pv-chars', String(rmeta.c));
      altRead.setAttribute('aria-label', '试读《' + fullTitle + '》节选 · 约 ' + readCount(rmeta.c) + ' 字');
      $('.wr-rd-n', altRead).textContent = readCount(rmeta.c) + ' 字';
      ticks.forEach(function (t, i) {
        if (i === cur) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      });
      info.classList.remove('is-enter');
      if (animate) { reflow(info); info.classList.add('is-enter'); }
      live.textContent = '第 ' + b.vol + ' 册，续写：' + b.name + '，' + b.metaLine;
    }

    var auto = !reduce();
    var hoverPaused = false, focusPaused = false, timer = 0, inView = true;

    function clearAuto() { clearTimeout(timer); timer = 0; }
    function scheduleAuto() {
      clearAuto();
      if (!auto || hoverPaused || focusPaused || !inView || document.hidden ||
          document.documentElement.classList.contains('pv-open')) return;
      timer = setTimeout(function () {
        if (!auto || hoverPaused || focusPaused || !inView || document.hidden ||
            document.documentElement.classList.contains('pv-open')) return;
        go(cur + 1, true);
      }, 5200);
    }
    /* 只在这一叠卡真的出现在视野里时才流转，免得读者还在上面两节，卡片已经自己翻走 */
    if ('IntersectionObserver' in window) {
      inView = false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          inView = en.isIntersecting;
          if (inView) scheduleAuto(); else clearAuto();
        });
      }, { threshold: 0.25 });
      io.observe(host);
    }
    function setAuto(on) {
      auto = on;
      autoBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (on) scheduleAuto(); else clearAuto();
    }
    if (reduce()) {
      auto = false;
      autoBtn.hidden = true;
    }

    function go(i, animate) {
      i = ((i % N) + N) % N;
      cur = i;
      render();
      syncInfo(animate !== false);
      scheduleAuto();
    }

    cards.forEach(function (a, i) {
      a.addEventListener('click', function (e) {
        if (suppressClick) { e.preventDefault(); return; }
        if (i !== cur) { e.preventDefault(); go(i); }
        /* 最前一张：保留 <a download> 的默认下载 */
      });
    });
    ticks.forEach(function (t, i) { t.addEventListener('click', function () { go(i); }); });
    prevBtn.addEventListener('click', function () { go(cur - 1); });
    nextBtn.addEventListener('click', function () { go(cur + 1); });
    cta.addEventListener('click', function () { cards[cur].click(); });
    autoBtn.addEventListener('click', function () { setAuto(!auto); });

    host.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
      else if (e.key === 'Home') { e.preventDefault(); go(0); }
      else if (e.key === 'End') { e.preventDefault(); go(N - 1); }
    });

    /* 悬停 / 聚焦时暂停自动流转，离开后继续 */
    host.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch') return;
      hoverPaused = true; clearAuto();
    });
    host.addEventListener('pointerleave', function () {
      hoverPaused = false; scheduleAuto();
    });
    /* 键盘 Tab 进来时暂停；鼠标点按钮/卡片留下的焦点不算，否则点过一次就再也不会自动流转了 */
    host.addEventListener('focusin', function (e) {
      var t = e.target;
      var kb = false;
      try { kb = !!(t && t.matches && t.matches(':focus-visible')); } catch (err) { kb = false; }
      if (kb) { focusPaused = true; clearAuto(); }
    });
    host.addEventListener('focusout', function () {
      setTimeout(function () {
        if (!host.contains(document.activeElement)) { focusPaused = false; scheduleAuto(); }
      }, 0);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) clearAuto(); else scheduleAuto();
    });

    /* 左右滑动换卡 */
    var drag = null;
    fan.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) drag.moved = true;
      if (drag.moved) drag.dx = dx;
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return;
      var d = drag; drag = null;
      if (d.moved && Math.abs(d.dx) > 44) {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 90);
        if (d.dx < 0) go(cur + 1); else go(cur - 1);
      }
    }
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', function () { render(); });

    registerArrows(host, function (d) { go(cur + d); });
    list.parentNode.insertBefore(host, list);
    list.parentNode.removeChild(list);
    render();
    syncInfo(false);
    scheduleAuto();
  }

  /* ============================================================
     五、写作工程 · 书脊档案
     ============================================================ */
  function buildArchive(list) {
    var data = readList(list);
    var N = data.length;
    if (!N) return;

    var host = document.createElement('div');
    host.className = 'wr-arch';
    host.setAttribute('role', 'group');
    host.setAttribute('aria-label', '写作工程五项：选一本书脊，查看简介并前往 GitHub');

    var spines = data.map(function (b, i) {
      return '<button type="button" role="tab" class="arch-spine" id="arch-tab-' + i + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-controls="arch-panel-' + i + '" tabindex="' + (i === 0 ? '0' : '-1') + '" data-i="' + i + '">' +
        '<span class="arch-idx">' + esc(b.n) + '</span>' +
        '<span class="arch-vt">' + esc(b.title) + '</span>' +
        '<span class="arch-orn" aria-hidden="true"></span>' +
        '</button>';
    }).join('');

    var panels = data.map(function (b, i) {
      return '<div class="arch-panel" id="arch-panel-' + i + '" role="tabpanel" aria-labelledby="arch-tab-' + i + '" tabindex="0"' + (i === 0 ? '' : ' hidden') + '>' +
        '<span class="arch-ghost" aria-hidden="true">' + esc(b.n) + '</span>' +
        '<p class="arch-k"><b>' + esc(b.n) + '</b><i aria-hidden="true"></i><span>写作工程 · 共 ' + N + ' 项</span></p>' +
        '<h3 class="arch-title">' + esc(b.title) + '</h3>' +
        '<p class="arch-desc">' + esc(b.lines.join(' ')) + '</p>' +
        '<div class="arch-foot">' +
          '<a class="arch-go" href="' + esc(b.href) + '" target="_blank" rel="noopener"><span>在 GitHub 查看</span><i aria-hidden="true">↗</i></a>' +
          '<span class="arch-note">仓库私有 · 需有权限的 GitHub 账号</span>' +
        '</div>' +
        '</div>';
    }).join('');

    host.innerHTML =
      '<div class="arch-main">' +
        '<div class="arch-shelf" role="tablist" aria-label="写作工程五项" aria-orientation="horizontal">' + spines + '</div>' +
        '<div class="arch-desk">' + panels + '</div>' +
      '</div>' +
      '<p class="sr-only" aria-live="polite"></p>';

    var shelf = $('.arch-shelf', host), tabs = $$('.arch-spine', host), panes = $$('.arch-panel', host);
    var live = $('.sr-only', host), cur = 0;

    function select(i, focusTab) {
      if (i < 0 || i >= N) return;
      cur = i;
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panes.forEach(function (p, k) {
        var on = k === i;
        p.hidden = !on;
        if (on) {
          p.classList.remove('is-enter');
          if (!reduce()) { reflow(p); p.classList.add('is-enter'); }
        } else {
          p.classList.remove('is-enter');
        }
      });
      if (focusTab) tabs[i].focus();
      live.textContent = '写作工程 ' + data[i].n + '：' + data[i].title;
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
    });
    shelf.addEventListener('keydown', function (e) {
      var next = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (cur + 1) % N;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (cur - 1 + N) % N;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = N - 1;
      if (next >= 0) { e.preventDefault(); select(next, true); }
    });

    registerArrows(host, function (d) { select((cur + d + N) % N); });
    list.parentNode.insertBefore(host, list);
    list.parentNode.removeChild(list);
  }

  /* ============================================================
     五·半、试读阅读器
     ------------------------------------------------------------
     首次点击「试读」才注入 js/writing-previews.js（约 0.5 MB）。
     纸面阅读层：滚动进度、Esc / 点外关闭、焦点圈定与归还、body 滚动锁。
     ============================================================ */
  var PV_SECTION = { fanqie: '番茄小说', orig: '潘宫的秘密 · 原作', seq: '潘宫的秘密 · 续写' };
  var pvLayer = null, pvEls = null, pvOpen = false, pvToken = 0, pvTrigger = null, pvPad = '';
  var pvDataPromise = null, pvRaf = 0;

  function pvHeadingKind(s) {
    if (/^第[0-9０-９零一二三四五六七八九十百千]+[章卷回]/.test(s) && s.length < 44) return 'chap';
    if (/^第[一二三四五六七八九十]+(?:小节|个故事)[：:]/.test(s) && s.length < 56) return 'sub';
    return '';
  }

  function pvBuildLayer() {
    if (pvLayer) return;
    var el = document.createElement('div');
    el.className = 'wr-pv';
    el.id = 'wrPreview';
    el.hidden = true;
    el.innerHTML =
      '<div class="pv-veil" data-pv-close aria-hidden="true"></div>' +
      '<section class="pv-dialog" role="dialog" aria-modal="true" aria-labelledby="pvTitle" aria-describedby="pvMeta" tabindex="-1">' +
        '<div class="pv-progress" aria-hidden="true"><i id="pvBar"></i></div>' +
        '<header class="pv-head">' +
          '<div class="pv-head-main">' +
            '<p class="pv-kicker"><span class="pv-seal" aria-hidden="true">试</span><span id="pvSection">试读</span><i aria-hidden="true">EXCERPT</i></p>' +
            '<h2 class="pv-title" id="pvTitle">试读</h2>' +
            '<p class="pv-meta" id="pvMeta">试读节选</p>' +
            '<p class="pv-source" id="pvSource"></p>' +
          '</div>' +
          '<div class="pv-tools">' +
            '<span class="pv-pct" id="pvPct" aria-hidden="true">0%</span>' +
            '<button type="button" class="pv-close" data-pv-close aria-label="关闭试读" title="关闭（Esc）">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
            '</button>' +
          '</div>' +
        '</header>' +
        '<div class="pv-scroll" id="pvScroll" tabindex="0" role="region" aria-label="试读正文">' +
          '<article class="pv-body" id="pvBody"></article>' +
          '<footer class="pv-end" id="pvEnd" hidden>' +
            '<div class="pv-end-orn" aria-hidden="true">✦</div>' +
            '<p class="pv-end-k">试读到这里</p>' +
            '<p class="pv-end-note" id="pvEndNote"></p>' +
            '<a class="pv-go" id="pvGo" href="#" target="_blank" rel="noopener">去读全本 <i aria-hidden="true">→</i></a>' +
            '<p class="pv-end-small" id="pvEndSmall"></p>' +
          '</footer>' +
        '</div>' +
      '</section>';
    document.body.appendChild(el);
    pvLayer = el;
    pvEls = {
      dialog: $('.pv-dialog', el), scroll: $('#pvScroll', el), body: $('#pvBody', el),
      end: $('#pvEnd', el), endNote: $('#pvEndNote', el), go: $('#pvGo', el),
      endSmall: $('#pvEndSmall', el), title: $('#pvTitle', el), meta: $('#pvMeta', el),
      source: $('#pvSource', el), section: $('#pvSection', el), pct: $('#pvPct', el)
    };
    el.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-pv-close]')) closePreview();
    });
    pvEls.scroll.addEventListener('scroll', function () {
      if (pvRaf) return;
      pvRaf = requestAnimationFrame(function () { pvRaf = 0; pvUpdateProgress(); });
    }, { passive: true });
  }

  function pvUpdateProgress() {
    if (!pvEls) return;
    var s = pvEls.scroll;
    var max = s.scrollHeight - s.clientHeight;
    var r = max > 0 ? Math.min(1, Math.max(0, s.scrollTop / max)) : 1;
    pvLayer.style.setProperty('--pv-progress', r.toFixed(4));
    pvEls.pct.textContent = Math.round(r * 100) + '%';
  }

  function pvFocusables() {
    if (!pvEls) return [];
    return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', pvEls.dialog).filter(function (x) {
      return x.offsetParent !== null && !x.closest('[hidden]');
    });
  }

  function pvKeydown(e) {
    if (!pvOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closePreview();
      return;
    }
    if (e.key === 'Tab') {
      var f = pvFocusables();
      if (!f.length) { e.preventDefault(); pvEls.dialog.focus(); return; }
      var first = f[0], last = f[f.length - 1], ae = document.activeElement;
      var inside = !!(ae && pvEls.dialog.contains(ae));
      if (e.shiftKey) {
        if (!inside || ae === first || ae === pvEls.dialog) { e.preventDefault(); last.focus(); }
      } else if (!inside || ae === last) {
        e.preventDefault();
        first.focus();
      }
      e.stopPropagation();
      return;
    }
    /* Keyboard reading while the dialog owns focus; page shortcuts stay out. */
    if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      var k = e.key;
      var ae2 = document.activeElement;
      var onControl = !!(ae2 && ae2.closest && ae2.closest('button, a'));
      if (!onControl && (k === 'PageDown' || k === 'PageUp' || k === 'ArrowDown' || k === 'ArrowUp' ||
          k === 'Home' || k === 'End' || k === ' ')) {
        var s = pvEls.scroll, page = s.clientHeight * 0.86;
        e.preventDefault();
        if (k === 'PageDown' || k === ' ') s.scrollTop += page;
        else if (k === 'PageUp') s.scrollTop -= page;
        else if (k === 'ArrowDown') s.scrollTop += 120;
        else if (k === 'ArrowUp') s.scrollTop -= 120;
        else if (k === 'Home') s.scrollTop = 0;
        else if (k === 'End') s.scrollTop = s.scrollHeight;
        e.stopPropagation();
        return;
      }
    }
    e.stopPropagation();
  }

  function pvLoad() {
    if (window.WRITING_PREVIEWS) return Promise.resolve(window.WRITING_PREVIEWS);
    if (pvDataPromise) return pvDataPromise;
    pvDataPromise = new Promise(function (resolve, reject) {
      var src = 'js/writing-previews.js';
      var me = document.querySelector('script[src*="writing-ui.js"]');
      if (me) {
        var m = /writing-ui\.js\?([^"#]+)/.exec(me.getAttribute('src') || '');
        if (m) src += '?' + m[1];
      }
      var s = document.createElement('script');
      s.async = true;
      s.src = src;
      s.onload = function () {
        if (window.WRITING_PREVIEWS) resolve(window.WRITING_PREVIEWS);
        else { pvDataPromise = null; reject(new Error('previews empty')); }
      };
      s.onerror = function () { pvDataPromise = null; reject(new Error('previews failed')); };
      document.head.appendChild(s);
    });
    return pvDataPromise;
  }

  function pvRender(p) {
    pvEls.section.textContent = (p.sectionLabel || PV_SECTION[p.section] || '试读') + ' · 试读';
    pvEls.title.textContent = p.title;
    pvEls.meta.textContent = '试读节选 · 约 ' + readCount(p.chars) + ' 字 · 读完约 ' + p.readTime + ' 分钟';
    pvEls.source.textContent = p.sourceDetail || p.sourceLabel || '';
    var frag = document.createDocumentFragment();
    p.paragraphs.forEach(function (txt) {
      var kind = pvHeadingKind(txt);
      var node;
      if (kind === 'chap') { node = document.createElement('h3'); node.className = 'pv-chap'; }
      else if (kind === 'sub') { node = document.createElement('h4'); node.className = 'pv-sub'; }
      else { node = document.createElement('p'); node.className = 'pv-p'; }
      node.textContent = txt;
      frag.appendChild(node);
    });
    pvEls.body.innerHTML = '';
    pvEls.body.appendChild(frag);
    pvEls.body.setAttribute('aria-busy', 'false');
    pvEls.end.hidden = false;
    pvEls.endNote.textContent = p.section === 'fanqie'
      ? '《' + p.title + '》的后续，在番茄小说上。'
      : '《' + p.name + '》全本是一册 DOCX，可以下载慢慢读。';
    var go = pvEls.go;
    if (p.section === 'fanqie') {
      go.href = p.sourceUrl;
      go.setAttribute('target', '_blank');
      go.setAttribute('rel', 'noopener');
      go.removeAttribute('download');
      go.innerHTML = '去番茄读全本 <i aria-hidden="true">↗</i>';
      go.setAttribute('aria-label', '去番茄小说读《' + p.title + '》全本（新标签页打开）');
      pvEls.endSmall.textContent = '番茄小说 · ' + p.chapterLabel + ' · 试读节选';
    } else {
      go.href = p.downloadUrl;
      go.removeAttribute('target');
      go.removeAttribute('rel');
      go.setAttribute('download', p.downloadName || '');
      go.innerHTML = '下载全本 DOCX <i aria-hidden="true">↓</i>';
      go.setAttribute('aria-label', '下载《' + p.title + '》DOCX 全本');
      pvEls.endSmall.textContent = '潘宫的秘密 · ' + (p.volume || '') + ' · 试读节选 · 约 ' + readCount(p.chars) + ' 字';
    }
    pvEls.scroll.scrollTop = 0;
    pvLayer.style.setProperty('--pv-progress', '0');
    pvEls.pct.textContent = '0%';
    requestAnimationFrame(function () { if (pvOpen) pvUpdateProgress(); });
  }

  function pvShowError(id, title) {
    pvEls.meta.textContent = '试读节选 · 暂时没有展开';
    pvEls.source.textContent = '';
    pvEls.end.hidden = true;
    pvEls.body.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'pv-error';
    var k = document.createElement('p'); k.className = 'pv-error-k'; k.textContent = '书页暂时没有展开';
    var n = document.createElement('p'); n.className = 'pv-error-n';
    n.textContent = '可以照常去读全本，或者改在独立页面里试读这一节。';
    var a = document.createElement('a'); a.className = 'pv-go'; a.href = 'assets/previews/' + id + '.html';
    a.textContent = '在独立页面试读 →';
    box.appendChild(k); box.appendChild(n); box.appendChild(a);
    pvEls.body.appendChild(box);
    pvEls.body.setAttribute('aria-busy', 'false');
    if (title) pvEls.title.textContent = title;
  }

  function openPreview(id, trigger) {
    pvBuildLayer();
    var wasOpen = pvOpen;
    pvOpen = true;
    pvToken += 1;
    var token = pvToken;
    pvTrigger = trigger || null;
    pvLayer.hidden = false;
    document.documentElement.classList.add('pv-open');
    if (!wasOpen) {
      pvPad = document.body.style.paddingRight || '';
      var gap = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
      if (gap > 0) {
        document.body.style.paddingRight = ((parseFloat(window.getComputedStyle(document.body).paddingRight) || 0) + gap) + 'px';
      }
    }
    document.addEventListener('keydown', pvKeydown, true);
    var m = READ_META[id] || { c: 0, m: 1 };
    var title = trigger && trigger.getAttribute('data-pv-title') || '';
    var sec = id.indexOf('fanqie') === 0 ? 'fanqie' : (id.indexOf('orig') === 0 ? 'orig' : 'seq');
    pvEls.section.textContent = PV_SECTION[sec] + ' · 试读';
    pvEls.title.textContent = title || '试读';
    pvEls.meta.textContent = '试读节选 · 约 ' + readCount(m.c) + ' 字 · 读完约 ' + m.m + ' 分钟';
    pvEls.source.textContent = '';
    pvEls.end.hidden = true;
    pvEls.body.innerHTML = '';
    var loading = document.createElement('p');
    loading.className = 'pv-loading';
    loading.textContent = '正在展开书页…';
    pvEls.body.appendChild(loading);
    pvEls.body.setAttribute('aria-busy', 'true');
    pvEls.scroll.scrollTop = 0;
    pvLayer.style.setProperty('--pv-progress', '0');
    pvEls.pct.textContent = '0%';
    try { pvEls.dialog.focus({ preventScroll: true }); } catch (err) { pvEls.dialog.focus(); }
    pvLoad().then(function (data) {
      if (token !== pvToken || !pvOpen) return;
      var p = data.previews && data.previews[id];
      if (!p) { pvShowError(id, title); return; }
      pvRender(p);
    }).catch(function () {
      if (token !== pvToken || !pvOpen) return;
      pvShowError(id, title);
    });
  }

  function closePreview() {
    if (!pvOpen || !pvEls) return;
    pvOpen = false;
    pvToken += 1;
    document.removeEventListener('keydown', pvKeydown, true);
    pvLayer.hidden = true;
    document.documentElement.classList.remove('pv-open');
    document.body.style.paddingRight = pvPad;
    pvPad = '';
    if (pvRaf) { cancelAnimationFrame(pvRaf); pvRaf = 0; }
    var t = pvTrigger; pvTrigger = null;
    if (t && t.isConnected && !t.disabled && !t.closest('[inert], [hidden]')) {
      try { t.focus({ preventScroll: true }); } catch (err) { t.focus(); }
    }
  }

  function initReader() {
    document.addEventListener('click', function (e) {
      var rd = e.target.closest && e.target.closest('[data-preview], [data-read-trigger]');
      if (!rd) return;
      e.preventDefault();
      e.stopPropagation();
      var id = rd.getAttribute('data-preview') || rd.getAttribute('data-read-trigger');
      if (id) openPreview(id, rd);
    }, true);
  }

  /* ============================================================
     六、启动
     ============================================================ */
  function init() {
    var fanqie = $('[data-wr-list="fanqie"]');
    var origin = $('[data-wr-list="origin"]');
    var sequel = $('[data-wr-list="sequel"]');
    var projects = $('[data-wr-list="projects"]');
    if (fanqie && COVER_SPECS.length) buildCoverflow(fanqie);
    if (origin) buildBook(origin);
    if (sequel) buildDeck(sequel);
    if (projects) buildArchive(projects);
    if (ARROWS.length) globalArrows();
    initReader();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
