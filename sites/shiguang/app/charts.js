/* ════════ 手写 SVG 图表：无外部依赖，file:// 下直接可用 ════════ */
(function (root) {
  var SG = root.SG = root.SG || {};
  var CH = SG.ch = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function T(o) { return o == null || o === '' ? '' : ' data-tip="' + esc(o) + '"'; }
  function N(o) { return o == null || o === '' ? '' : ' data-nav="' + esc(o) + '"'; }
  function num(v) { return v >= 10000 ? (v / 10000).toFixed(v >= 100000 ? 0 : 1) + '万' : String(v); }
  CH.esc = esc; CH.num = num;

  function svg(w, h, inner, cls) {
    return '<svg class="chart ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="' + h +
      '" preserveAspectRatio="xMidYMid meet" role="img">' + inner + '</svg>';
  }
  function arc(cx, cy, R, r, a0, a1) {
    var lg = a1 - a0 > Math.PI ? 1 : 0;
    var x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
    var x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
    var u0 = cx + r * Math.cos(a1), v0 = cy + r * Math.sin(a1);
    var u1 = cx + r * Math.cos(a0), v1 = cy + r * Math.sin(a0);
    return 'M' + x0.toFixed(2) + ' ' + y0.toFixed(2) + 'A' + R + ' ' + R + ' 0 ' + lg + ' 1 ' + x1.toFixed(2) + ' ' + y1.toFixed(2) +
      'L' + u0.toFixed(2) + ' ' + v0.toFixed(2) + 'A' + r + ' ' + r + ' 0 ' + lg + ' 0 ' + u1.toFixed(2) + ' ' + v1.toFixed(2) + 'Z';
  }
  /* items: [[label, value, color]] */
  CH.donut = function (items, o) {
    o = o || {};
    var W = o.w || 340, H = o.h || 170, R = (o.r || 74), cy = H / 2, cx = R + 10;
    var tot = items.reduce(function (a, b) { return a + b[1]; }, 0) || 1, a0 = -Math.PI / 2, p = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], a1 = a0 + (it[1] / tot) * Math.PI * 2;
      if (it[1] <= 0) continue;
      p.push('<path' + T(it[0] + '　' + num(it[1]) + (o.unit || '')) + N(o.nav ? o.nav(it) : '') +
        ' class="hit" d="' + arc(cx, cy, R, R * .6, a0, a1) + '" fill="' + (it[2] || 'var(--ink4)') + '"/>');
      a0 = a1;
    }
    p.push('<text x="' + cx + '" y="' + (cy - 5) + '" text-anchor="middle" style="font-family:var(--kai);font-size:21px" fill="var(--ink)">' +
      num(o.center != null ? o.center : tot) + '</text>');
    p.push('<text x="' + cx + '" y="' + (cy + 13) + '" text-anchor="middle" class="axis-lb">' + esc(o.centerLabel || '合计') + '</text>');
    var ly = 14, lx = R * 2 + 30;
    for (var j = 0; j < items.length; j++) {
      var g = items[j];
      p.push('<rect x="' + lx + '" y="' + (ly - 8) + '" width="9" height="9" rx="2" fill="' + (g[2] || 'var(--ink4)') + '"/>');
      p.push('<text x="' + (lx + 15) + '" y="' + ly + '" class="bar-lb">' + esc(g[0]) + '</text>');
      p.push('<text x="' + (W - 8) + '" y="' + ly + '" text-anchor="end" class="val-lb">' + num(g[1]) + '</text>');
      ly += 20;
    }
    return svg(W, Math.max(H, ly + 4), p.join(''));
  };

  /* items: [[label, value, extra]] */
  CH.bars = function (items, o) {
    o = o || {};
    var W = o.w || 460, rowH = o.rowH || 26, lbW = o.labelW || 78, gap = o.gap || 6;
    var H = items.length * rowH + 6, max = items.reduce(function (a, b) { return Math.max(a, b[1]); }, 0) || 1;
    var bw = W - lbW - (o.valueW || 56), p = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], y = i * rowH + rowH / 2, w = Math.max(1.5, (it[1] / max) * bw);
      p.push('<text x="' + (lbW - 8) + '" y="' + (y + 4) + '" text-anchor="end" class="bar-lb">' + esc(it[0]) + '</text>');
      p.push('<rect x="' + lbW + '" y="' + (y - (rowH - gap) / 2) + '" width="' + bw + '" height="' + (rowH - gap) +
        '" rx="3" fill="var(--line2)"/>');
      p.push('<rect' + T(it[0] + '　' + num(it[1]) + (o.unit || '') + (it[2] ? '　' + it[2] : '')) + N(o.nav ? o.nav(it) : '') +
        ' class="hit" x="' + lbW + '" y="' + (y - (rowH - gap) / 2) + '" width="' + w.toFixed(1) + '" height="' + (rowH - gap) +
        '" rx="3" fill="' + (it[3] || 'var(--cinnabar)') + '" opacity="' + (it[3] ? '.88' : '.82') + '"/>');
      p.push('<text x="' + (W - 4) + '" y="' + (y + 4) + '" text-anchor="end" class="val-lb">' + num(it[1]) + '</text>');
    }
    return svg(W, H, p.join(''));
  };

  /* 时代长河：以年份跨度为宽、篇数为高 */
  CH.timeline = function (dyn, o) {
    o = o || {};
    var W = o.w || 900, H = o.h || 210, pl = 14, pb = 26, pt = 16;
    var y0 = dyn[0][2], y1 = dyn[dyn.length - 1][3];
    var span = (y1 - y0) || 1, iw = W - pl * 2, ih = H - pb - pt;
    var max = dyn.reduce(function (a, b) { return Math.max(a, Math.sqrt(b[5])); }, 0) || 1;
    var p = ['<line x1="' + pl + '" y1="' + (H - pb) + '" x2="' + (W - pl) + '" y2="' + (H - pb) + '" stroke="var(--line)" stroke-width="1"/>'];
    for (var i = 0; i < dyn.length; i++) {
      var d = dyn[i];
      var x = pl + ((d[2] - y0) / span) * iw, w = Math.max(10, ((d[3] - d[2]) / span) * iw - 4);
      var h = Math.max(6, (Math.sqrt(d[5]) / max) * ih);
      var col = o.colors ? o.colors[i % o.colors.length] : ['#8b8172', '#b8607f', '#4f7a52', '#a8322a', '#2f6a72', '#96703a', '#6b4f7a'][i % 7];
      var yy = H - pb - h;
      p.push('<path' + T('【' + d[1] + '】' + d[2] + '—' + d[3] + '<br>' + num(d[5]) + ' 篇 / ' + num(d[6]) + ' 字<br>' + d[4]) +
        N('dyn=' + d[0]) + ' class="hit" fill="' + col + '" opacity=".82" d="' +
        'M' + x + ' ' + (yy + 5) + ' q' + (w / 2) + ' -9 ' + w + ' 0 v' + (h - 5) + ' h-' + w + ' Z"/>');
      p.push('<text x="' + (x + w / 2) + '" y="' + (H - pb + 15) + '" text-anchor="middle" class="bar-lb" style="font-family:var(--kai);font-size:12.5px">' + d[1] + '</text>');
      p.push('<text x="' + (x + w / 2) + '" y="' + (yy - 4) + '" text-anchor="middle" class="val-lb">' + num(d[5]) + '</text>');
      if (d[2] < 0 && d[3] > 0) p.push('<line x1="' + (pl + ((0 - y0) / span) * iw) + '" y1="' + pt + '" x2="' + (pl + ((0 - y0) / span) * iw) +
        '" y2="' + (H - pb) + '" stroke="var(--ink4)" stroke-dasharray="2 3" opacity=".7"/>');
    }
    return svg(W, H, p.join(''));
  };

  /* 朝代 × 风格 热力 */
  CH.heat = function (matrix, cols, rows, o) {
    o = o || {};
    var cw = o.cw || 30, ch = o.ch || 26, pl = o.labelW || 66, pt = 46;
    var W = pl + cols.length * cw + 10, H = pt + rows.length * ch + 8;
    var max = 0, i, j;
    for (i = 0; i < rows.length; i++) for (j = 0; j < cols.length; j++) max = Math.max(max, matrix[i][j] || 0);
    max = max || 1;
    var p = [];
    for (j = 0; j < cols.length; j++) {
      var cx = pl + j * cw + cw / 2;
      p.push('<text transform="translate(' + cx + ',' + (pt - 8) + ') rotate(-52)" class="axis-lb" text-anchor="start">' + esc(cols[j]) + '</text>');
    }
    for (i = 0; i < rows.length; i++) {
      p.push('<text x="' + (pl - 8) + '" y="' + (pt + i * ch + ch / 2 + 4) + '" text-anchor="end" class="bar-lb">' + esc(rows[i]) + '</text>');
      for (j = 0; j < cols.length; j++) {
        var v = matrix[i][j] || 0, k = Math.pow(v / max, .46);
        p.push('<rect' + T(rows[i] + ' × ' + cols[j] + '　' + num(v) + ' 篇') + N('dyn=' + i + '&sty=' + j) +
          ' class="hm-cell hit" x="' + (pl + j * cw) + '" y="' + (pt + i * ch) + '" width="' + (cw - 2) + '" height="' + (ch - 2) +
          '" rx="3" fill="var(--cinnabar)" opacity="' + (v ? (0.07 + k * 0.85).toFixed(3) : 0.035) + '"/>');
      }
    }
    return svg(W, H, p.join(''));
  };

  /* 情感六维雷达 */
  CH.radar = function (vals, labels, o) {
    o = o || {};
    var W = o.w || 190, H = o.h || 178, cx = W / 2, cy = H / 2 + 4, R = o.r || 60;
    var n = vals.length, max = o.max || Math.max(1, Math.max.apply(null, vals));
    function pt(i, k) {
      var a = -Math.PI / 2 + (i / n) * Math.PI * 2;
      return [(cx + R * k * Math.cos(a)).toFixed(1), (cy + R * k * Math.sin(a)).toFixed(1)];
    }
    var p = [], ring, i;
    for (var g = 1; g <= 3; g++) {
      ring = [];
      for (i = 0; i < n; i++) ring.push(pt(i, g / 3).join(','));
      p.push('<polygon points="' + ring.join(' ') + '" fill="none" stroke="var(--line)" stroke-width="1"/>');
    }
    for (i = 0; i < n; i++) {
      var q = pt(i, 1);
      p.push('<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="var(--line)"/>');
      var l = pt(i, 1.26);
      p.push('<text x="' + l[0] + '" y="' + (Number(l[1]) + 4) + '" text-anchor="middle" class="axis-lb" style="font-family:var(--kai)">' + esc(labels[i]) + '</text>');
    }
    var poly = [];
    for (i = 0; i < n; i++) poly.push(pt(i, Math.max(.02, vals[i] / max)).join(','));
    p.push('<polygon points="' + poly.join(' ') + '" fill="' + (o.color || 'rgba(168,50,42,.20)') + '" stroke="' + (o.stroke || 'var(--cinnabar)') + '" stroke-width="1.6"/>');
    for (i = 0; i < n; i++) {
      var v = pt(i, Math.max(.02, vals[i] / max));
      p.push('<circle' + T(labels[i] + '　' + vals[i]) + ' cx="' + v[0] + '" cy="' + v[1] + '" r="2.6" fill="' + (o.stroke || 'var(--cinnabar)') + '"/>');
    }
    return svg(W, H, p.join(''));
  };

  /* 词云：HTML 而非 SVG，便于一同换行 */
  CH.cloud = function (items, o) {
    o = o || {};
    var max = items.length ? items[0][1] : 1;
    var p = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], k = Math.pow(it[1] / (max || 1), .5);
      var fs = (o.min || 12) + k * ((o.max || 34) - (o.min || 12));
      p.push('<span' + T(it[0] + '　' + num(it[1]) + ' 次') + N(o.nav ? o.nav(it) : '') +
        ' class="hit" style="font-size:' + fs.toFixed(1) + 'px;opacity:' + (.5 + k * .5).toFixed(2) +
        ';color:' + (k > .62 ? 'var(--cinnabar)' : k > .3 ? 'var(--azure)' : 'inherit') + '">' + esc(it[0]) + '</span>');
    }
    return '<div class="cloud">' + p.join('') + '</div>';
  };

  /* 迷你色块矩阵（卡片角落用） */
  CH.mini = function (arr, o) {
    o = o || {};
    var max = Math.max.apply(null, arr) || 1, p = [];
    for (var i = 0; i < arr.length; i++) {
      p.push('<i' + T((o.labels && o.labels[i]) || ('#' + i)) + ' style="opacity:' + (0.06 + Math.pow(arr[i] / max, .5) * .94).toFixed(3) +
        ';background:var(--cinnabar)"></i>');
    }
    return '<div class="mini-hm" style="grid-template-columns:repeat(' + (o.cols || arr.length) + ',1fr)">' + p.join('') + '</div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
