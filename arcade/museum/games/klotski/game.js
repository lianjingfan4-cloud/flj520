/* ============================================================
   华容道 klotski · Canvas 滑块（经典「横刀立马」布局）
   曹操 2x2 / 关羽 2x1 / 四将 1x2 / 四卒 1x1，4 宽 5 高
   把曹操移到最下方中央出口即通关，步数越少分越高
   ============================================================ */
(function () {
  'use strict';

  var CW = 400, CH = 500;
  var COLS = 4, ROWS = 5, PAD = 12;
  var FONT = '"Segoe UI Emoji","Apple Color Emoji",system-ui,sans-serif';

  var app = MG.mount({
    id: 'klotski',
    title: '华容道',
    emoji: '🧊',
    canvas: { width: CW, height: CH },
    help: [
      '点击或拖动方块，沿着空位滑动',
      '键盘：方向键移动已选中的方块，<kbd>空格</kbd> 选中 / 取消',
      '先把方块选中，再点相邻的空格也能滑动',
      '把红色的大块「曹操」移到最下方中央出口即通关，步数越少分越高'
    ]
  });

  var cell = 88, ox = 24, oy = 24;
  var TOP = 22, BOTTOM = 34;
  var pieces = [], selected = -1, steps = 0, score = 0;
  var cursor = { x: 1, y: 4 };
  var drag = null;

  function newPieces() {
    return [
      { name: '曹操', x: 1, y: 0, w: 2, h: 2, big: true, c1: '#991b1b', c2: '#ef4444' },
      { name: '张飞', x: 0, y: 0, w: 1, h: 2, c1: '#1e3a8a', c2: '#3b82f6' },
      { name: '赵云', x: 3, y: 0, w: 1, h: 2, c1: '#1e3a8a', c2: '#3b82f6' },
      { name: '马超', x: 0, y: 2, w: 1, h: 2, c1: '#115e59', c2: '#14b8a6' },
      { name: '黄忠', x: 3, y: 2, w: 1, h: 2, c1: '#115e59', c2: '#14b8a6' },
      { name: '关羽', x: 1, y: 2, w: 2, h: 1, c1: '#78350f', c2: '#f97316' },
      { name: '卒', x: 1, y: 3, w: 1, h: 1, c1: '#4c1d95', c2: '#a78bfa' },
      { name: '卒', x: 2, y: 3, w: 1, h: 1, c1: '#4c1d95', c2: '#a78bfa' },
      { name: '卒', x: 0, y: 4, w: 1, h: 1, c1: '#4c1d95', c2: '#a78bfa' },
      { name: '卒', x: 3, y: 4, w: 1, h: 1, c1: '#4c1d95', c2: '#a78bfa' }
    ];
  }

  function layout() {
    cell = Math.floor(Math.min((CW - PAD * 2) / COLS, (CH - TOP - BOTTOM) / ROWS));
    ox = Math.floor((CW - cell * COLS) / 2);
    oy = TOP + Math.floor((CH - TOP - BOTTOM - cell * ROWS) / 2);
  }

  function reset() {
    pieces = newPieces();
    selected = -1;
    steps = 0;
    score = 0;
    drag = null;
    cursor = { x: 1, y: 4 };
    layout();
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('步数 0 · 目标：曹操到达出口');
    draw();
  }

  /* ---------------- 规则 ---------------- */
  function occupied(except) {
    var g = [], y, x;
    for (y = 0; y < ROWS; y++) g.push([0, 0, 0, 0]);
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (p === except) continue;
      for (y = 0; y < p.h; y++) for (x = 0; x < p.w; x++) g[p.y + y][p.x + x] = 1;
    }
    return g;
  }

  function canMove(p, dx, dy) {
    var occ = occupied(p), x, y;
    for (y = 0; y < p.h; y++) {
      for (x = 0; x < p.w; x++) {
        var nx = p.x + x + dx, ny = p.y + y + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false;
        if (occ[ny][nx]) return false;
      }
    }
    return true;
  }

  function doMove(p, dx, dy) {
    p.x += dx;
    p.y += dy;
    steps++;
    app.Sfx.pop();
    updateHUD();
    if (checkWin()) return true;
    return true;
  }

  function tryMove(p, dx, dy) {
    if (!app.isRunning() || !p) return false;
    if (!canMove(p, dx, dy)) { app.Sfx.hit(); return false; }
    return doMove(p, dx, dy);
  }

  function pieceAt(cx, cy) {
    for (var i = 0; i < pieces.length; i++) {
      var p = pieces[i];
      if (cx >= p.x && cx < p.x + p.w && cy >= p.y && cy < p.y + p.h) return i;
    }
    return -1;
  }

  // 朝某个格子滑动一格（先水平后垂直），用于「点击空位」与键盘确认
  function moveToward(p, cx, cy) {
    var dx = 0, dy = 0;
    if (cx < p.x) dx = -1; else if (cx > p.x + p.w - 1) dx = 1;
    if (cy < p.y) dy = -1; else if (cy > p.y + p.h - 1) dy = 1;
    if (dx && canMove(p, dx, 0)) return doMove(p, dx, 0);
    if (dy && canMove(p, 0, dy)) return doMove(p, 0, dy);
    app.Sfx.hit();
    return false;
  }

  function updateHUD() {
    score = Math.max(0, 1200 - steps * 5);
    app.setScore(score);
    app.setHUD('步数 ' + steps + ' · 得分 ' + score);
  }

  function checkWin() {
    var cao = pieces[0];
    if (cao.x === 1 && cao.y === 3) {
      selected = -1;
      app.setHUD('共 ' + steps + ' 步 · 得分 ' + score);
      app.win('曹操成功脱出重围！共 ' + steps + ' 步，得分 ' + score);
      return true;
    }
    return false;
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

  function text(str, x, y, size, color) {
    var c = app.ctx;
    c.fillStyle = color;
    c.font = '700 ' + size + 'px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, CW, CH);

    // 棋盘底板
    c.fillStyle = 'rgba(255,255,255,.04)';
    roundRect(c, ox - 6, oy - 6, cell * COLS + 12, cell * ROWS + 12, 12);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.10)';
    c.lineWidth = 1;
    roundRect(c, ox - 6, oy - 6, cell * COLS + 12, cell * ROWS + 12, 12);
    c.stroke();

    // 网格
    c.strokeStyle = 'rgba(255,255,255,.05)';
    for (var i = 1; i < COLS; i++) {
      c.beginPath(); c.moveTo(ox + i * cell, oy); c.lineTo(ox + i * cell, oy + cell * ROWS); c.stroke();
    }
    for (var j = 1; j < ROWS; j++) {
      c.beginPath(); c.moveTo(ox, oy + j * cell); c.lineTo(ox + cell * COLS, oy + j * cell); c.stroke();
    }

    // 出口标记
    var ex1 = ox + cell, ex2 = ox + cell * 3;
    c.strokeStyle = '#34d399';
    c.lineWidth = 3;
    c.setLineDash([9, 7]);
    c.beginPath();
    c.moveTo(ex1, oy + cell * ROWS + 3);
    c.lineTo(ex2, oy + cell * ROWS + 3);
    c.stroke();
    c.setLineDash([]);
    text('出口', CW / 2, oy + cell * ROWS + 22, 13, '#34d399');

    // 方块
    for (var k = 0; k < pieces.length; k++) {
      var p = pieces[k];
      var x = ox + p.x * cell + 3, y = oy + p.y * cell + 3;
      var w = p.w * cell - 6, h = p.h * cell - 6;
      var grad = c.createLinearGradient(x, y, x + w, y + h);
      grad.addColorStop(0, p.c1);
      grad.addColorStop(1, p.c2);
      c.fillStyle = grad;
      roundRect(c, x, y, w, h, 12);
      c.fill();
      c.strokeStyle = (k === selected) ? '#fde047' : 'rgba(255,255,255,.35)';
      c.lineWidth = (k === selected) ? 4 : 1.5;
      roundRect(c, x + 1, y + 1, w - 2, h - 2, 11);
      c.stroke();

      var label = p.big ? 32 : (p.w === 1 && p.h === 1 ? 20 : 23);
      text(p.name, x + w / 2, y + h / 2 + 1, label, '#ffffff');
    }

    // 键盘光标
    if (selected < 0) {
      c.strokeStyle = 'rgba(34,211,238,.9)';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      roundRect(c, ox + cursor.x * cell + 5, oy + cursor.y * cell + 5, cell - 10, cell - 10, 10);
      c.stroke();
      c.setLineDash([]);
    }

    text('拖动 / 点击方块 · 方向键 + 空格', CW / 2, oy - 12, 13, '#9aa6cc');
  }

  /* ---------------- 输入 ---------------- */
  function cellOf(p) {
    return {
      x: Math.floor((p.x - ox) / cell),
      y: Math.floor((p.y - oy) / cell)
    };
  }

  function inBoard(p) {
    return p.x >= ox && p.y >= oy && p.x < ox + cell * COLS && p.y < oy + cell * ROWS;
  }

  app.onPointer(function (p) {
    if (!app.isRunning()) return;

    if (p.type === 'down') {
      if (!inBoard(p)) return;
      var c0 = cellOf(p);
      var idx = pieceAt(c0.x, c0.y);
      cursor = { x: Math.max(0, Math.min(COLS - 1, c0.x)), y: Math.max(0, Math.min(ROWS - 1, c0.y)) };
      if (idx >= 0) {
        if (selected === idx) { selected = -1; app.Sfx.click(); drag = null; return; }
        selected = idx;
        app.Sfx.click();
        drag = { id: idx, x: p.x, y: p.y, moved: false };
      } else if (selected >= 0) {
        moveToward(pieces[selected], c0.x, c0.y);
        selected = -1;
        drag = null;
      }
      return;
    }

    if (p.type === 'move' && p.down && drag && app.isRunning()) {
      var pc = pieces[drag.id];
      var dx = (p.x - drag.x) / cell, dy = (p.y - drag.y) / cell;
      if (Math.abs(dx) < 0.55 && Math.abs(dy) < 0.55) return;
      if (Math.abs(dx) >= Math.abs(dy)) {
        var sx = dx > 0 ? 1 : -1;
        if (canMove(pc, sx, 0)) { drag.x += sx * cell; drag.moved = true; doMove(pc, sx, 0); }
        else { drag.x = p.x; drag.y = p.y; app.Sfx.hit(); }
      } else {
        var sy = dy > 0 ? 1 : -1;
        if (canMove(pc, 0, sy)) { drag.y += sy * cell; drag.moved = true; doMove(pc, 0, sy); }
        else { drag.x = p.x; drag.y = p.y; app.Sfx.hit(); }
      }
      return;
    }

    if (p.type === 'up') drag = null;
  });

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = e.key;
    var dx = 0, dy = 0;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') dx = -1;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') dx = 1;
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') dy = -1;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') dy = 1;

    if (dx || dy) {
      if (selected >= 0) {
        tryMove(pieces[selected], dx, dy);
      } else {
        cursor.x = Math.max(0, Math.min(COLS - 1, cursor.x + dx));
        cursor.y = Math.max(0, Math.min(ROWS - 1, cursor.y + dy));
      }
      return;
    }

    if (k === ' ' || k === 'Enter') {
      var idx = pieceAt(cursor.x, cursor.y);
      if (selected >= 0) {
        var p = pieces[selected];
        if (idx === selected) { selected = -1; app.Sfx.click(); return; }
        if (!moveToward(p, cursor.x, cursor.y) && idx >= 0) { selected = idx; app.Sfx.click(); }
        return;
      }
      if (idx >= 0) { selected = idx; app.Sfx.click(); }
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () {
    /* 回合制：状态变化时立即重绘 */
    if (app.isRunning()) draw();
  });

  reset();
  app.render();
})();
