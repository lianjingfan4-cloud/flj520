/* ============================================================
   推箱子 sokoban · Canvas 棋盘 + 屏幕方向键 / 撤销按钮 / 键盘
   只能推不能拉，所有箱子进入目标点即过关（共 4 关）
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 450;
  var BOARD_H = 346, PAD = 6;
  var FONT = '"Segoe UI Emoji","Apple Color Emoji",system-ui,sans-serif';
  var MAX_HISTORY = 400;

  var LEVELS = [
    ['#########',
     '#       #',
     '#  $ .  #',
     '#  @    #',
     '#       #',
     '#########'],

    ['##########',
     '#        #',
     '#  $  .  #',
     '#        #',
     '#  $  .  #',
     '#   @    #',
     '##########'],

    ['##########',
     '#        #',
     '#  .##   #',
     '#  $ #   #',
     '#    #   #',
     '#  $ #   #',
     '#  . #   #',
     '#   @    #',
     '##########'],

    ['###########',
     '#         #',
     '#  $ $ $  #',
     '#         #',
     '#  . . .  #',
     '#    @    #',
     '#         #',
     '###########']
  ];

  var app = MG.mount({
    id: 'sokoban',
    title: '推箱子',
    emoji: '📦',
    canvas: { width: W, height: H },
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动，也可用画面下方的方向按钮',
      '只能<b>推</b>不能拉；人和箱子都不能穿墙',
      '<kbd>U</kbd> 键或画面上的「撤销」按钮可以回退一步',
      '把所有箱子 📦 推到目标点 🎯 上即过关，共 <b>4</b> 关'
    ]
  });

  /* ---------------- 状态 ---------------- */
  var cols = 0, rows = 0;
  var solid = [], goal = [], boxes = [];
  var player = { x: 0, y: 0 };
  var level = 0, steps = 0, score = 0, history = [];
  var cell = 32, ox = 0, oy = 0, blink = 0;

  var DPAD = [
    { dx: 0, dy: -1, x: 110, y: 352, w: 42, h: 42, icon: '▲' },
    { dx: -1, dy: 0, x: 66, y: 396, w: 42, h: 42, icon: '◀' },
    { dx: 0, dy: 1, x: 110, y: 396, w: 42, h: 42, icon: '▼' },
    { dx: 1, dy: 0, x: 154, y: 396, w: 42, h: 42, icon: '▶' }
  ];
  var UNDO = { x: 250, y: 396, w: 196, h: 42 };

  /* ---------------- 关卡解析 ---------------- */
  function loadLevel(idx) {
    level = idx;
    var map = LEVELS[level];
    rows = map.length;
    cols = 0;
    for (var r = 0; r < rows; r++) cols = Math.max(cols, map[r].length);

    solid = []; goal = []; boxes = [];
    for (r = 0; r < rows; r++) {
      var sr = [], gr = [], br = [];
      for (var c = 0; c < cols; c++) {
        var ch = c < map[r].length ? map[r][c] : ' ';
        sr.push(ch === '#' ? 1 : 0);
        gr.push((ch === '.' || ch === '*' || ch === '+') ? 1 : 0);
        br.push((ch === '$' || ch === '*') ? 1 : 0);
        if (ch === '@' || ch === '+') { player.x = c; player.y = r; }
      }
      solid.push(sr); goal.push(gr); boxes.push(br);
    }
    steps = 0;
    history = [];
    layout();
    syncHUD();
    syncScore();
    draw();
  }

  function layout() {
    cell = Math.floor(Math.min((W - PAD * 2) / cols, (BOARD_H - PAD * 2) / rows));
    if (cell < 8) cell = 8;
    ox = Math.floor((W - cell * cols) / 2);
    oy = Math.floor((BOARD_H - cell * rows) / 2);
  }

  function reset() {
    score = 0;
    app.setStatus('进行中');
    loadLevel(0);
  }

  /* ---------------- 计分 / HUD ---------------- */
  function onGoalCount() {
    var n = 0;
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) if (boxes[y][x] && goal[y][x]) n++;
    return n;
  }

  function syncHUD() {
    app.setHUD('关卡 ' + (level + 1) + '/' + LEVELS.length + ' · 步数 ' + steps);
  }

  function syncScore() {
    // 过关越多分越高，步数越少扣分越少
    score = Math.max(0, level * 500 + onGoalCount() * 60 - steps * 2);
    app.setScore(score);
  }

  /* ---------------- 玩法 ---------------- */
  function move(dx, dy) {
    if (!app.isRunning()) return;
    var tx = player.x + dx, ty = player.y + dy;
    if (tx < 0 || ty < 0 || tx >= cols || ty >= rows || solid[ty][tx]) { app.Sfx.hit(); return; }

    var pushed = false, bx = -1, by = -1;
    if (boxes[ty][tx]) {
      bx = tx + dx; by = ty + dy;
      if (bx < 0 || by < 0 || bx >= cols || by >= rows || solid[by][bx] || boxes[by][bx]) {
        app.Sfx.hit();
        return;
      }
      boxes[ty][tx] = 0;
      boxes[by][bx] = 1;
      pushed = true;
    }

    history.push({ px: player.x, py: player.y, bx: bx, by: by, tx: tx, ty: ty, steps: steps });
    if (history.length > MAX_HISTORY) history.shift();

    player.x = tx; player.y = ty;
    steps++;
    if (pushed) app.Sfx.pop(); else app.Sfx.click();

    syncHUD();
    syncScore();
    checkWin();
  }

  function undo() {
    if (!app.isRunning()) return;
    var h = history.pop();
    if (!h) { app.toast('已经回到起点了'); app.Sfx.hit(); return; }
    player.x = h.px; player.y = h.py;
    if (h.bx >= 0) { boxes[h.ty][h.tx] = 1; boxes[h.by][h.bx] = 0; }
    steps = h.steps;
    app.Sfx.beep(320, 0.07, 'triangle', 0.05);
    syncHUD();
    syncScore();
  }

  function checkWin() {
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) if (boxes[y][x] && !goal[y][x]) return;
    syncScore();
    if (level < LEVELS.length - 1) {
      app.Sfx.coin();
      app.toast('第 ' + (level + 1) + ' 关完成！');
      loadLevel(level + 1);
    } else {
      app.setHUD('全部通关 · 总步数 ' + steps);
      app.win('4 关全部完成！得分 ' + score + '，最后一关 ' + steps + ' 步');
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

  function text(str, x, y, size, color, align) {
    var c = app.ctx;
    c.fillStyle = color;
    c.font = '700 ' + size + 'px ' + FONT;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }

  function drawButton(b, label, size) {
    var c = app.ctx;
    c.fillStyle = 'rgba(99,102,241,.22)';
    roundRect(c, b.x, b.y, b.w, b.h, 10);
    c.fill();
    c.strokeStyle = 'rgba(129,140,248,.75)';
    c.lineWidth = 1.5;
    roundRect(c, b.x, b.y, b.w, b.h, 10);
    c.stroke();
    text(label, b.x + b.w / 2, b.y + b.h / 2 + 1, size || 20, '#e8ecff');
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);

    var x, y;

    // 地板
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        if (solid[y][x]) continue;
        c.fillStyle = 'rgba(255,255,255,.035)';
        roundRect(c, ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2, 5);
        c.fill();
      }
    }

    // 墙
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        if (!solid[y][x]) continue;
        c.fillStyle = '#2c3a63';
        roundRect(c, ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2, 5);
        c.fill();
        c.strokeStyle = 'rgba(129,140,248,.35)';
        c.lineWidth = 1;
        roundRect(c, ox + x * cell + 1.5, oy + y * cell + 1.5, cell - 3, cell - 3, 4);
        c.stroke();
      }
    }

    // 目标点
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        if (!goal[y][x]) continue;
        var gx = ox + x * cell + cell / 2, gy = oy + y * cell + cell / 2;
        c.strokeStyle = '#fbbf24';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(gx, gy, cell * (boxes[y][x] ? 0.26 : 0.22 + 0.04 * Math.sin(blink * 4)), 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = 'rgba(251,191,36,' + (boxes[y][x] ? 0.1 : 0.45) + ')';
        c.beginPath();
        c.arc(gx, gy, cell * 0.1, 0, Math.PI * 2);
        c.fill();
      }
    }

    // 箱子
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        if (!boxes[y][x]) continue;
        var on = !!goal[y][x];
        var bx = ox + x * cell + cell * 0.1, by = oy + y * cell + cell * 0.1;
        var bs = cell * 0.8;
        c.fillStyle = on ? '#16a34a' : '#b45309';
        roundRect(c, bx, by, bs, bs, cell * 0.14);
        c.fill();
        c.strokeStyle = on ? '#86efac' : '#fcd34d';
        c.lineWidth = 2;
        roundRect(c, bx + 1, by + 1, bs - 2, bs - 2, cell * 0.14);
        c.stroke();
        c.beginPath();
        c.moveTo(bx + bs * 0.25, by + bs * 0.25);
        c.lineTo(bx + bs * 0.75, by + bs * 0.75);
        c.moveTo(bx + bs * 0.75, by + bs * 0.25);
        c.lineTo(bx + bs * 0.25, by + bs * 0.75);
        c.lineWidth = 1.5;
        c.stroke();
      }
    }

    // 角色
    var px = ox + player.x * cell + cell / 2;
    var py = oy + player.y * cell + cell / 2;
    c.fillStyle = '#60a5fa';
    c.beginPath();
    c.arc(px, py, cell * 0.33, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0b1020';
    c.beginPath();
    c.arc(px - cell * 0.11, py - cell * 0.06, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
    c.arc(px + cell * 0.11, py - cell * 0.06, Math.max(1.6, cell * 0.055), 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#0b1020';
    c.lineWidth = Math.max(1.2, cell * 0.045);
    c.beginPath();
    c.arc(px, py + cell * 0.04, cell * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
    c.stroke();

    // 控制区
    c.strokeStyle = 'rgba(255,255,255,.08)';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(16, BOARD_H + 4);
    c.lineTo(W - 16, BOARD_H + 4);
    c.stroke();

    for (var i = 0; i < DPAD.length; i++) drawButton(DPAD[i], DPAD[i].icon, 18);
    drawButton(UNDO, '↩ 撤销  (U)', 17);
    text('可用键盘方向键或拖动棋盘', 250, 372, 13, '#9aa6cc');
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'u' || k === 'U') { undo(); return; }
    if (!app.isRunning()) return;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') move(0, -1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') move(0, 1);
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1, 0);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1, 0);
  });

  function hitRect(b, x, y) {
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  }

  var downAt = null;

  app.onPointer(function (p) {
    if (p.type === 'down') {
      var i;
      for (i = 0; i < DPAD.length; i++) {
        if (hitRect(DPAD[i], p.x, p.y)) { move(DPAD[i].dx, DPAD[i].dy); return; }
      }
      if (hitRect(UNDO, p.x, p.y)) { undo(); return; }
      if (p.y < BOARD_H) downAt = { x: p.x, y: p.y };
      return;
    }
    if (p.type === 'up' && downAt) {
      var dx = p.x - downAt.x, dy = p.y - downAt.y;
      var sx = downAt.x, sy = downAt.y;
      downAt = null;
      if (Math.abs(dx) > 16 || Math.abs(dy) > 16) {
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
        else move(0, dy > 0 ? 1 : -1);
        return;
      }
      // 点按相邻格子也能走一步
      var gx = Math.floor((sx - ox) / cell), gy = Math.floor((sy - oy) / cell);
      var ox2 = gx - player.x, oy2 = gy - player.y;
      if (Math.abs(ox2) + Math.abs(oy2) === 1) move(ox2, oy2);
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) blink += dt;
    draw();
  });

  reset();
  app.render();
})();
