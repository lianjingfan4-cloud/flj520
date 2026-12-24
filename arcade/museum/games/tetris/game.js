/* ============================================================
   俄罗斯方块 tetris · Canvas 实时类
   10x20 棋盘 / 7 种方块 / 旋转 · 软降 · 硬降 / 消行升级 / 下一个预览
   ============================================================ */
(function () {
  'use strict';

  var COLS = 10, ROWS = 20, CELL = 24;
  var BW = COLS * CELL, BH = ROWS * CELL;
  var GAP = 12, PANEL_W = 118;
  var W = BW + GAP + PANEL_W, H = BH;

  var SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    O: [[1, 1], [1, 1]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]]
  };
  var COLORS = { I: '#22d3ee', J: '#3b82f6', L: '#f59e0b', O: '#facc15', S: '#22c55e', T: '#a855f7', Z: '#ef4444' };
  var TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
  var BASE = [0, 100, 300, 500, 800];

  var app = MG.mount({
    id: 'tetris',
    title: '俄罗斯方块',
    emoji: '🧱',
    canvas: { width: W, height: H },
    help: [
      '<kbd>←</kbd> <kbd>→</kbd> 左右移动，<kbd>↓</kbd> 软降加速',
      '<kbd>↑</kbd> 或 <kbd>X</kbd> 顺时针旋转（<kbd>Z</kbd> 逆时针）',
      '<kbd>空格</kbd> 硬降到底直接固定',
      '填满整行即消除；每消 10 行升一级，落块更快',
      '触屏：用画布下方按键，或在画布上左右滑动 / 上滑旋转 / 下滑速降'
    ]
  });

  var board, piece, nextType, bag, score, lines, level, acc, soft, lockTimer, alive;

  function emptyRow() { var a = [], i; for (i = 0; i < COLS; i++) a.push(0); return a; }
  function clone(m) { return m.map(function (r) { return r.slice(); }); }

  function reset() {
    board = [];
    for (var r = 0; r < ROWS; r++) board.push(emptyRow());
    bag = app.shuffle(TYPES.slice());
    nextType = bag.pop();
    piece = null;
    score = 0; lines = 0; level = 1;
    acc = 0; soft = false; lockTimer = 0; alive = true;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('等级 1 · 消行 0');
    spawn();
  }

  function pullBag() {
    if (!bag || !bag.length) bag = app.shuffle(TYPES.slice());
    return bag.pop();
  }

  function canPlace(px, py, m) {
    for (var r = 0; r < m.length; r++) {
      for (var c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        var x = px + c, y = py + r;
        if (x < 0 || x >= COLS || y >= ROWS) return false;
        if (y >= 0 && board[y][x]) return false;
      }
    }
    return true;
  }

  function spawn() {
    var t = nextType;
    nextType = pullBag();
    var m = clone(SHAPES[t]);
    piece = { type: t, m: m, x: Math.floor((COLS - m[0].length) / 2), y: 0 };
    acc = 0; lockTimer = 0;
    if (!canPlace(piece.x, piece.y, piece.m)) { piece = null; die(); }
  }

  function rotateM(m, dir) {
    var n = m.length, out = [], r, c;
    for (r = 0; r < n; r++) { out.push([]); for (c = 0; c < n; c++) out[r].push(0); }
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        if (dir > 0) out[c][n - 1 - r] = m[r][c];
        else out[n - 1 - c][r] = m[r][c];
      }
    }
    return out;
  }

  function rotate(dir) {
    if (!alive || !piece) return;
    var m = rotateM(piece.m, dir);
    var kicks = [0, -1, 1, -2, 2];
    for (var i = 0; i < kicks.length; i++) {
      if (canPlace(piece.x + kicks[i], piece.y, m)) {
        piece.x += kicks[i]; piece.m = m; lockTimer = 0; app.Sfx.click();
        return;
      }
    }
    if (canPlace(piece.x, piece.y - 1, m)) { piece.y -= 1; piece.m = m; lockTimer = 0; app.Sfx.click(); }
  }

  function move(dx) {
    if (!alive || !piece) return;
    if (canPlace(piece.x + dx, piece.y, piece.m)) { piece.x += dx; lockTimer = 0; app.Sfx.beep(320, 0.03, 'square', 0.03); }
  }

  function softStep() {
    if (!alive || !piece) return;
    if (canPlace(piece.x, piece.y + 1, piece.m)) {
      piece.y += 1; lockTimer = 0;
      score += 1; app.setScore(score);
    }
  }

  function hardDrop() {
    if (!alive || !piece) return;
    var d = 0;
    while (canPlace(piece.x, piece.y + 1, piece.m) && d < ROWS) { piece.y += 1; d++; }
    score += d * 2;
    app.setScore(score);
    app.Sfx.hit();
    lockPiece();
  }

  function clearLines() {
    var n = 0;
    for (var r = ROWS - 1; r >= 0; r--) {
      var full = true;
      for (var c = 0; c < COLS; c++) { if (!board[r][c]) { full = false; break; } }
      if (full) { board.splice(r, 1); board.unshift(emptyRow()); n++; r++; }
    }
    return n;
  }

  function lockPiece() {
    if (!piece) return;
    for (var r = 0; r < piece.m.length; r++) {
      for (var c = 0; c < piece.m[r].length; c++) {
        if (!piece.m[r][c]) continue;
        var x = piece.x + c, y = piece.y + r;
        if (x >= 0 && x < COLS && y >= 0 && y < ROWS) board[y][x] = piece.type;
      }
    }
    var cleared = clearLines();
    if (cleared) {
      var base = BASE[cleared] || 800;
      score += base * level;
      lines += cleared;
      level = Math.floor(lines / 10) + 1;
      app.setScore(score);
      app.setHUD('等级 ' + level + ' · 消行 ' + lines);
      app.Sfx.coin();
    } else {
      app.Sfx.pop();
    }
    piece = null;
    spawn();
  }

  function die() {
    if (!alive) return;
    alive = false;
    app.setHUD('等级 ' + level + ' · 消行 ' + lines);
    app.gameOver('消行 ' + lines + ' 行，等级 ' + level + '，得分 ' + score);
  }

  function dropInterval() {
    return Math.max(0.08, 0.85 * Math.pow(0.82, level - 1));
  }

  function update(dt) {
    if (!alive || !piece) return;
    var interval = soft ? Math.min(0.045, dropInterval()) : dropInterval();
    acc += dt;
    var guard = 0;
    while (acc >= interval && alive && piece && guard++ < 12) {
      acc -= interval;
      if (canPlace(piece.x, piece.y + 1, piece.m)) {
        piece.y += 1;
        if (soft) { score += 1; app.setScore(score); }
      }
    }
    if (alive && piece && !canPlace(piece.x, piece.y + 1, piece.m)) {
      lockTimer += dt;
      if (lockTimer >= 0.45) lockPiece();
    } else {
      lockTimer = 0;
    }
  }

  /* ---------------- 绘制 ---------------- */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function cellBlock(c, x, y, size, color, alpha) {
    c.globalAlpha = alpha == null ? 1 : alpha;
    c.fillStyle = color;
    roundRect(c, x + 1.5, y + 1.5, size - 3, size - 3, 4);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.24)';
    roundRect(c, x + 1.5, y + 1.5, size - 3, (size - 3) * 0.34, 4);
    c.fill();
    c.globalAlpha = 1;
  }

  function drawMatrix(c, m, px, py, size, color, alpha) {
    for (var r = 0; r < m.length; r++) {
      for (var k = 0; k < m[r].length; k++) {
        if (m[r][k] && py + r >= 0) cellBlock(c, (px + k) * size, (py + r) * size, size, color, alpha);
      }
    }
  }

  function drawPreview(c, type, bx, by, bw, bh) {
    var m = SHAPES[type], minR = 99, maxR = -1, minC = 99, maxC = -1, r, k;
    for (r = 0; r < m.length; r++) {
      for (k = 0; k < m[r].length; k++) {
        if (!m[r][k]) continue;
        if (r < minR) minR = r; if (r > maxR) maxR = r;
        if (k < minC) minC = k; if (k > maxC) maxC = k;
      }
    }
    var pw = maxC - minC + 1, ph = maxR - minR + 1;
    var size = Math.min(22, bw / pw, bh / ph);
    var ox = bx + (bw - pw * size) / 2, oy = by + (bh - ph * size) / 2;
    for (r = minR; r <= maxR; r++) {
      for (k = minC; k <= maxC; k++) {
        if (m[r][k]) cellBlock(c, ox + (k - minC) * size, oy + (r - minR) * size, size, COLORS[type]);
      }
    }
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;
    var r, k;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#0d1426';
    c.fillRect(0, 0, BW, BH);

    c.strokeStyle = 'rgba(255,255,255,.05)';
    c.lineWidth = 1;
    for (r = 1; r < COLS; r++) { c.beginPath(); c.moveTo(r * CELL, 0); c.lineTo(r * CELL, BH); c.stroke(); }
    for (r = 1; r < ROWS; r++) { c.beginPath(); c.moveTo(0, r * CELL); c.lineTo(BW, r * CELL); c.stroke(); }

    for (r = 0; r < ROWS; r++) {
      for (k = 0; k < COLS; k++) {
        if (board[r][k]) cellBlock(c, k * CELL, r * CELL, CELL, COLORS[board[r][k]]);
      }
    }

    if (piece) {
      var g = 0;
      while (g < ROWS && canPlace(piece.x, piece.y + g + 1, piece.m)) g++;
      if (g > 0) drawMatrix(c, piece.m, piece.x, piece.y + g, CELL, COLORS[piece.type], 0.20);
      drawMatrix(c, piece.m, piece.x, piece.y, CELL, COLORS[piece.type], 1);
    }

    var px = BW + GAP;
    c.fillStyle = 'rgba(127,127,127,.08)';
    roundRect(c, px, 0, PANEL_W, BH, 10);
    c.fill();

    c.textAlign = 'center';
    c.fillStyle = 'rgba(255,255,255,.55)';
    c.font = 'bold 12px system-ui, -apple-system, sans-serif';
    c.fillText('NEXT', px + PANEL_W / 2, 26);
    drawPreview(c, nextType, px + 10, 34, PANEL_W - 20, 58);

    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillText('等级', px + PANEL_W / 2, 124);
    c.fillStyle = '#e2e8f0';
    c.font = 'bold 26px system-ui, -apple-system, sans-serif';
    c.fillText(String(level), px + PANEL_W / 2, 152);

    c.fillStyle = 'rgba(255,255,255,.45)';
    c.font = 'bold 12px system-ui, -apple-system, sans-serif';
    c.fillText('消行', px + PANEL_W / 2, 186);
    c.fillStyle = '#e2e8f0';
    c.font = 'bold 26px system-ui, -apple-system, sans-serif';
    c.fillText(String(lines), px + PANEL_W / 2, 214);

    c.fillStyle = 'rgba(255,255,255,.30)';
    c.font = '11px system-ui, -apple-system, sans-serif';
    c.fillText('← → 移动', px + PANEL_W / 2, 268);
    c.fillText('↑/X 旋转', px + PANEL_W / 2, 288);
    c.fillText('↓ 软降', px + PANEL_W / 2, 308);
    c.fillText('空格硬降', px + PANEL_W / 2, 328);
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (!alive) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1);
    else if (k === 'ArrowUp' || k === 'x' || k === 'X') rotate(1);
    else if (k === 'z' || k === 'Z') rotate(-1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') soft = true;
    else if (k === ' ' || e.code === 'Space') hardDrop();
  });

  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowDown' || k === 's' || k === 'S') soft = false;
  });

  var downAt = null;
  app.onPointer(function (p) {
    if (!alive) return;
    if (p.type === 'down') { downAt = { x: p.x, y: p.y }; return; }
    if (p.type === 'up' && downAt) {
      var dx = p.x - downAt.x, dy = p.y - downAt.y;
      downAt = null;
      if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1);
      else if (dy < 0) rotate(1);
      else hardDrop();
    }
  });

  /* ---------------- 触摸按键 ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'tt-wrap';
  app.stage.appendChild(wrap);
  wrap.appendChild(app.canvas);

  var pad = document.createElement('div');
  pad.className = 'tt-pad';
  wrap.appendChild(pad);

  var PAD = [['◀', 'left'], ['⟳', 'rot'], ['▶', 'right'], ['▼', 'soft'], ['⤓', 'drop']];
  var PAD_EVT = (typeof window !== 'undefined' && window.PointerEvent) ? 'pointerdown' : 'click';

  function padAct(a) {
    if (!app.isRunning() || !alive) return;
    if (a === 'left') move(-1);
    else if (a === 'right') move(1);
    else if (a === 'rot') rotate(1);
    else if (a === 'soft') softStep();
    else if (a === 'drop') hardDrop();
  }

  PAD.forEach(function (spec) {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tt-key';
    btn.textContent = spec[0];
    btn.setAttribute('aria-label', spec[1]);
    btn.addEventListener(PAD_EVT, function (e) {
      if (e && e.preventDefault && PAD_EVT === 'pointerdown') e.preventDefault();
      padAct(spec[1]);
    });
    pad.appendChild(btn);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
    draw();
  });

  reset();
  app.render();
})();
