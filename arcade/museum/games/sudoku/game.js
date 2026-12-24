/* ============================================================
   数独 sudoku · DOM 网格类
   随机生成完整解 → 挖 45 格（唯一解校验）→ 点击/键盘填入 1-9
   ============================================================ */
(function () {
  'use strict';

  var TOTAL = 81, HOLES = 45;

  var app = MG.mount({
    id: 'sudoku',
    title: '数独',
    emoji: '🔠',
    canvas: false,
    help: [
      '点击格子选中，再点下方数字键或按数字键 <kbd>1</kbd>-<kbd>9</kbd> 填入',
      '同一行 / 列 / 宫中出现重复数字会高亮提示',
      '方向键移动选中格，<kbd>0</kbd> / <kbd>⌫</kbd> 擦除',
      '全部填满且没有冲突即通关'
    ]
  });

  /* ---------------- 位运算小表 ---------------- */
  var PC = new Array(512), BV = new Array(512), k9;
  for (k9 = 0; k9 < 512; k9++) {
    var bc0 = 0, bx = k9;
    while (bx) { bc0 += bx & 1; bx >>= 1; }
    PC[k9] = bc0;
  }
  for (k9 = 0; k9 < 9; k9++) BV[1 << k9] = k9 + 1;

  function boxOf(i) { return (((i / 9) | 0) / 3 | 0) * 3 + (((i % 9) / 3) | 0); }

  /* ---------------- 生成完整解 ----------------
     基准模式 + 行/列/宫带置换 + 数字置换：恒为合法解，无需回溯。 */
  function generateFull() {
    var g = new Array(TOTAL).fill(0), r, c, k;
    function base(rr, cc) { return (rr * 3 + ((rr / 3) | 0) + cc) % 9 + 1; }
    var rows = [], bands = app.shuffle([0, 1, 2]);
    for (k = 0; k < 3; k++) {
      var rs = app.shuffle([0, 1, 2]);
      for (var a = 0; a < 3; a++) rows.push(bands[k] * 3 + rs[a]);
    }
    var cols = [], stacks = app.shuffle([0, 1, 2]);
    for (k = 0; k < 3; k++) {
      var cs = app.shuffle([0, 1, 2]);
      for (var b = 0; b < 3; b++) cols.push(stacks[k] * 3 + cs[b]);
    }
    var digits = app.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (r = 0; r < 9; r++) for (c = 0; c < 9; c++) g[r * 9 + c] = digits[base(rows[r], cols[c]) - 1];
    return g;
  }

  /* ---------------- 解的个数（最多数到 limit，MRV 加速） ---------------- */
  function solveCount(g, limit) {
    var rm = new Array(9).fill(0), cm = new Array(9).fill(0), bm = new Array(9).fill(0);
    var i, r, c, b, bit;
    for (i = 0; i < TOTAL; i++) {
      if (!g[i]) continue;
      r = (i / 9) | 0; c = i % 9; b = boxOf(i);
      bit = 1 << (g[i] - 1);
      rm[r] |= bit; cm[c] |= bit; bm[b] |= bit;
    }
    var found = 0, nodes = 0;

    function rec() {
      if (found >= limit || nodes > 200000) return;
      nodes++;
      var best = -1, bestMask = 0, bestCnt = 10, k;
      for (k = 0; k < TOTAL; k++) {
        if (g[k]) continue;
        var rr = (k / 9) | 0, cc = k % 9, bb = boxOf(k);
        var avail = ~(rm[rr] | cm[cc] | bm[bb]) & 0x1FF;
        if (!avail) return;
        var cnt = PC[avail];
        if (cnt < bestCnt) { bestCnt = cnt; best = k; bestMask = avail; if (cnt === 1) break; }
      }
      if (best < 0) { found++; return; }
      var br = (best / 9) | 0, bcc = best % 9, bxx = boxOf(best), m = bestMask;
      while (m) {
        var low = m & (-m);
        m ^= low;
        g[best] = BV[low]; rm[br] |= low; cm[bcc] |= low; bm[bxx] |= low;
        rec();
        g[best] = 0; rm[br] &= ~low; cm[bcc] &= ~low; bm[bxx] &= ~low;
        if (found >= limit || nodes > 200000) return;
      }
    }

    rec();
    return found;
  }

  /* ---------------- 挖空（每个空格都校验唯一解） ---------------- */
  function makePuzzle(sol) {
    var order = [], i;
    for (i = 0; i < TOTAL; i++) order.push(i);
    order = app.shuffle(order);
    var puz = sol.slice(), holes = 0;
    for (i = 0; i < TOTAL && holes < HOLES; i++) {
      var idx = order[i], keep = puz[idx];
      puz[idx] = 0;
      if (solveCount(puz.slice(), 2) === 1) holes++;
      else puz[idx] = keep;
    }
    return puz;
  }

  /* ---------------- 27 个「行 / 列 / 宫」单元 ---------------- */
  var UNITS = [];
  (function () {
    var r, c, b;
    for (r = 0; r < 9; r++) {
      var row = [], col = [];
      for (c = 0; c < 9; c++) { row.push(r * 9 + c); col.push(c * 9 + r); }
      UNITS.push(row, col);
    }
    for (b = 0; b < 9; b++) {
      var box = [], br = ((b / 3) | 0) * 3, bc1 = (b % 3) * 3;
      for (r = 0; r < 3; r++) for (c = 0; c < 3; c++) box.push((br + r) * 9 + bc1 + c);
      UNITS.push(box);
    }
  })();

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'gsu';
  var board = document.createElement('div');
  board.className = 'gsu-board';
  wrap.appendChild(board);
  var pad = document.createElement('div');
  pad.className = 'gsu-pad';
  wrap.appendChild(pad);
  app.stage.appendChild(wrap);

  var cells = [], i;
  for (i = 0; i < TOTAL; i++) {
    var cell = document.createElement('div');
    cell.className = 'gsu-cell';
    cell.setAttribute('data-i', String(i));
    board.appendChild(cell);
    cells.push(cell);
  }
  for (i = 1; i <= 9; i++) {
    var kb1 = document.createElement('button');
    kb1.type = 'button';
    kb1.className = 'gsu-key';
    kb1.setAttribute('data-v', String(i));
    kb1.textContent = String(i);
    pad.appendChild(kb1);
  }
  var erase = document.createElement('button');
  erase.type = 'button';
  erase.className = 'gsu-key gsu-erase';
  erase.setAttribute('data-v', '0');
  erase.textContent = '⌫';
  pad.appendChild(erase);

  /* ---------------- 状态 ---------------- */
  var sol, val, given, sel, over, lastSpace;

  function reset() {
    sol = generateFull();
    val = makePuzzle(sol);
    given = [];
    for (i = 0; i < TOTAL; i++) given.push(val[i] !== 0);
    sel = -1; over = false; lastSpace = -1;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
    render();
  }

  function emptyCount() {
    var n = 0;
    for (var k = 0; k < TOTAL; k++) if (!val[k]) n++;
    return n;
  }

  function updateHUD() {
    lastSpace = emptyCount();
    app.setHUD('剩余空格 ' + lastSpace);
  }

  function conflictMap() {
    var bad = new Array(TOTAL).fill(false), u, list, q, key, cnt;
    for (u = 0; u < UNITS.length; u++) {
      list = UNITS[u];
      cnt = {};
      for (q = 0; q < 9; q++) if (val[list[q]]) cnt[val[list[q]]] = (cnt[val[list[q]]] || 0) + 1;
      for (q = 0; q < 9; q++) {
        key = val[list[q]];
        if (key && cnt[key] > 1) bad[list[q]] = true;
      }
    }
    return bad;
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    var bad = conflictMap();
    var selVal = (sel >= 0) ? val[sel] : 0;
    for (var k = 0; k < TOTAL; k++) {
      var el = cells[k], cls = 'gsu-cell', txt = val[k] ? String(val[k]) : '';
      if (given[k]) cls += ' given';
      if (bad[k]) cls += ' bad';
      if (selVal && val[k] === selVal && k !== sel) cls += ' same';
      if (k === sel && !over) cls += ' sel';
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== txt) el.textContent = txt;
    }
  }

  /* ---------------- 填数 ---------------- */
  function put(v) {
    if (!app.isRunning() || over || sel < 0 || given[sel]) return;
    if (val[sel] === v) v = 0; // 再点一次同一数字 = 擦除
    val[sel] = v;
    app.Sfx.click();

    var bad = conflictMap(), filled = 0, correct = 0, anyBad = false, k;
    for (k = 0; k < TOTAL; k++) {
      if (!val[k]) continue;
      filled++;
      if (val[k] === sol[k]) correct++;
      if (bad[k]) anyBad = true;
    }
    app.setScore(correct * 10);
    updateHUD();
    render();

    if (filled === TOTAL && !anyBad) {
      over = true;
      var sec = Math.floor(app.time());
      var total = correct * 10 + Math.max(0, 900 - sec * 3);
      app.setScore(total);
      render();
      app.win('9x9 全部填完！用时 ' + sec + ' 秒，得分 ' + total, '🎉 数独完成');
    }
  }

  /* ---------------- 输入 ---------------- */
  function bindTap(el, fn) {
    el.addEventListener(window.PointerEvent ? 'pointerdown' : 'click', function (e) {
      if (e.button === undefined || e.button === 0) fn(e);
    });
  }

  bindTap(board, function (e) {
    if (!app.isRunning() || over) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('.gsu-cell');
    if (!el) return;
    var k = parseInt(el.getAttribute('data-i'), 10);
    if (isNaN(k)) return;
    sel = k;
    app.Sfx.click();
    render();
  });

  bindTap(pad, function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var el = t.closest('.gsu-key');
    if (!el) return;
    var v = parseInt(el.getAttribute('data-v'), 10);
    if (!isNaN(v) && v >= 0 && v <= 9) put(v);
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key;
    if (k >= '1' && k <= '9') { put(parseInt(k, 10)); return; }
    if (k === '0' || k === 'Backspace' || k === 'Delete') { put(0); return; }
    if (sel < 0) { sel = 0; render(); return; }
    var r = (sel / 9) | 0, c = sel % 9;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') c = Math.max(0, c - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') c = Math.min(8, c + 1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') r = Math.max(0, r - 1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') r = Math.min(8, r + 1);
    else return;
    sel = r * 9 + c;
    render();
  });

  /* ---------------- 生命周期 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () {
    if (!app.isRunning() || over) return;
    if (emptyCount() !== lastSpace) updateHUD();
  });

  reset();
  app.render();
})();
