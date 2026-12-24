/* ============================================================
   连连看 link-link · Canvas 网格（6x8）
   两个相同图案若能用不超过两个折点的通路连起来即可消除，
   通路可以绕出棋盘外一圈。倒计时结束未清完则失败。
   ============================================================ */
(function () {
  'use strict';

  var ROWS = 6, COLS = 8;
  var CELL = 52, PAD = 34;
  var W = COLS * CELL + PAD * 2;
  var BTN = { x: Math.floor(W / 2) - 70, w: 140, h: 38 };
  BTN.y = PAD + ROWS * CELL + CELL / 2 + 14;
  var H = BTN.y + BTN.h + 10;

  var PW = COLS + 2, PH = ROWS + 2;
  var DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  var FONT = '"Segoe UI Emoji","Apple Color Emoji",system-ui,sans-serif';

  var GEMS = ['🍎', '🍌', '🍇', '🥝', '🍋', '🍉', '⭐', '🔵', '🔶', '💜', '🟢', '🌰'];
  var COPIES = 4;                      // 每种图案 4 个 = 2 对
  var START_TIME = 240;

  var app = MG.mount({
    id: 'link-link',
    title: '连连看',
    emoji: '🀄',
    canvas: { width: W, height: H },
    help: [
      '点击两个<b>相同图案</b>，若能用不超过两个折点的线连起来即可消除',
      '连线可以绕出棋盘外一圈，路径上不能有别的图案挡路',
      '倒计时 ' + START_TIME + ' 秒内清空全部图案即通关，同图案越多越难连',
      '键盘：方向键移动光标，<kbd>空格</kbd> 选中，<kbd>R</kbd> 洗牌'
    ]
  });

  var tiles = [];
  var sel = null, flash = null;
  var pairsLeft = 0, score = 0, timeLeft = START_TIME, shownSec = -1;
  var cursor = { r: 0, c: 0 };

  /* ---------------- 通路判定（0-1 BFS，折点 ≤ 2） ---------------- */
  function openAt(gx, gy, tx, ty) {
    if (gx === tx && gy === ty) return true;
    if (gx < 0 || gy < 0 || gx >= PW || gy >= PH) return false;
    if (gx === 0 || gy === 0 || gx === PW - 1 || gy === PH - 1) return true; // 棋盘外一圈
    return tiles[gy - 1][gx - 1] < 0;
  }

  function findPath(ax, ay, bx, by) {
    var sx = ax + 1, sy = ay + 1, tx = bx + 1, ty = by + 1;
    var dist = [], prev = [], x, y, d, i;
    for (y = 0; y < PH; y++) {
      var drow = [], prow = [];
      for (x = 0; x < PW; x++) { drow.push([9, 9, 9, 9]); prow.push([null, null, null, null]); }
      dist.push(drow); prev.push(prow);
    }

    var queue = [];
    for (d = 0; d < 4; d++) {
      dist[sy][sx][d] = 0;
      queue.push([sx, sy, d]);
    }

    var best = 9, bestState = null, guard = 0;
    while (queue.length && guard++ < 5000) {
      var st = queue.shift();
      x = st[0]; y = st[1]; d = st[2];
      var cost = dist[y][x][d];
      if (cost > 2) continue;
      if (x === tx && y === ty) { if (cost < best) { best = cost; bestState = st; } continue; }
      for (i = 0; i < 4; i++) {
        var nx = x + DIRS[i][0], ny = y + DIRS[i][1];
        if (nx < 0 || ny < 0 || nx >= PW || ny >= PH) continue;
        if (!openAt(nx, ny, tx, ty)) continue;
        var nc = cost + (i === d ? 0 : 1);
        if (nc > 2) continue;
        if (nc < dist[ny][nx][i]) {
          dist[ny][nx][i] = nc;
          prev[ny][nx][i] = st;
          if (i === d) queue.unshift([nx, ny, i]); else queue.push([nx, ny, i]);
        }
      }
    }
    if (!bestState || best > 2) return null;

    var pts = [], cur = bestState, g = 0;
    while (cur && g++ < 200) {
      pts.push([cur[0], cur[1]]);
      cur = prev[cur[1]][cur[0]][cur[2]];
    }
    pts.reverse();

    var simp = [];
    for (i = 0; i < pts.length; i++) {
      if (i > 0 && i < pts.length - 1) {
        var a = pts[i - 1], b = pts[i], c2 = pts[i + 1];
        if ((a[0] === b[0] && b[0] === c2[0]) || (a[1] === b[1] && b[1] === c2[1])) continue;
      }
      simp.push(pts[i]);
    }
    return simp;
  }

  function hasAnyMove() {
    var byType = {}, r, c, k, i, j;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        var v = tiles[r][c];
        if (v < 0) continue;
        if (!byType[v]) byType[v] = [];
        byType[v].push([r, c]);
      }
    }
    for (k in byType) {
      var list = byType[k];
      for (i = 0; i < list.length; i++) {
        for (j = i + 1; j < list.length; j++) {
          if (findPath(list[i][1], list[i][0], list[j][1], list[j][0])) return true;
        }
      }
    }
    return false;
  }

  /* ---------------- 洗牌 / 重置 ---------------- */
  function shuffleRemaining() {
    var vals = [], pos = [], r, c, i;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (tiles[r][c] >= 0) { vals.push(tiles[r][c]); pos.push([r, c]); }
      }
    }
    if (vals.length < 2) return;
    var guard = 0;
    do {
      vals = app.shuffle(vals);
      for (i = 0; i < pos.length; i++) tiles[pos[i][0]][pos[i][1]] = vals[i];
      guard++;
    } while (!hasAnyMove() && guard < 40);
  }

  function reset() {
    var pool = [], t, k, r, c;
    for (t = 0; t < GEMS.length; t++) for (k = 0; k < COPIES; k++) pool.push(t);
    pool = app.shuffle(pool);

    tiles = [];
    var idx = 0;
    for (r = 0; r < ROWS; r++) {
      var row = [];
      for (c = 0; c < COLS; c++) row.push(pool[idx++]);
      tiles.push(row);
    }
    var guard = 0;
    while (!hasAnyMove() && guard++ < 30) shuffleRemaining();

    pairsLeft = ROWS * COLS / 2;
    score = 0;
    timeLeft = START_TIME;
    shownSec = -1;
    sel = null;
    flash = null;
    cursor = { r: 0, c: 0 };
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD(true);
    draw();
  }

  function updateHUD(force) {
    var s = Math.max(0, Math.ceil(timeLeft));
    if (!force && s === shownSec) return;
    shownSec = s;
    app.setHUD('剩余 ' + pairsLeft + ' 对 · 时间 ' + s + 's');
  }

  /* ---------------- 玩法 ---------------- */
  function clickCell(r, c) {
    if (!app.isRunning()) return;
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return;
    cursor = { r: r, c: c };

    if (tiles[r][c] < 0) { sel = null; app.Sfx.hit(); return; }
    if (!sel) { sel = { r: r, c: c }; app.Sfx.click(); return; }
    if (sel.r === r && sel.c === c) { sel = null; app.Sfx.click(); return; }
    if (tiles[sel.r][sel.c] !== tiles[r][c]) { sel = { r: r, c: c }; app.Sfx.click(); return; }

    var path = findPath(sel.c, sel.r, c, r);
    if (!path) {
      app.Sfx.hit();
      app.toast('这两个图案连不起来');
      sel = { r: r, c: c };
      return;
    }

    tiles[sel.r][sel.c] = -1;
    tiles[r][c] = -1;
    pairsLeft--;
    score += 100;
    app.setScore(score);
    app.Sfx.coin();
    flash = { pts: path, t: 0.32 };
    sel = null;
    updateHUD(true);

    if (pairsLeft <= 0) {
      var bonus = Math.floor(timeLeft) * 5;
      score += bonus;
      app.setScore(score);
      app.setHUD('全部消除 · 剩余时间奖励 +' + bonus);
      app.win('全部消除！得分 ' + score + '（含时间奖励 ' + bonus + '）');
      return;
    }
    if (!hasAnyMove()) {
      shuffleRemaining();
      app.toast('已经连不动了，自动洗牌');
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

  function centerOf(gx, gy) {
    return { x: PAD + (gx - 1) * CELL + CELL / 2, y: PAD + (gy - 1) * CELL + CELL / 2 };
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);

    // 棋盘底板
    c.fillStyle = 'rgba(255,255,255,.04)';
    roundRect(c, PAD - 6, PAD - 6, COLS * CELL + 12, ROWS * CELL + 12, 12);
    c.fill();

    for (var r = 0; r < ROWS; r++) {
      for (var col = 0; col < COLS; col++) {
        var v = tiles[r][col];
        var x = PAD + col * CELL, y = PAD + r * CELL;
        if (v < 0) {
          c.fillStyle = 'rgba(255,255,255,.02)';
          roundRect(c, x + 3, y + 3, CELL - 6, CELL - 6, 8);
          c.fill();
          continue;
        }
        c.fillStyle = 'rgba(255,255,255,.07)';
        roundRect(c, x + 3, y + 3, CELL - 6, CELL - 6, 8);
        c.fill();
        var isSel = !!(sel && sel.r === r && sel.c === col);
        c.strokeStyle = isSel ? '#fde047' : 'rgba(255,255,255,.12)';
        c.lineWidth = isSel ? 2.5 : 1;
        roundRect(c, x + 3, y + 3, CELL - 6, CELL - 6, 8);
        c.stroke();

        c.font = '700 ' + Math.round(CELL * 0.54) + 'px ' + FONT;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(GEMS[v], x + CELL / 2, y + CELL / 2 + 1);
      }
    }

    // 光标
    if (!sel) {
      c.strokeStyle = 'rgba(34,211,238,.85)';
      c.lineWidth = 2;
      c.setLineDash([6, 5]);
      roundRect(c, PAD + cursor.c * CELL + 6, PAD + cursor.r * CELL + 6, CELL - 12, CELL - 12, 8);
      c.stroke();
      c.setLineDash([]);
    }

    // 连线动画
    if (flash && flash.pts && flash.pts.length) {
      c.globalAlpha = Math.max(0, Math.min(1, flash.t / 0.32));
      c.strokeStyle = '#22d3ee';
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      for (var i = 0; i < flash.pts.length; i++) {
        var p = centerOf(flash.pts[i][0], flash.pts[i][1]);
        if (i === 0) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y);
      }
      c.stroke();
      c.globalAlpha = 1;
    }

    // 洗牌按钮
    c.fillStyle = 'rgba(99,102,241,.28)';
    roundRect(c, BTN.x, BTN.y, BTN.w, BTN.h, 10);
    c.fill();
    c.strokeStyle = 'rgba(129,140,248,.8)';
    c.lineWidth = 1.5;
    roundRect(c, BTN.x, BTN.y, BTN.w, BTN.h, 10);
    c.stroke();
    c.fillStyle = '#e8ecff';
    c.font = '700 16px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('🔀 洗牌 (R)', BTN.x + BTN.w / 2, BTN.y + BTN.h / 2 + 1);
  }

  /* ---------------- 输入 ---------------- */
  function cellOf(p) {
    var c = Math.floor((p.x - PAD) / CELL);
    var r = Math.floor((p.y - PAD) / CELL);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    return { r: r, c: c };
  }

  function inBtn(p) {
    return p.x >= BTN.x && p.x <= BTN.x + BTN.w && p.y >= BTN.y && p.y <= BTN.y + BTN.h;
  }

  app.onPointer(function (p) {
    if (p.type !== 'down' || !app.isRunning()) return;
    if (inBtn(p)) {
      shuffleRemaining();
      sel = null;
      app.Sfx.pop();
      app.toast('已洗牌');
      return;
    }
    var cell = cellOf(p);
    if (cell) clickCell(cell.r, cell.c);
  });

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = e.key, dr = 0, dc = 0;
    if (k === 'r' || k === 'R') {
      shuffleRemaining();
      sel = null;
      app.Sfx.pop();
      app.toast('已洗牌');
      return;
    }
    if (k === 'ArrowUp' || k === 'w' || k === 'W') dr = -1;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') dr = 1;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') dc = -1;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') dc = 1;

    if (dr || dc) {
      var nr = app.clamp(cursor.r + dr, 0, ROWS - 1);
      var nc = app.clamp(cursor.c + dc, 0, COLS - 1);
      if (nr === cursor.r && nc === cursor.c) {
        // 光标在空位上时自动跳到下一个有图案的格子
        var tr = cursor.r + dr, tc = cursor.c + dc;
        while (tr >= 0 && tc >= 0 && tr < ROWS && tc < COLS && tiles[tr][tc] < 0) {
          tr += dr; tc += dc;
        }
        if (tr >= 0 && tc >= 0 && tr < ROWS && tc < COLS) { nr = tr; nc = tc; }
      }
      cursor = { r: nr, c: nc };
      app.Sfx.click();
      return;
    }
    if (k === ' ' || k === 'Enter') clickCell(cursor.r, cursor.c);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) {
      timeLeft -= dt;
      updateHUD(false);
      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD(true);
        app.gameOver('时间到！还剩 ' + pairsLeft + ' 对没连完，得分 ' + score);
      }
    }
    if (flash) {
      flash.t -= dt;
      if (flash.t <= 0) flash = null;
    }
    draw();
  });

  reset();
  app.render();
})();
