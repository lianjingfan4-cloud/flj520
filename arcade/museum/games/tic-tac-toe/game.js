/* ============================================================
   井字棋 tic-tac-toe · DOM 网格类
   玩家执 X 先手；电脑用完整 minimax（带 α-β 剪枝，最多 9 层，
   节点数极少，瞬间完成）——因此电脑必不败。
   AI 的落子用 setStep 里的计时器驱动，不依赖浏览器定时器，暂停即停。
   ============================================================ */
(function () {
  'use strict';

  var HUMAN = 'X', AI = 'O';
  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];
  var THINK = 0.42; // 电脑“思考”时长（秒）

  var app = MG.mount({
    id: 'tic-tac-toe',
    title: '井字棋',
    emoji: '⭕',
    canvas: false,
    help: [
      '你执 <b>X</b> 先手，电脑执 <b>O</b>',
      '点击 / 触摸格子落子；键盘 <kbd>1</kbd>~<kbd>9</kbd> 也可落子（左上 → 右下）',
      '横、竖、斜先连成三子者获胜；九格下满仍无连线则平局',
      '电脑使用完整 minimax，几乎不会输——能逼平它就算赢'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'ttt';
  var board = document.createElement('div');
  board.className = 'ttt-board';
  var hint = document.createElement('div');
  hint.className = 'ttt-hint';
  hint.textContent = '三子连线即胜 · 键盘 1-9 对应左上到右下';
  wrap.appendChild(board);
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  var cells = [];
  for (var i = 0; i < 9; i++) {
    var el = document.createElement('div');
    el.className = 'ttt-cell';
    el.dataset.idx = String(i);
    board.appendChild(el);
    cells.push(el);
    (function (idx) {
      el.addEventListener('click', function () { play(idx); });
    })(i);
  }

  /* ---------- 状态 ---------- */
  var grid, turn, done, aiTimer, wins, winLine;

  function reset(fresh) {
    if (fresh) wins = 0;
    grid = ['', '', '', '', '', '', '', '', ''];
    turn = HUMAN;
    done = false;
    aiTimer = 0;
    winLine = null;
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
  function winnerOf(b) {
    for (var i = 0; i < LINES.length; i++) {
      var L = LINES[i];
      if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return { p: b[L[0]], line: L };
    }
    return null;
  }

  function freeCells(b) {
    var out = [];
    for (var i = 0; i < 9; i++) if (!b[i]) out.push(i);
    return out;
  }

  /* 完整 minimax + α-β 剪枝：评分考虑层数，越早取胜越好 */
  function minimax(b, player, depth, alpha, beta) {
    var w = winnerOf(b);
    if (w) return w.p === AI ? 10 - depth : depth - 10;
    var free = freeCells(b);
    if (!free.length) return 0; // 平局

    var i, idx, v, best;
    if (player === AI) {
      best = -Infinity;
      for (i = 0; i < free.length; i++) {
        idx = free[i]; b[idx] = AI;
        v = minimax(b, HUMAN, depth + 1, alpha, beta);
        b[idx] = '';
        if (v > best) best = v;
        if (best > alpha) alpha = best;
        if (alpha >= beta) break;
      }
      return best;
    }
    best = Infinity;
    for (i = 0; i < free.length; i++) {
      idx = free[i]; b[idx] = HUMAN;
      v = minimax(b, AI, depth + 1, alpha, beta);
      b[idx] = '';
      if (v < best) best = v;
      if (best < beta) beta = best;
      if (alpha >= beta) break;
    }
    return best;
  }

  function bestMove(b) {
    var best = -Infinity, pick = [];
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = AI;
      var v = minimax(b, HUMAN, 1, -Infinity, Infinity);
      b[i] = '';
      if (v > best) { best = v; pick = [i]; }
      else if (v === best) pick.push(i);
    }
    return pick.length ? app.choice(pick) : -1;
  }

  /* ---------- 落子 ---------- */
  function play(idx) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    if (idx < 0 || idx > 8 || grid[idx]) return;
    grid[idx] = HUMAN;
    app.Sfx.click();
    paint();
    if (settle()) return;
    turn = AI;
    aiTimer = THINK;
    updateHUD();
  }

  function aiPlay() {
    if (done || turn !== AI) return;
    var idx = bestMove(grid);
    if (idx < 0) return;
    grid[idx] = AI;
    app.Sfx.pop();
    paint();
    if (settle()) return;
    turn = HUMAN;
    updateHUD();
  }

  /* 返回 true 表示本局已结束 */
  function settle() {
    var w = winnerOf(grid);
    if (w) {
      done = true;
      aiTimer = 0;
      winLine = w.line;
      paint();
      if (w.p === HUMAN) {
        wins++;
        app.setScore(wins);
        app.win('你连成了三子！累计胜场 ' + wins + ' 🎉');
      } else {
        app.gameOver('电脑连成三子，这局它赢了。', '电脑获胜');
      }
      updateHUD();
      return true;
    }
    if (!freeCells(grid).length) {
      done = true;
      aiTimer = 0;
      app.gameOver('九格下满，双方都没能连成三子——平局。', '平局');
      updateHUD();
      return true;
    }
    return false;
  }

  /* ---------- 绘制 ---------- */
  function paint() {
    for (var i = 0; i < 9; i++) {
      var v = grid[i];
      var el = cells[i];
      el.textContent = v || '';
      var cls = 'ttt-cell';
      if (v === HUMAN) cls += ' x';
      else if (v === AI) cls += ' o';
      if (winLine && winLine.indexOf(i) >= 0) cls += ' win';
      el.className = cls;
    }
  }

  function update(dt) {
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiPlay(); }
    }
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (!app.isRunning() || done) return;
    var k = e.key;
    if (k && k.length === 1 && k >= '1' && k <= '9') play(parseInt(k, 10) - 1);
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
