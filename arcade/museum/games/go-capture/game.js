/* ============================================================
   围棋吃子 go-capture · Canvas 棋盘
   ------------------------------------------------------------
   9x9 简化围棋：
   - 落子 / 数气 / 无气提子 / 禁止自杀手 / 简单劫争禁着
   - 玩家执黑，AI 执白；目标是「比谁提子多」
   - 满 60 手 或 双方连续弃权 即结算
   - 所有循环均有上限，AI 只做 1 层启发式评估
   ============================================================ */
(function () {
  'use strict';

  var N = 9, CELL = 44, PAD = 44;
  var W = (N - 1) * CELL + PAD * 2;          // 440
  var PASS = { x: 130, y: 428, w: 180, h: 42 };
  var H = 484;

  var EMPTY = 0, BLACK = 1, WHITE = 2;
  var MAX_MOVES = 60;

  var app = MG.mount({
    id: 'go-capture',
    title: '围棋吃子',
    emoji: '⚪',
    canvas: { width: W, height: H },
    help: [
      '点击（触摸）交叉点落子，玩家执<b>黑</b>先行',
      '没有气的对方棋串会被提掉；<b>禁止自杀手</b>，也禁止立即回提（简单劫争）',
      '点画面下方的「<b>弃 权</b>」按钮（或按 <kbd>P</kbd>）跳过一手',
      '满 <b>60</b> 手或双方连续弃权后结算，<b>提子多者获胜</b>'
    ]
  });
  app.canvas.classList.add('ggo-canvas');

  var board, turn, over, blackCap, whiteCap, moves, passes, ko, lastMove, aiTimer, score;

  /* ---------------- 基础 ---------------- */
  function gx(i) { return PAD + i * CELL; }
  function gy(j) { return PAD + j * CELL; }
  function key(x, y) { return y * N + x; }

  function neighbors(x, y) {
    var out = [];
    if (x > 0) out.push([x - 1, y]);
    if (x < N - 1) out.push([x + 1, y]);
    if (y > 0) out.push([x, y - 1]);
    if (y < N - 1) out.push([x, y + 1]);
    return out;
  }

  function emptyBoard() {
    var b = [], r, c, row;
    for (r = 0; r < N; r++) { row = []; for (c = 0; c < N; c++) row.push(EMPTY); b.push(row); }
    return b;
  }

  function cloneBoard(b) {
    var o = [], r;
    for (r = 0; r < N; r++) o.push(b[r].slice());
    return o;
  }

  /* 棋串：返回 { stones:[[x,y]...], libs:气数 }（libs 判断 >0 足够；单子时精确） */
  function groupAt(b, x, y) {
    var color = b[y][x];
    if (!color) return null;
    var stack = [[x, y]], seen = {}, stones = [], libs = 0, guard = 0;
    seen[key(x, y)] = 1;
    while (stack.length && guard++ < N * N + 4) {
      var p = stack.pop();
      stones.push(p);
      var ns = neighbors(p[0], p[1]);
      for (var i = 0; i < ns.length; i++) {
        var nx = ns[i][0], ny = ns[i][1], v = b[ny][nx];
        if (!v) libs++;
        else if (v === color && !seen[key(nx, ny)]) { seen[key(nx, ny)] = 1; stack.push([nx, ny]); }
      }
    }
    return { stones: stones, libs: libs };
  }

  /* 在给定棋盘上落子（不改全局状态）。非法返回 null */
  function playStone(b, x, y, color) {
    if (x < 0 || y < 0 || x >= N || y >= N || b[y][x] !== EMPTY) return null;
    b[y][x] = color;
    var opp = color === BLACK ? WHITE : BLACK;
    var captured = [], ns = neighbors(x, y), i, k;

    for (i = 0; i < ns.length; i++) {
      var nx = ns[i][0], ny = ns[i][1];
      if (b[ny][nx] === opp) {
        var g = groupAt(b, nx, ny);
        if (g && g.libs === 0) {
          for (k = 0; k < g.stones.length; k++) {
            var s = g.stones[k];
            b[s[1]][s[0]] = EMPTY;
            captured.push([s[0], s[1]]);
          }
        }
      }
    }

    var mine = groupAt(b, x, y);
    if (!mine || mine.libs === 0) {                    // 自杀手：完全还原
      for (k = 0; k < captured.length; k++) b[captured[k][1]][captured[k][0]] = opp;
      b[y][x] = EMPTY;
      return null;
    }

    var koPoint = null;
    if (captured.length === 1 && mine.stones.length === 1 && mine.libs === 1) koPoint = captured[0];
    return { captured: captured, ko: koPoint, libs: mine.libs, size: mine.stones.length };
  }

  function hasMove(color) {
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) {
        if (board[y][x] !== EMPTY) continue;
        if (ko && ko[0] === x && ko[1] === y) continue;
        if (playStone(cloneBoard(board), x, y, color)) return true;
      }
    }
    return false;
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    board = emptyBoard();
    turn = BLACK;
    over = false;
    blackCap = 0;
    whiteCap = 0;
    moves = 0;
    passes = 0;
    ko = null;
    lastMove = null;
    aiTimer = 0;
    score = 0;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function updateHUD() {
    app.setHUD('提子 你 ' + blackCap + ' : ' + whiteCap + ' AI · 手数 ' + moves + '/' + MAX_MOVES +
      (ko ? ' · 劫争' : ''));
  }

  function settle(why) {
    if (over) return;
    over = true;
    updateHUD();
    var msg = '提子 你（黑）' + blackCap + ' : ' + whiteCap + '（白）· ' + why;
    if (blackCap > whiteCap) app.win(msg + '，你赢了！');
    else if (blackCap === whiteCap) app.gameOver(msg + '，平局。');
    else app.gameOver(msg + '，你输了。');
  }

  /* ---------------- 落子 / 回合 ---------------- */
  function tryPlay(x, y, color) {
    if (over || !app.isRunning() || turn !== color) return false;
    if (board[y][x] !== EMPTY) return false;
    if (ko && ko[0] === x && ko[1] === y) {
      if (color === BLACK) app.toast('劫争禁着：这手暂时不能落在这里');
      return false;
    }

    var res = playStone(board, x, y, color);
    if (!res) {
      if (color === BLACK) app.toast('自杀手，禁止落子');
      return false;
    }

    ko = res.ko;
    lastMove = [x, y];
    moves++;
    passes = 0;

    if (res.captured.length) {
      if (color === BLACK) {
        blackCap += res.captured.length;
        score = blackCap * 10;
        app.setScore(score);
        app.Sfx.coin();
      } else {
        whiteCap += res.captured.length;
        app.Sfx.hit();
      }
    } else {
      app.Sfx.pop();
    }
    updateHUD();
    return true;
  }

  function endTurn() {
    if (over) return;
    if (moves >= MAX_MOVES) { settle('手数已满'); return; }
    if (passes >= 2) { settle('双方连续弃权'); return; }

    turn = (turn === BLACK) ? WHITE : BLACK;

    if (turn === WHITE) { aiTimer = 0.4; return; }

    if (!hasMove(BLACK)) {              // 黑方无处可落 → 自动弃权
      app.toast('黑方无处落子，自动弃权');
      passes++;
      endTurn();
    }
  }

  function playerPass() {
    if (over || !app.isRunning() || turn !== BLACK) return;
    app.Sfx.click();
    passes++;
    updateHUD();
    endTurn();
    draw();
  }

  function playerClick(x, y) {
    if (over || !app.isRunning() || turn !== BLACK) return;
    if (!tryPlay(x, y, BLACK)) return;
    draw();
    endTurn();
  }

  /* ---------------- AI（1 层启发式，规模有界） ---------------- */
  function chooseAiMove() {
    var best = null, bestScore = -Infinity, x, y, i;

    for (y = 0; y < N; y++) {
      for (x = 0; x < N; x++) {
        if (board[y][x] !== EMPTY) continue;
        if (ko && ko[0] === x && ko[1] === y) continue;

        var res = playStone(cloneBoard(board), x, y, WHITE);
        if (!res) continue;

        var s = res.captured.length * 12 + Math.random() * 1.2;

        var ns = neighbors(x, y), adj = 0;
        for (i = 0; i < ns.length; i++) if (board[ns[i][1]][ns[i][0]]) adj++;
        s += adj * 0.8;

        if (!res.captured.length) {
          if (res.libs === 1 && res.size <= 2) s -= 7;      // 自己送吃
          else if (res.libs === 2) s -= 1.5;
        }
        if (x === 0 || y === 0 || x === N - 1 || y === N - 1) s -= 0.4;

        if (s > bestScore) { bestScore = s; best = [x, y]; }
      }
    }
    return best;
  }

  function aiTurn() {
    if (over || !app.isRunning() || turn !== WHITE) return;
    var mv = chooseAiMove();
    if (!mv) {
      app.toast('白方（AI）弃权');
      passes++;
      updateHUD();
      endTurn();
      draw();
      return;
    }
    if (!tryPlay(mv[0], mv[1], WHITE)) passes++;
    draw();
    endTurn();
  }

  function update(dt) {
    if (over || turn !== WHITE) return;
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiTurn(); }
    }
  }

  /* ---------------- 绘制 ---------------- */
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawStone(g, x, y, color) {
    var cx = gx(x), cy = gy(y), r = 18;
    g.beginPath();
    g.arc(cx, cy + 1.5, r, 0, Math.PI * 2);
    g.fillStyle = 'rgba(0,0,0,.28)';
    g.fill();

    var grad = g.createRadialGradient(cx - 6, cy - 7, 2, cx, cy, r);
    if (color === BLACK) { grad.addColorStop(0, '#6b7280'); grad.addColorStop(1, '#0b1020'); }
    else { grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#b9c2d6'); }
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.fillStyle = grad;
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = color === BLACK ? 'rgba(255,255,255,.18)' : 'rgba(20,25,40,.35)';
    g.stroke();
  }

  function draw() {
    var g = app.ctx;
    if (!g) return;

    g.fillStyle = '#0a0f1f';
    g.fillRect(0, 0, W, H);

    /* 棋盘面板 */
    roundRect(g, PAD - CELL / 2, PAD - CELL / 2, (N - 1) * CELL + CELL, (N - 1) * CELL + CELL, 10);
    g.fillStyle = '#d8b072';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#8a5a2b';
    g.stroke();

    /* 网格 */
    g.strokeStyle = 'rgba(70, 45, 15, .8)';
    g.lineWidth = 1.1;
    for (var i = 0; i < N; i++) {
      g.beginPath(); g.moveTo(gx(i), gy(0)); g.lineTo(gx(i), gy(N - 1)); g.stroke();
      g.beginPath(); g.moveTo(gx(0), gy(i)); g.lineTo(gx(N - 1), gy(i)); g.stroke();
    }

    /* 星位 */
    var stars = [[2, 2], [6, 2], [2, 6], [6, 6], [4, 4]];
    g.fillStyle = 'rgba(60, 38, 12, .9)';
    for (i = 0; i < stars.length; i++) {
      g.beginPath();
      g.arc(gx(stars[i][0]), gy(stars[i][1]), 3.2, 0, Math.PI * 2);
      g.fill();
    }

    /* 棋子 */
    for (var y = 0; y < N; y++) {
      for (var x = 0; x < N; x++) if (board[y][x]) drawStone(g, x, y, board[y][x]);
    }

    /* 最后一手 */
    if (lastMove) {
      g.beginPath();
      g.arc(gx(lastMove[0]), gy(lastMove[1]), 5, 0, Math.PI * 2);
      g.strokeStyle = '#ef4444';
      g.lineWidth = 2.4;
      g.stroke();
    }

    /* 劫争禁着点 */
    if (ko) {
      g.strokeStyle = 'rgba(239, 68, 68, .9)';
      g.lineWidth = 2;
      var kx = gx(ko[0]), ky = gy(ko[1]);
      g.beginPath(); g.moveTo(kx - 7, ky - 7); g.lineTo(kx + 7, ky + 7); g.stroke();
      g.beginPath(); g.moveTo(kx + 7, ky - 7); g.lineTo(kx - 7, ky + 7); g.stroke();
    }

    /* 提子数 */
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 15px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillStyle = '#e8ecff';
    g.fillText('黑 提 ' + blackCap, 62, PASS.y + PASS.h / 2);
    g.fillText('白 提 ' + whiteCap, W - 62, PASS.y + PASS.h / 2);

    /* 弃权按钮 */
    var active = app.isRunning() && !over && turn === BLACK;
    roundRect(g, PASS.x, PASS.y, PASS.w, PASS.h, 12);
    g.fillStyle = active ? '#6366f1' : 'rgba(99, 102, 241, .32)';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = active ? '#22d3ee' : 'rgba(255,255,255,.2)';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '700 17px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    g.fillText('弃 权 (PASS)', PASS.x + PASS.w / 2, PASS.y + PASS.h / 2);
  }

  /* ---------------- 输入 ---------------- */
  function nearest(x, y) {
    var c = Math.round((x - PAD) / CELL), r = Math.round((y - PAD) / CELL);
    if (c < 0 || c >= N || r < 0 || r >= N) return null;
    var dx = x - gx(c), dy = y - gy(r);
    if (dx * dx + dy * dy > 19 * 19) return null;
    return [c, r];
  }

  app.onPointer(function (p) {
    if (p.type !== 'down') return;
    if (p.x >= PASS.x && p.x <= PASS.x + PASS.w && p.y >= PASS.y && p.y <= PASS.y + PASS.h) {
      playerPass();
      return;
    }
    var pt = nearest(p.x, p.y);
    if (!pt) return;
    playerClick(pt[0], pt[1]);
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key;
    if (k === 'p' || k === 'P') playerPass();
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
