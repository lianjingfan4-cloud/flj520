/* ============================================================
   四子棋 connect-four · DOM 网格类
   7 列 × 6 行，落子受重力；横 / 竖 / 斜四连获胜。
   电脑 AI：能连四就连四 → 否则堵对手的四 → 否则随机。
   AI 落子由 setStep 内的计时器驱动（不依赖浏览器定时器），暂停可停。
   ============================================================ */
(function () {
  'use strict';

  var COLS = 7, ROWS = 6, N = COLS * ROWS;
  var HUMAN = 1, AI = 2;
  var THINK = 0.5;                 // 电脑思考时长（秒）
  var CENTER = [3, 2, 4, 1, 5, 0, 6]; // 平手时优先中间列
  var DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];

  var app = MG.mount({
    id: 'connect-four',
    title: '四子棋',
    emoji: '🔴',
    canvas: false,
    help: [
      '你执 <b>红</b>先手，电脑执 <b>黄</b>',
      '点击（触摸）某一列即可落子，棋子会掉到该列最底部',
      '键盘 <kbd>←</kbd><kbd>→</kbd> 选列，<kbd>空格</kbd> 落子',
      '横、竖、斜任意方向先连成 <b>四子</b>者获胜；棋盘填满仍未连成则平局'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'cf';
  var ind = document.createElement('div');
  ind.className = 'cf-ind';
  var boardEl = document.createElement('div');
  boardEl.className = 'cf-board';
  var hint = document.createElement('div');
  hint.className = 'cf-hint';
  hint.textContent = '点击列落子 · 空格键落下所选列';
  wrap.appendChild(ind);
  wrap.appendChild(boardEl);
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  var inds = [], cells = [];
  for (var i = 0; i < COLS; i++) {
    var d = document.createElement('i');
    d.textContent = '▼';
    ind.appendChild(d);
    inds.push(d);
  }
  for (var r = 0; r < ROWS; r++) {
    for (var c = 0; c < COLS; c++) {
      var cell = document.createElement('div');
      cell.className = 'cf-cell';
      var disc = document.createElement('div');
      disc.className = 'cf-disc';
      cell.appendChild(disc);
      boardEl.appendChild(cell);
      cells.push(cell);
      (function (col) {
        cell.addEventListener('click', function () { humanDrop(col); });
      })(c);
    }
  }

  /* ---------- 状态 ---------- */
  var board, turn, done, aiTimer, wins, sel, winCells;

  function reset(fresh) {
    if (fresh) wins = 0;
    board = [];
    for (var i = 0; i < N; i++) board.push(0);
    turn = HUMAN;
    done = false;
    aiTimer = 0;
    sel = 3;
    winCells = null;
    app.setScore(wins);
    paint();
    updateHUD();
  }

  function updateHUD() {
    var s = '胜场 ' + wins;
    if (!done) s += turn === HUMAN ? ' · 轮到你' : ' · 电脑思考中…';
    app.setHUD(s);
  }

  /* ---------- 规则 ---------- */
  function dropRow(col) {
    for (var r = ROWS - 1; r >= 0; r--) if (!board[r * COLS + col]) return r;
    return -1;
  }

  function lineAt(r, c) {
    var p = board[r * COLS + c];
    if (!p) return null;
    for (var d = 0; d < DIRS.length; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      var run = [[r, c]], rr, cc;
      rr = r + dr; cc = c + dc;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr * COLS + cc] === p) {
        run.push([rr, cc]); rr += dr; cc += dc;
      }
      rr = r - dr; cc = c - dc;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr * COLS + cc] === p) {
        run.unshift([rr, cc]); rr -= dr; cc -= dc;
      }
      if (run.length >= 4) return run;
    }
    return null;
  }

  /* 假设 p 落在 col，是否会立刻连成四子 */
  function wouldWin(col, p) {
    var r = dropRow(col);
    if (r < 0) return false;
    board[r * COLS + col] = p;
    var ok = !!lineAt(r, col);
    board[r * COLS + col] = 0;
    return ok;
  }

  function full() {
    for (var c = 0; c < COLS; c++) if (!board[c]) return false;
    return true;
  }

  /* ---------- AI ---------- */
  function aiPick() {
    var i, c;
    var valid = [];
    for (i = 0; i < CENTER.length; i++) {
      c = CENTER[i];
      if (board[c] === 0) valid.push(c);
    }
    if (!valid.length) return -1;
    for (i = 0; i < valid.length; i++) if (wouldWin(valid[i], AI)) return valid[i];    // 1. 自己连四
    for (i = 0; i < valid.length; i++) if (wouldWin(valid[i], HUMAN)) return valid[i]; // 2. 堵对手
    return app.choice(valid);                                                          // 3. 随机
  }

  /* ---------- 落子 ---------- */
  function place(col, p) {
    var r = dropRow(col);
    if (r < 0) return null;
    board[r * COLS + col] = p;
    return r;
  }

  function humanDrop(col) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    if (col < 0 || col >= COLS) return;
    if (dropRow(col) < 0) { app.Sfx.hit(); app.toast('这一列已经满了'); return; }
    sel = col;
    var r = place(col, HUMAN);
    app.Sfx.pop();
    if (settle(r, col)) return;
    turn = AI;
    aiTimer = THINK;
    paint();
    updateHUD();
  }

  function aiDrop() {
    if (done || turn !== AI) return;
    var col = aiPick();
    if (col < 0) { settleDraw(); return; }
    var r = place(col, AI);
    sel = col;
    app.Sfx.click();
    if (settle(r, col)) return;
    turn = HUMAN;
    paint();
    updateHUD();
  }

  function settle(r, c) {
    var run = lineAt(r, c);
    if (run) {
      done = true;
      aiTimer = 0;
      winCells = run;
      paint();
      var who = board[r * COLS + c];
      if (who === HUMAN) {
        wins++;
        app.setScore(wins);
        app.win('四子连线，你赢了！累计胜场 ' + wins + ' 🎉');
      } else {
        app.gameOver('电脑连成了四子，这局它赢了。', '电脑获胜');
      }
      updateHUD();
      return true;
    }
    if (full()) { settleDraw(); return true; }
    return false;
  }

  function settleDraw() {
    done = true;
    aiTimer = 0;
    paint();
    app.gameOver('棋盘已满，谁都没能连成四子——平局。', '平局');
    updateHUD();
  }

  /* ---------- 绘制 ---------- */
  function paint() {
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var i = r * COLS + c;
        var v = board[i];
        var cls = 'cf-cell';
        if (v === HUMAN) cls += ' p1';
        else if (v === AI) cls += ' p2';
        if (!done && turn === HUMAN && v === 0 && dropRow(c) === r) cls += ' sel';
        if (winCells) {
          for (var k = 0; k < winCells.length; k++) {
            if (winCells[k][0] === r && winCells[k][1] === c) { cls += ' win'; break; }
          }
        }
        cells[i].className = cls;
      }
    }
    for (var m = 0; m < COLS; m++) inds[m].className = (m === sel && !done) ? 'on' : '';
  }

  function update(dt) {
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiDrop(); }
    }
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    if (e.key === 'ArrowLeft') { sel = (sel + COLS - 1) % COLS; app.Sfx.beep(360, 0.04, 'square', 0.04); paint(); }
    else if (e.key === 'ArrowRight') { sel = (sel + 1) % COLS; app.Sfx.beep(360, 0.04, 'square', 0.04); paint(); }
    else if (e.key === ' ' || e.key === 'Spacebar' || e.code === 'Space' || e.key === 'Enter') humanDrop(sel);
  });

  /* ---------- 生命周期 ---------- */
  app.on('start', function () { reset(true); });
  app.on('restart', function () { reset(false); });

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset(true);
  app.render();
})();
