/* ============================================================
   简化国际象棋 chess-simple · Canvas 棋盘（回合制 + 启发式 AI）
   ------------------------------------------------------------
   规则（刻意简化，正确性优先）：
   - 8x8 棋盘；每方：王 后 车 象 马 各一 + 4 个兵
   - 无王车易位、无吃过路兵；兵到底线自动升后
   - 不判定将军/将死：吃掉对方的王即获胜
   - AI：枚举全部合法走法，2 层（自己所得 - 对手最佳反击）启发式
   ============================================================ */
(function () {
  'use strict';

  var N = 8, CELL = 56, W = N * CELL, H = N * CELL;

  var app = MG.mount({
    id: 'chess-simple',
    title: '简化国际象棋',
    emoji: '♞',
    canvas: { width: W, height: H },
    help: [
      '点击（触摸）选中自己的棋子，再点目标格移动',
      '键盘：<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> 移动光标，<kbd>Enter</kbd>/<kbd>空格</kbd> 确认，<kbd>Esc</kbd> 取消',
      '每方只有 王 后 车 象 马 各一 + 4 个兵；兵到底线自动升后',
      '没有王车易位 / 吃过路兵；<b>吃掉对方的王即获胜</b>（不判定将军与将死）',
      '吃子得分：兵 10、马/象 30、车 50、后 90'
    ]
  });
  app.canvas.classList.add('gchess-canvas');

  var GLYPH = {
    w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
    b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }
  };
  var VALUE = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 100 };
  var START_ROW = { w: 6, b: 1 };   // 兵的起始行
  var PROMO_ROW = { w: 0, b: 7 };   // 升变行
  var PDIR = { w: -1, b: 1 };       // 兵的前进方向（白向上走）

  var board, sel, legal, turn, over, score, aiTimer, lastMove, cursor;

  /* ---------------- 基础工具 ---------------- */
  function inside(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }

  function emptyBoard() {
    var b = [];
    for (var r = 0; r < N; r++) {
      var row = [];
      for (var c = 0; c < N; c++) row.push(null);
      b.push(row);
    }
    return b;
  }

  /* 布局（旋转 180° 对称）：两方后排都在 2..6 列，兵在各自半场，
     且没有任何「第一条线就能吃王 / 白送大子」的直线 —— 保证开局公平。 */
  function initialBoard() {
    var b = emptyBoard(), i;
    var WORDER = ['R', 'N', 'B', 'Q', 'K'];   // 白方（下方，第 7 行）
    var BORDER = ['K', 'Q', 'B', 'N', 'R'];   // 黑方（上方，第 0 行）
    for (i = 0; i < 5; i++) {
      b[7][2 + i] = { t: WORDER[i], s: 'w' };
      b[0][2 + i] = { t: BORDER[i], s: 'b' };
    }
    for (i = 1; i <= 4; i++) b[6][i] = { t: 'P', s: 'w' };
    for (i = 3; i <= 6; i++) b[1][i] = { t: 'P', s: 'b' };
    return b;
  }

  function cloneBoard(b) {
    var o = [], r, c, p, row;
    for (r = 0; r < N; r++) {
      row = [];
      for (c = 0; c < N; c++) { p = b[r][c]; row.push(p ? { t: p.t, s: p.s } : null); }
      o.push(row);
    }
    return o;
  }

  function mk(fr, fc, tr, tc) { return { fr: fr, fc: fc, tr: tr, tc: tc }; }

  /* ---------------- 走法生成 ---------------- */
  function pieceMoves(b, r, c, out) {
    var p = b[r][c];
    if (!p) return;
    var s = p.s, i, nr, nc, rr, cc, dirs;

    if (p.t === 'P') {
      var f = PDIR[s];
      nr = r + f;
      if (inside(nr, c) && !b[nr][c]) {
        out.push(mk(r, c, nr, c));
        if (r === START_ROW[s] && inside(r + 2 * f, c) && !b[r + 2 * f][c]) out.push(mk(r, c, r + 2 * f, c));
      }
      for (i = -1; i <= 1; i += 2) {
        nc = c + i; nr = r + f;
        if (inside(nr, nc) && b[nr][nc] && b[nr][nc].s !== s) out.push(mk(r, c, nr, nc));
      }
      return;
    }

    if (p.t === 'N') {
      var J = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (i = 0; i < J.length; i++) {
        nr = r + J[i][0]; nc = c + J[i][1];
        if (inside(nr, nc) && (!b[nr][nc] || b[nr][nc].s !== s)) out.push(mk(r, c, nr, nc));
      }
      return;
    }

    if (p.t === 'K') {
      for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          nr = r + dr; nc = c + dc;
          if (inside(nr, nc) && (!b[nr][nc] || b[nr][nc].s !== s)) out.push(mk(r, c, nr, nc));
        }
      }
      return;
    }

    if (p.t === 'B') dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    else if (p.t === 'R') dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    else dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1], [-1, 0], [1, 0], [0, -1], [0, 1]];

    for (i = 0; i < dirs.length; i++) {
      rr = r + dirs[i][0]; cc = c + dirs[i][1];
      while (inside(rr, cc)) {
        if (b[rr][cc]) {
          if (b[rr][cc].s !== s) out.push(mk(r, c, rr, cc));
          break;
        }
        out.push(mk(r, c, rr, cc));
        rr += dirs[i][0]; cc += dirs[i][1];
      }
    }
  }

  function allMoves(b, side) {
    var out = [], r, c;
    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        if (b[r][c] && b[r][c].s === side) pieceMoves(b, r, c, out);
      }
    }
    return out;
  }

  function applyMove(b, m) {
    var p = b[m.fr][m.fc], cap = b[m.tr][m.tc];
    b[m.tr][m.tc] = p;
    b[m.fr][m.fc] = null;
    if (p.t === 'P' && m.tr === PROMO_ROW[p.s]) p.t = 'Q';   // 简化：兵升后
    return cap;
  }

  function findMove(fr, fc, tr, tc) {
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      if (m.fr === fr && m.fc === fc && m.tr === tr && m.tc === tc) return m;
    }
    return null;
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    board = initialBoard();
    sel = null;
    legal = [];
    turn = 'w';
    over = false;
    score = 0;
    aiTimer = 0;
    lastMove = null;
    cursor = { r: 6, c: 4 };
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function updateHUD() {
    if (over) { app.setHUD('对局结束'); return; }
    app.setHUD(turn === 'w' ? '轮到你走（白）' : '黑方思考中…');
  }

  function finish(msg, isWin) {
    if (over) return;
    over = true;
    updateHUD();
    if (isWin) app.win(msg);
    else app.gameOver(msg);
  }

  /* ---------------- 玩家 ---------------- */
  function select(r, c) {
    sel = { r: r, c: c };
    legal = [];
    pieceMoves(board, r, c, legal);
    app.Sfx.click();
  }

  function clickSquare(r, c) {
    if (!app.isRunning() || over || turn !== 'w') return;
    var p = board[r][c];
    if (p && p.s === 'w') {
      if (sel && sel.r === r && sel.c === c) { sel = null; legal = []; }
      else select(r, c);
      return;
    }
    if (sel) {
      var m = findMove(sel.r, sel.c, r, c);
      if (m) { playerMove(m); return; }
      sel = null;
      legal = [];
    }
  }

  function playerMove(m) {
    var cap = applyMove(board, m);
    lastMove = m;
    sel = null;
    legal = [];
    app.Sfx.click();

    if (cap) {
      score += VALUE[cap.t] * 10;
      app.setScore(score);
      app.Sfx.hit();
      if (cap.t === 'K') { finish('你吃掉了黑王，获胜！', true); return; }
    }
    turn = 'b';
    aiTimer = 0.45;
    updateHUD();
  }

  /* ---------------- AI（2 层启发式，规模有界） ---------------- */
  function aiMove() {
    if (over || !app.isRunning()) return;

    var moves = allMoves(board, 'b');
    if (!moves.length) { finish('黑方无子可动，你获胜！', true); return; }

    var best = null, bestScore = -Infinity, i, j, m, nb, cap, gain, reply, v, rm, rc;

    for (i = 0; i < moves.length; i++) {
      m = moves[i];
      nb = cloneBoard(board);
      cap = applyMove(nb, m);
      gain = cap ? VALUE[cap.t] : 0;

      /* 对手最佳反击（只看吃子价值） */
      reply = 0;
      rm = allMoves(nb, 'w');
      for (j = 0; j < rm.length; j++) {
        rc = nb[rm[j].tr][rm[j].tc];
        if (rc && rc.s === 'b') { v = VALUE[rc.t]; if (v > reply) reply = v; }
      }

      var sc = gain * 10 - reply * 9 + Math.random() * 0.9;
      if (sc > bestScore) { bestScore = sc; best = m; }
    }

    if (!best) { finish('黑方无子可动，你获胜！', true); return; }

    var cap2 = applyMove(board, best);
    lastMove = best;
    if (cap2) {
      app.Sfx.hit();
      score = Math.max(0, score - VALUE[cap2.t] * 10);
      app.setScore(score);
      if (cap2.t === 'K') { finish('你的王被吃掉了，本局告负。', false); return; }
    }

    turn = 'w';
    updateHUD();
    if (!allMoves(board, 'w').length) finish('你无子可动（简化的将死判定），本局告负。', false);
  }

  function update(dt) {
    if (over || turn !== 'b') return;
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiMove(); }
    }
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

  function draw() {
    var g = app.ctx;
    if (!g) return;
    var r, c, LIGHT = '#eadfc6', DARK = '#b58863';

    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        g.fillStyle = ((r + c) % 2 === 0) ? LIGHT : DARK;
        g.fillRect(c * CELL, r * CELL, CELL, CELL);
      }
    }

    /* 上一步痕迹 */
    if (lastMove) {
      g.fillStyle = 'rgba(250, 204, 21, .38)';
      g.fillRect(lastMove.fc * CELL, lastMove.fr * CELL, CELL, CELL);
      g.fillRect(lastMove.tc * CELL, lastMove.tr * CELL, CELL, CELL);
    }

    /* 可走点 */
    g.fillStyle = 'rgba(16, 185, 129, .55)';
    for (var i = 0; i < legal.length; i++) {
      var m = legal[i];
      g.beginPath();
      g.arc(m.tc * CELL + CELL / 2, m.tr * CELL + CELL / 2, board[m.tr][m.tc] ? 20 : 7, 0, Math.PI * 2);
      g.fill();
    }

    /* 选中框 */
    if (sel) {
      g.strokeStyle = '#22d3ee';
      g.lineWidth = 4;
      g.strokeRect(sel.c * CELL + 3, sel.r * CELL + 3, CELL - 6, CELL - 6);
    }

    /* 棋子 */
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '42px "Segoe UI Symbol", "Apple Symbols", serif';
    for (r = 0; r < N; r++) {
      for (c = 0; c < N; c++) {
        var p = board[r][c];
        if (!p) continue;
        var x = c * CELL + CELL / 2, y = r * CELL + CELL / 2;
        g.lineWidth = 2;
        if (p.s === 'w') {
          g.fillStyle = '#fbf8ef';
          g.strokeStyle = 'rgba(30, 25, 15, .85)';
        } else {
          g.fillStyle = '#1f2430';
          g.strokeStyle = 'rgba(255, 255, 255, .75)';
        }
        g.fillText(GLYPH[p.s][p.t], x, y + 1);
        g.strokeText(GLYPH[p.s][p.t], x, y + 1);
      }
    }

    /* 键盘光标 */
    g.strokeStyle = 'rgba(99, 102, 241, .95)';
    g.lineWidth = 3;
    roundRect(g, cursor.c * CELL + 2, cursor.r * CELL + 2, CELL - 4, CELL - 4, 7);
    g.stroke();
  }

  /* ---------------- 输入 ---------------- */
  app.onPointer(function (p) {
    if (p.type !== 'down') return;
    var c = Math.floor(p.x / CELL), r = Math.floor(p.y / CELL);
    if (!inside(r, c)) return;
    cursor = { r: r, c: c };
    clickSquare(r, c);
    draw();
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key, moved = false;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') { cursor.r = Math.max(0, cursor.r - 1); moved = true; }
    else if (k === 'ArrowDown' || k === 's' || k === 'S') { cursor.r = Math.min(N - 1, cursor.r + 1); moved = true; }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { cursor.c = Math.max(0, cursor.c - 1); moved = true; }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { cursor.c = Math.min(N - 1, cursor.c + 1); moved = true; }
    else if (k === 'Enter' || k === ' ' || k === 'Spacebar') { clickSquare(cursor.r, cursor.c); draw(); return; }
    else if (k === 'Escape') { sel = null; legal = []; draw(); return; }
    if (moved) draw();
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
