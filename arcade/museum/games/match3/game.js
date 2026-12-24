/* ============================================================
   消消乐 match3 · DOM 8x8 网格
   点击/拖动交换相邻宝石，三连及以上消除，掉落补位可连锁
   限步（25 步）结束，达到目标分即通关
   ============================================================ */
(function () {
  'use strict';

  var N = 8;
  var MAX_MOVES = 25;
  var TARGET = 1500;

  var TYPES = [
    { e: '💎', c: 'rgba(59,130,246,.40)' },
    { e: '🔥', c: 'rgba(239,68,68,.40)' },
    { e: '🍀', c: 'rgba(34,197,94,.40)' },
    { e: '⭐', c: 'rgba(245,158,11,.40)' },
    { e: '🍇', c: 'rgba(168,85,247,.40)' },
    { e: '🌸', c: 'rgba(236,72,153,.40)' }
  ];

  var app = MG.mount({
    id: 'match3',
    title: '消消乐',
    emoji: '💎',
    canvas: false,
    help: [
      '点击一块宝石，再点相邻的一块即可交换；也可以直接拖动',
      '三个及以上同色连成一线就会消除，上方宝石掉落补位可触发<b>连锁</b>',
      '键盘：方向键移动光标，<kbd>空格</kbd> / <kbd>回车</kbd> 选中与交换',
      '共 <b>' + MAX_MOVES + '</b> 步，达到 <b>' + TARGET + '</b> 分即通关，连锁越多分越高'
    ]
  });

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'm3-wrap';
  var board = document.createElement('div');
  board.className = 'm3-board';
  wrap.appendChild(board);
  var hint = document.createElement('div');
  hint.className = 'm3-hint';
  hint.textContent = '点击 / 拖动交换相邻宝石，三连消除';
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  var cells = [];
  for (var i = 0; i < N * N; i++) {
    var d = document.createElement('div');
    d.className = 'm3-cell';
    board.appendChild(d);
    cells.push(d);
  }

  /* ---------------- 状态 ---------------- */
  var grid = [];
  var score = 0, moves = MAX_MOVES;
  var selected = null, cursor = { r: 0, c: 0 };

  function syncHUD() {
    app.setHUD('剩余步数 ' + Math.max(0, moves) + ' · 目标 ' + TARGET);
  }

  /* ---------------- 逻辑 ---------------- */
  function findMatches() {
    var hit = [], any = false, r, c, k, run;
    for (r = 0; r < N; r++) {
      var row = [];
      for (c = 0; c < N; c++) row.push(false);
      hit.push(row);
    }
    for (r = 0; r < N; r++) {
      run = 1;
      for (c = 1; c <= N; c++) {
        if (c < N && grid[r][c] >= 0 && grid[r][c] === grid[r][c - 1]) run++;
        else {
          if (run >= 3) { for (k = c - run; k < c; k++) hit[r][k] = true; any = true; }
          run = 1;
        }
      }
    }
    for (c = 0; c < N; c++) {
      run = 1;
      for (r = 1; r <= N; r++) {
        if (r < N && grid[r][c] >= 0 && grid[r][c] === grid[r - 1][c]) run++;
        else {
          if (run >= 3) { for (k = r - run; k < r; k++) hit[k][c] = true; any = true; }
          run = 1;
        }
      }
    }
    return any ? hit : null;
  }

  function collapse() {
    for (var c = 0; c < N; c++) {
      var write = N - 1;
      for (var r = N - 1; r >= 0; r--) {
        if (grid[r][c] >= 0) { grid[write][c] = grid[r][c]; write--; }
      }
      for (; write >= 0; write--) grid[write][c] = app.randInt(0, TYPES.length - 1);
    }
  }

  function resolve(scoring) {
    var combo = 0, gained = 0, guard = 0;
    var r, c, n, hit;
    while (guard++ < 60) {
      hit = findMatches();
      if (!hit) break;
      combo++;
      n = 0;
      for (r = 0; r < N; r++) {
        for (c = 0; c < N; c++) {
          if (hit[r][c]) { grid[r][c] = -1; n++; }
        }
      }
      if (scoring) {
        var g = n * 10 * Math.min(combo, 5);
        score += g;
        gained += g;
        app.setScore(score);
      }
      collapse();
      if (scoring) app.Sfx.beep(520 + combo * 90, 0.08, 'triangle', 0.05);
    }
    if (scoring && combo > 1) app.toast('连锁 x' + combo + '，+' + gained + ' 分');
  }

  function swapCells(r1, c1, r2, c2) {
    var t = grid[r1][c1];
    grid[r1][c1] = grid[r2][c2];
    grid[r2][c2] = t;
  }

  function hasMove() {
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (c + 1 < N) {
          swapCells(r, c, r, c + 1);
          var ok = !!findMatches();
          swapCells(r, c, r, c + 1);
          if (ok) return true;
        }
        if (r + 1 < N) {
          swapCells(r, c, r + 1, c);
          var ok2 = !!findMatches();
          swapCells(r, c, r + 1, c);
          if (ok2) return true;
        }
      }
    }
    return false;
  }

  function fillBoard() {
    var guard = 0;
    do {
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) grid[r][c] = app.randInt(0, TYPES.length - 1);
      resolve(false);
      guard++;
    } while (!hasMove() && guard < 60);
  }

  function reset() {
    grid = [];
    for (var r = 0; r < N; r++) {
      var row = [];
      for (var c = 0; c < N; c++) row.push(0);
      grid.push(row);
    }
    score = 0;
    moves = MAX_MOVES;
    selected = null;
    cursor = { r: 0, c: 0 };
    app.setScore(0);
    app.setStatus('进行中');
    fillBoard();
    syncHUD();
    render();
  }

  function render() {
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var v = grid[r][c];
        var t = TYPES[v] || null;
        var el = cells[r * N + c];
        el.textContent = t ? t.e : '';
        el.style.background = t ? t.c : 'rgba(127,127,127,.08)';
        var cls = 'm3-cell';
        if (selected && selected.r === r && selected.c === c) cls += ' sel';
        if (cursor.r === r && cursor.c === c) cls += ' cur';
        el.className = cls;
      }
    }
  }

  function finishCheck() {
    if (moves <= 0) {
      app.setHUD('步数用完 · 得分 ' + score);
      if (score >= TARGET) app.win('达成目标！得分 ' + score + '（目标 ' + TARGET + '）');
      else app.gameOver('步数用完，得分 ' + score + '，未达成 ' + TARGET + ' 分');
      return true;
    }
    if (!hasMove()) {
      fillBoard();
      render();
      app.toast('没有可消除的组合，已自动洗牌');
    }
    return false;
  }

  function attemptSwap(r1, c1, r2, c2) {
    if (!app.isRunning()) return;
    if (r2 < 0 || c2 < 0 || r2 >= N || c2 >= N) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    swapCells(r1, c1, r2, c2);
    if (!findMatches()) {
      swapCells(r1, c1, r2, c2); // 换回去
      app.Sfx.hit();
      app.toast('这样交换没有三连');
      render();
      return;
    }
    moves--;
    app.Sfx.pop();
    resolve(true);
    syncHUD();
    render();
    finishCheck();
  }

  function tap(r, c) {
    if (!app.isRunning()) return;
    cursor = { r: r, c: c };
    if (selected && selected.r === r && selected.c === c) {
      selected = null;
      app.Sfx.click();
      render();
      return;
    }
    if (!selected) {
      selected = { r: r, c: c };
      app.Sfx.click();
      render();
      return;
    }
    if (Math.abs(selected.r - r) + Math.abs(selected.c - c) === 1) {
      var s = selected;
      selected = null;
      render();
      attemptSwap(s.r, s.c, r, c);
      return;
    }
    selected = { r: r, c: c };
    app.Sfx.click();
    render();
  }

  /* ---------------- 输入 ---------------- */
  var down = null;

  function cellFrom(clientX, clientY) {
    var rect = board.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    var c = Math.floor((clientX - rect.left) / (rect.width / N));
    var r = Math.floor((clientY - rect.top) / (rect.height / N));
    if (r < 0 || c < 0 || r >= N || c >= N) return null;
    return { r: r, c: c };
  }

  function onDown(e) {
    if (!app.isRunning()) return;
    var cell = cellFrom(e.clientX, e.clientY);
    if (!cell) return;
    down = { r: cell.r, c: cell.c, x: e.clientX, y: e.clientY };
    try {
      if (board.setPointerCapture && e.pointerId != null) board.setPointerCapture(e.pointerId);
    } catch (err) { /* ignore */ }
  }

  function onUp(e) {
    var d = down;
    down = null;
    if (!d || !app.isRunning()) return;
    var dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 16) {
      var nr = d.r, nc = d.c;
      if (Math.abs(dx) > Math.abs(dy)) nc += dx > 0 ? 1 : -1;
      else nr += dy > 0 ? 1 : -1;
      if (nr >= 0 && nc >= 0 && nr < N && nc < N) {
        selected = null;
        cursor = { r: nr, c: nc };
        attemptSwap(d.r, d.c, nr, nc);
        render();
      }
      return;
    }
    tap(d.r, d.c);
  }

  if (window.PointerEvent) {
    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', function () { down = null; });
  } else {
    board.addEventListener('mousedown', onDown);
    board.addEventListener('mouseup', onUp);
    board.addEventListener('touchstart', function (e) { if (e.touches[0]) onDown(e.touches[0]); }, { passive: true });
    board.addEventListener('touchend', function (e) { if (e.changedTouches[0]) onUp(e.changedTouches[0]); });
  }

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = e.key, dr = 0, dc = 0;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') dr = -1;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') dr = 1;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') dc = -1;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') dc = 1;

    if (dr || dc) {
      cursor.r = app.clamp(cursor.r + dr, 0, N - 1);
      cursor.c = app.clamp(cursor.c + dc, 0, N - 1);
      render();
      return;
    }
    if (k === ' ' || k === 'Enter') tap(cursor.r, cursor.c);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function () { /* 回合制：状态变化时即时刷新 DOM */ });

  reset();
  app.render();
})();
