/* ============================================================
   迷宫 maze · Canvas 类
   DFS 随机生成 15x15（保证连通）· 方向键/WASD 与触摸滑动移动 · 计步计时
   ============================================================ */
(function () {
  'use strict';

  var N = 15, CELL = 32, W = N * CELL, H = N * CELL;
  var WN = 1, WE = 2, WS = 4, WW = 8;

  var app = MG.mount({
    id: 'maze',
    title: '迷宫',
    emoji: '🧩',
    canvas: { width: W, height: H },
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动小球',
      '从左上角出发，走到右下角的终点旗子',
      '触屏：在画面上向四个方向滑动',
      '步数越少、用时越短，得分越高'
    ]
  });

  /* ---------------- 状态 ---------------- */
  var wall, seen, px, py, steps, elapsed, lastSec, blink, won;

  function reset() {
    wall = new Array(N * N).fill(WN | WE | WS | WW);
    carve();
    seen = {};
    px = 0; py = 0;
    seen[0] = true;
    steps = 0;
    elapsed = 0;
    lastSec = -1;
    blink = 0;
    won = false;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  /* ---------------- DFS 生成迷宫 ---------------- */
  function removeWall(a, b) {
    var d = b - a;
    if (d === -N) { wall[a] &= ~WN; wall[b] &= ~WS; }
    else if (d === N) { wall[a] &= ~WS; wall[b] &= ~WN; }
    else if (d === 1) { wall[a] &= ~WE; wall[b] &= ~WW; }
    else { wall[a] &= ~WW; wall[b] &= ~WE; }
  }

  function carve() {
    var visited = new Array(N * N).fill(false);
    var stack = [0];
    visited[0] = true;
    var guard = 0;
    while (stack.length && guard++ < N * N * 6) {
      var cur = stack[stack.length - 1];
      var r = (cur / N) | 0, c = cur % N;
      var opts = [];
      if (r > 0 && !visited[cur - N]) opts.push(cur - N);
      if (c < N - 1 && !visited[cur + 1]) opts.push(cur + 1);
      if (r < N - 1 && !visited[cur + N]) opts.push(cur + N);
      if (c > 0 && !visited[cur - 1]) opts.push(cur - 1);
      if (!opts.length) { stack.pop(); continue; }
      var pick = opts[Math.floor(Math.random() * opts.length)];
      removeWall(cur, pick);
      visited[pick] = true;
      stack.push(pick);
    }
  }

  /* ---------------- 移动 ---------------- */
  function updateHUD() {
    lastSec = Math.floor(elapsed);
    app.setHUD('👣 ' + steps + ' 步 · ⏱ ' + lastSec + 's');
  }

  function move(dx, dy) {
    if (!app.isRunning() || won) return;
    var cur = py * N + px;
    if (dx === 1 && (wall[cur] & WE)) { app.Sfx.hit(); return; }
    if (dx === -1 && (wall[cur] & WW)) { app.Sfx.hit(); return; }
    if (dy === 1 && (wall[cur] & WS)) { app.Sfx.hit(); return; }
    if (dy === -1 && (wall[cur] & WN)) { app.Sfx.hit(); return; }

    px += dx; py += dy;
    steps++;
    seen[py * N + px] = true;
    app.Sfx.click();
    updateHUD();
    if (px === N - 1 && py === N - 1) finish();
  }

  function finish() {
    won = true;
    var sec = Math.floor(elapsed);
    var total = Math.max(100, 1200 - steps * 6 - sec * 2);
    app.setScore(total);
    app.win('走出迷宫！用时 ' + sec + ' 秒，共 ' + steps + ' 步，得分 ' + total, '🎉 到达终点');
  }

  /* ---------------- 绘制 ---------------- */
  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#070b18';
    c.fillRect(0, 0, W, H);

    // 已走过的足迹
    c.fillStyle = 'rgba(99,102,241,.28)';
    for (var k = 0; k < N * N; k++) {
      if (!seen[k]) continue;
      var sr = (k / N) | 0, sc = k % N;
      c.fillRect(sc * CELL + CELL * 0.32, sr * CELL + CELL * 0.32, CELL * 0.36, CELL * 0.36);
    }

    // 终点
    var gx = (N - 1) * CELL, gy = (N - 1) * CELL;
    var pulse = 0.5 + 0.5 * Math.sin(blink * 4);
    c.fillStyle = 'rgba(16,185,129,' + (0.14 + pulse * 0.16) + ')';
    c.fillRect(gx + 2, gy + 2, CELL - 4, CELL - 4);
    c.fillStyle = '#e8ecff';
    c.fillRect(gx + CELL * 0.36 - 1.5, gy + CELL * 0.24, 3, CELL * 0.54);
    c.fillStyle = '#10b981';
    c.beginPath();
    c.moveTo(gx + CELL * 0.36, gy + CELL * 0.26);
    c.lineTo(gx + CELL * 0.76, gy + CELL * 0.4);
    c.lineTo(gx + CELL * 0.36, gy + CELL * 0.54);
    c.closePath();
    c.fill();

    // 起点
    c.fillStyle = 'rgba(34,211,238,.18)';
    c.fillRect(2, 2, CELL - 4, CELL - 4);

    // 墙
    c.strokeStyle = '#6b7bd6';
    c.lineWidth = 3;
    c.lineCap = 'round';
    for (var i = 0; i < N * N; i++) {
      var r = (i / N) | 0, cc = i % N;
      var x = cc * CELL, y = r * CELL;
      if (wall[i] & WN) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + CELL, y); c.stroke(); }
      if (wall[i] & WW) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + CELL); c.stroke(); }
      if (r === N - 1 && (wall[i] & WS)) { c.beginPath(); c.moveTo(x, y + CELL); c.lineTo(x + CELL, y + CELL); c.stroke(); }
      if (cc === N - 1 && (wall[i] & WE)) { c.beginPath(); c.moveTo(x + CELL, y); c.lineTo(x + CELL, y + CELL); c.stroke(); }
    }

    // 小球
    var bx = px * CELL + CELL / 2, by = py * CELL + CELL / 2;
    c.fillStyle = 'rgba(250,204,21,.25)';
    c.beginPath();
    c.arc(bx, by, CELL * 0.42 + pulse * 2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#facc15';
    c.beginPath();
    c.arc(bx, by, CELL * 0.26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0b1020';
    c.beginPath();
    c.arc(bx - 3, by - 2, 1.8, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(bx + 3, by - 2, 1.8, 0, Math.PI * 2);
    c.fill();
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') move(0, -1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') move(0, 1);
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') move(-1, 0);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') move(1, 0);
  });

  var downAt = null;
  app.onPointer(function (p) {
    if (p.type === 'down') { downAt = { x: p.x, y: p.y }; return; }
    if (p.type === 'up' && downAt) {
      var dx = p.x - downAt.x, dy = p.y - downAt.y;
      downAt = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
      else move(0, dy > 0 ? 1 : -1);
    }
  });

  /* ---------------- 生命周期 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning() && !won) {
      elapsed += dt;
      if (Math.floor(elapsed) !== lastSec) updateHUD();
    }
    blink += dt;
    draw();
  });

  reset();
  app.render();
})();
