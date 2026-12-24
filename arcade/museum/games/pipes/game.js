/* ============================================================
   水管连接 pipes · Canvas 6x6 旋转解谜
   ------------------------------------------------------------
   - 6x6 随机水管网格（直管 / 弯管 / T 管，各带旋转方向）
   - 水从左侧固定入口流入；点击（触摸）格子顺时针旋转 90°
   - 把水引到右侧出口即通关；显示步数与计时
   - 关卡由「随机的自避路径 + 打乱旋转」生成，保证有解
   - 所有搜索（生成路径 / 水流 / 打乱）都有步数上限
   ============================================================ */
(function () {
  'use strict';

  var N = 6, CELL = 58, PAD = 24;
  var W = N * CELL + PAD * 2, H = W;                 // 396 x 396

  var NN = 1, EE = 2, SS = 4, WW = 8;
  var STRAIGHT = NN | SS, ELBOW = NN | EE, TEE = NN | EE | WW;
  var OPEN_DIRS = [
    { d: NN, bit: NN, dc: 0, dr: -1, opp: SS },
    { d: EE, bit: EE, dc: 1, dr: 0, opp: WW },
    { d: SS, bit: SS, dc: 0, dr: 1, opp: NN },
    { d: WW, bit: WW, dc: -1, dr: 0, opp: EE }
  ];

  var app = MG.mount({
    id: 'pipes',
    title: '水管连接',
    emoji: '🔧',
    canvas: { width: W, height: H },
    help: [
      '点击（触摸）格子让它<b>顺时针旋转 90°</b>',
      '键盘：<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> 移动光标，<kbd>空格</kbd>/<kbd>Enter</kbd> 旋转',
      '让水从左侧 🚰 入口流到右侧 🏁 出口即通关（蓝色 = 已通水）',
      '步数越少、用时越短，得分越高'
    ]
  });
  app.canvas.classList.add('gpipes-canvas');

  var grid, inRow, outRow, watered, reached, steps, over, cursor, hover, score, lastSec;

  /* ---------------- 形状与旋转 ---------------- */
  function rotCW(m) {
    var out = 0;
    if (m & NN) out |= EE;
    if (m & EE) out |= SS;
    if (m & SS) out |= WW;
    if (m & WW) out |= NN;
    return out;
  }

  function maskOf(cell) {
    var m = cell.base, i;
    for (i = 0; i < cell.rot; i++) m = rotCW(m);
    return m;
  }

  function fitBase(mask) {
    if (mask === (NN | SS)) return { base: STRAIGHT, rot: 0 };
    if (mask === (EE | WW)) return { base: STRAIGHT, rot: 1 };
    var rots = [NN | EE, EE | SS, SS | WW, WW | NN];
    for (var i = 0; i < rots.length; i++) if (mask === rots[i]) return { base: ELBOW, rot: i };
    return null;
  }

  function cOf(i) { return PAD + i * CELL; }
  function ctr(i) { return PAD + i * CELL + CELL / 2; }

  /* ---------------- 关卡生成 ---------------- */
  function dirTo(a, b) {
    if (b[0] < a[0]) return NN;
    if (b[0] > a[0]) return SS;
    if (b[1] > a[1]) return EE;
    return WW;
  }

  function fallbackPath(r0, r1) {
    var path = [], c, r;
    for (c = 0; c < N; c++) path.push([r0, c]);
    var step = r1 > r0 ? 1 : -1;
    if (r1 !== r0) for (r = r0 + step; ; r += step) { path.push([r, N - 1]); if (r === r1) break; }
    return path;
  }

  function findPath(r0, r1) {
    var visited = [], r, c;
    for (r = 0; r < N; r++) { visited.push([]); for (c = 0; c < N; c++) visited[r].push(false); }

    var path = [], found = null, budget = 4000;

    function dfs(r, c) {
      if (found || budget-- <= 0) return;
      visited[r][c] = true;
      path.push([r, c]);
      if (c === N - 1 && r === r1 && path.length >= 4) {
        found = path.slice();
      } else {
        var dirs = app.shuffle([[0, 1], [0, -1], [1, 0], [-1, 0]]);
        for (var i = 0; i < dirs.length && !found; i++) {
          var nr = r + dirs[i][0], nc = c + dirs[i][1];
          if (nr < 0 || nr >= N || nc < 0 || nc >= N || visited[nr][nc]) continue;
          dfs(nr, nc);
        }
      }
      if (!found) { visited[r][c] = false; path.pop(); }
    }

    dfs(r0, 0);
    return found;
  }

  function generate() {
    for (var attempt = 0; attempt < 20; attempt++) {
      inRow = app.randInt(0, N - 1);
      outRow = app.randInt(0, N - 1);

      var path = findPath(inRow, outRow);
      if (!path) path = fallbackPath(inRow, outRow);

      /* 1) 按路径铺好正确的管子 */
      var mine = {}, i, r, c;
      for (i = 0; i < path.length; i++) mine[path[i][0] * N + path[i][1]] = 1;

      grid = [];
      for (r = 0; r < N; r++) {
        var row = [];
        for (c = 0; c < N; c++) row.push({ base: STRAIGHT, rot: 0 });
        grid.push(row);
      }

      for (i = 0; i < path.length; i++) {
        var cur = path[i];
        var conns = [];
        if (i === 0) conns.push(WW);
        else conns.push(dirTo(cur, path[i - 1]));
        if (i === path.length - 1) conns.push(EE);
        else conns.push(dirTo(cur, path[i + 1]));
        var fb = fitBase(conns[0] | conns[1]);
        if (!fb) fb = { base: STRAIGHT, rot: 0 };
        grid[cur[0]][cur[1]] = { base: fb.base, rot: fb.rot };
      }

      /* 2) 其余格子放装饰管 */
      var fillers = [STRAIGHT, ELBOW, TEE, ELBOW, STRAIGHT];
      for (r = 0; r < N; r++) {
        for (c = 0; c < N; c++) {
          if (mine[r * N + c]) continue;
          grid[r][c] = { base: app.choice(fillers), rot: app.randInt(0, 3) };
        }
      }

      /* 3) 全部打乱旋转 */
      for (r = 0; r < N; r++) {
        for (c = 0; c < N; c++) grid[r][c].rot = app.randInt(0, 3);
      }

      /* 4) 确保开局不是已通关状态 */
      var guard = 0;
      while (flow() && guard++ < 80) {
        var pick = path[app.randInt(0, path.length - 1)];
        grid[pick[0]][pick[1]].rot = (grid[pick[0]][pick[1]].rot + 1) % 4;
      }
      if (!reached) return;                 // 生成成功
    }
    /* 兜底：全部重置为随机旋转（即使已通水也不会崩溃） */
    for (var rr = 0; rr < N; rr++) for (var cc = 0; cc < N; cc++) grid[rr][cc].rot = app.randInt(0, 3);
    flow();
  }

  /* ---------------- 水流 ---------------- */
  function flow() {
    watered = {};
    reached = false;

    var m0 = maskOf(grid[inRow][0]);
    if (!(m0 & WW)) return reached;        // 入口没接上

    watered[inRow * N] = 1;
    var queue = [[0, inRow]];
    var guard = 0;

    while (queue.length && guard++ < 200) {
      var cur = queue.shift();
      var c = cur[0], r = cur[1];
      var m = maskOf(grid[r][c]);

      for (var i = 0; i < OPEN_DIRS.length; i++) {
        var o = OPEN_DIRS[i];
        if (!(m & o.bit)) continue;
        var nc = c + o.dc, nr = r + o.dr;
        if (nc < 0 || nc >= N || nr < 0 || nr >= N) continue;
        if (!(maskOf(grid[nr][nc]) & o.opp)) continue;
        if (watered[nr * N + nc]) continue;
        watered[nr * N + nc] = 1;
        queue.push([nc, nr]);
      }
    }

    reached = !!watered[outRow * N + (N - 1)] && !!(maskOf(grid[outRow][N - 1]) & EE);
    return reached;
  }

  function wateredCount() {
    var n = 0;
    for (var k in watered) if (watered[k]) n++;
    return n;
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    steps = 0;
    over = false;
    score = 0;
    lastSec = -1;
    cursor = { r: 0, c: 0 };
    hover = null;
    generate();
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD(0);
  }

  function updateHUD(sec) {
    app.setHUD('步数 ' + steps + ' · 用时 ' + sec + 's · 通水 ' + wateredCount() + ' 格');
  }

  /* ---------------- 操作 ---------------- */
  function rotate(r, c) {
    if (over || !app.isRunning()) return;
    grid[r][c].rot = (grid[r][c].rot + 1) % 4;
    steps++;
    app.Sfx.click();
    flow();

    var sec = Math.floor(app.time());
    score = Math.max(0, 1000 - steps * 20 - sec * 2);
    app.setScore(score);
    updateHUD(sec);

    if (reached) {
      over = true;
      app.win('水管贯通！旋转 ' + steps + ' 次，用时 ' + sec + ' 秒，得分 ' + score);
    }
  }

  function update(dt) {
    if (over) return;
    var sec = Math.floor(app.time());
    if (sec !== lastSec) { lastSec = sec; updateHUD(sec); }
  }

  /* ---------------- 绘制 ---------------- */
  function roundRect(g, x, y, w, h, rr) {
    g.beginPath();
    g.moveTo(x + rr, y);
    g.arcTo(x + w, y, x + w, y + h, rr);
    g.arcTo(x + w, y + h, x, y + h, rr);
    g.arcTo(x, y + h, x, y, rr);
    g.arcTo(x, y, x + w, y, rr);
    g.closePath();
  }

  function drawCellPipes(g, r, c) {
    var m = maskOf(grid[r][c]);
    var cx = ctr(c), cy = ctr(r);
    var x0 = cOf(c), y0 = cOf(r);
    var on = !!watered[r * N + c];

    var segs = [];
    if (m & NN) segs.push([cx, cy, cx, y0]);
    if (m & EE) segs.push([cx, cy, x0 + CELL, cy]);
    if (m & SS) segs.push([cx, cy, cx, y0 + CELL]);
    if (m & WW) segs.push([cx, cy, x0, cy]);

    g.lineCap = 'round';
    var i;
    for (i = 0; i < segs.length; i++) {
      g.strokeStyle = '#0d1526';
      g.lineWidth = 15;
      g.beginPath(); g.moveTo(segs[i][0], segs[i][1]); g.lineTo(segs[i][2], segs[i][3]); g.stroke();
    }
    for (i = 0; i < segs.length; i++) {
      g.strokeStyle = on ? '#38bdf8' : '#7c8aa5';
      g.lineWidth = 9;
      g.beginPath(); g.moveTo(segs[i][0], segs[i][1]); g.lineTo(segs[i][2], segs[i][3]); g.stroke();
    }
    if (on) {
      for (i = 0; i < segs.length; i++) {
        g.strokeStyle = 'rgba(191, 236, 255, .85)';
        g.lineWidth = 2;
        g.beginPath(); g.moveTo(segs[i][0], segs[i][1]); g.lineTo(segs[i][2], segs[i][3]); g.stroke();
      }
    }
    g.beginPath();
    g.arc(cx, cy, 7, 0, Math.PI * 2);
    g.fillStyle = on ? '#38bdf8' : '#7c8aa5';
    g.fill();
  }

  function draw() {
    var g = app.ctx;
    if (!g) return;
    var r, c;

    g.fillStyle = '#0a0f1f';
    g.fillRect(0, 0, W, H);

    /* 入口 / 出口 */
    var iy = ctr(inRow), oy = ctr(outRow);
    roundRect(g, 2, iy - 15, PAD + 4, 30, 8);
    g.fillStyle = 'rgba(56, 189, 248, .35)';
    g.fill();
    g.strokeStyle = '#38bdf8';
    g.lineWidth = 1.5;
    g.stroke();

    roundRect(g, W - PAD - 6, oy - 15, PAD + 4, 30, 8);
    g.fillStyle = reached ? 'rgba(34, 197, 94, .55)' : 'rgba(148, 163, 184, .28)';
    g.fill();
    g.strokeStyle = reached ? '#4ade80' : '#94a3b8';
    g.stroke();

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '16px system-ui, "PingFang SC", sans-serif';
    g.fillStyle = '#e8ecff';
    g.fillText('🚰', PAD / 2 + 2, iy);
    g.fillText(reached ? '🏁' : '🚧', W - PAD / 2 - 2, oy);

    /* 网格 */
    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        roundRect(g, cOf(c) + 2, cOf(r) + 2, CELL - 4, CELL - 4, 10);
        g.fillStyle = 'rgba(255, 255, 255, .035)';
        g.fill();
        g.strokeStyle = 'rgba(148, 163, 184, .16)';
        g.lineWidth = 1;
        g.stroke();
      }
    }

    for (r = 0; r < N; r++) for (c = 0; c < N; c++) drawCellPipes(g, r, c);

    /* 光标 / 悬停高亮 */
    var hl = hover || cursor;
    if (hl && !over) {
      roundRect(g, cOf(hl.c) + 2, cOf(hl.r) + 2, CELL - 4, CELL - 4, 10);
      g.strokeStyle = '#6366f1';
      g.lineWidth = 3;
      g.stroke();
    }

    /* 底部提示 */
    g.font = '600 13px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillStyle = reached ? '#4ade80' : '#9aa6cc';
    g.fillText(reached ? '已通水 ✔' : '把水引到右侧出口', W / 2, H - 10);
  }

  /* ---------------- 输入 ---------------- */
  function cellAt(x, y) {
    var c = Math.floor((x - PAD) / CELL), r = Math.floor((y - PAD) / CELL);
    if (c < 0 || c >= N || r < 0 || r >= N) return null;
    return { r: r, c: c };
  }

  app.onPointer(function (p) {
    var cell = cellAt(p.x, p.y);
    if (p.type === 'move') { hover = cell; return; }
    if (p.type !== 'down') return;
    if (!cell) return;
    cursor = { r: cell.r, c: cell.c };
    hover = cell;
    rotate(cell.r, cell.c);
    draw();
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key, moved = false;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { cursor.r = Math.max(0, cursor.r - 1); moved = true; }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { cursor.r = Math.min(N - 1, cursor.r + 1); moved = true; }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { cursor.c = Math.max(0, cursor.c - 1); moved = true; }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { cursor.c = Math.min(N - 1, cursor.c + 1); moved = true; }
    else if (k === ' ' || k === 'Spacebar' || k === 'Enter') { rotate(cursor.r, cursor.c); draw(); return; }
    if (moved) { hover = null; draw(); }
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
