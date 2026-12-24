/* ============================================================
   扫雷 minesweeper · DOM 网格类
   9x9 / 10 雷 · 首点安全 · 右键或长按插旗 · 计时与剩余雷数 HUD
   ============================================================ */
(function () {
  'use strict';

  var N = 9, TOTAL = N * N, MINES = 10;

  var app = MG.mount({
    id: 'minesweeper',
    title: '扫雷',
    emoji: '🚩',
    canvas: false,
    help: [
      '左键 / 点击翻开格子，数字表示相邻 8 格的雷数',
      '右键插旗；触屏可长按格子插旗，或先开「插旗模式」再点',
      '第一次点击保证安全，翻开全部非雷格即通关',
      '键盘：方向键移动光标，<kbd>空格</kbd> 翻开，<kbd>F</kbd> 插旗'
    ]
  });

  /* ---------------- 状态 ---------------- */
  var mine, open, flag, num, NB, cells;
  var placed, over, opened, boom, cursor, kb, flagMode;
  var lastSec, pendingTimer, downIdx, downPt, longFired;

  /* ---------------- 预计算邻居 ---------------- */
  NB = [];
  for (var bi = 0; bi < TOTAL; bi++) {
    var list = [], br = (bi / N) | 0, bc = bi % N, dr, dc;
    for (dr = -1; dr <= 1; dr++) for (dc = -1; dc <= 1; dc++) {
      if (dr || dc) {
        var nr = br + dr, nc = bc + dc;
        if (nr >= 0 && nc >= 0 && nr < N && nc < N) list.push(nr * N + nc);
      }
    }
    NB.push(list);
  }

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'gms';
  var bar = document.createElement('div');
  bar.className = 'gms-bar';
  var flagBtn = document.createElement('button');
  flagBtn.type = 'button';
  flagBtn.className = 'gms-toggle';
  var tip = document.createElement('span');
  tip.className = 'gms-tip';
  tip.textContent = '右键 / 长按 = 插旗';
  bar.appendChild(flagBtn);
  bar.appendChild(tip);
  wrap.appendChild(bar);
  var board = document.createElement('div');
  board.className = 'gms-board';
  wrap.appendChild(board);
  app.stage.appendChild(wrap);

  cells = [];
  for (var ci = 0; ci < TOTAL; ci++) {
    var cell = document.createElement('div');
    cell.className = 'gms-cell';
    cell.setAttribute('data-i', String(ci));
    board.appendChild(cell);
    cells.push(cell);
  }

  /* 指针优先绑定，避免触摸时点击被外壳吞掉 */
  function bindTap(el, fn) {
    el.addEventListener(window.PointerEvent ? 'pointerdown' : 'click', function (e) {
      if (e.button === undefined || e.button === 0) fn(e);
    });
  }

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    mine = new Array(TOTAL).fill(false);
    open = new Array(TOTAL).fill(false);
    flag = new Array(TOTAL).fill(false);
    num = new Array(TOTAL).fill(0);
    placed = false; over = false; opened = 0; boom = -1;
    cursor = 40; kb = false; flagMode = false; lastSec = -1;
    downIdx = -1; downPt = null; longFired = false;
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
    flagBtn.textContent = '🚩 插旗模式：关';
    flagBtn.classList.remove('on');
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
    render();
  }

  function updateHUD() {
    var n = 0, i;
    for (i = 0; i < TOTAL; i++) if (flag[i]) n++;
    lastSec = Math.floor(app.time());
    app.setHUD('⏱ ' + lastSec + 's · 🚩 剩余 ' + (MINES - n));
  }

  function placeMines(safe) {
    var bad = {}, i, k;
    bad[safe] = 1;
    for (k = 0; k < NB[safe].length; k++) bad[NB[safe][k]] = 1;
    var pool = [];
    for (i = 0; i < TOTAL; i++) if (!bad[i]) pool.push(i);
    if (pool.length < MINES) {
      pool = [];
      for (i = 0; i < TOTAL; i++) if (i !== safe) pool.push(i);
    }
    pool = app.shuffle(pool);
    for (i = 0; i < MINES; i++) mine[pool[i]] = true;
    for (i = 0; i < TOTAL; i++) {
      var c = 0;
      if (!mine[i]) for (k = 0; k < NB[i].length; k++) if (mine[NB[i][k]]) c++;
      num[i] = mine[i] ? -1 : c;
    }
  }

  function reveal(i) {
    if (over || i < 0 || open[i] || flag[i]) return;
    if (!placed) { placed = true; placeMines(i); }
    if (mine[i]) { boom = i; return lose(); }

    var stack = [i], gained = 0, guard = 0;
    while (stack.length && guard++ < TOTAL * 24) {
      var k = stack.pop();
      if (open[k] || flag[k]) continue;
      open[k] = true;
      gained++;
      if (num[k] === 0) {
        for (var q = 0; q < NB[k].length; q++) {
          var j = NB[k][q];
          if (!open[j] && !flag[j] && !mine[j]) stack.push(j);
        }
      }
    }
    opened += gained;
    app.setScore(opened * 10);
    app.Sfx.pop();
    render();
    if (opened >= TOTAL - MINES) win();
  }

  function toggleFlag(i) {
    if (over || i < 0 || open[i]) return;
    flag[i] = !flag[i];
    app.Sfx.click();
    updateHUD();
    render();
  }

  function lose() {
    over = true;
    for (var i = 0; i < TOTAL; i++) if (mine[i]) open[i] = true;
    render();
    app.setScore(opened * 10);
    app.Sfx.hit();
    app.gameOver('踩到地雷！用时 ' + Math.floor(app.time()) + ' 秒，得分 ' + opened * 10, '💥 游戏结束');
  }

  function win() {
    over = true;
    var sec = Math.floor(app.time());
    var total = opened * 10 + Math.max(0, 600 - sec * 5);
    app.setScore(total);
    render();
    app.win('全部排除！用时 ' + sec + ' 秒，得分 ' + total, '🎉 扫雷成功');
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    for (var i = 0; i < TOTAL; i++) {
      var el = cells[i], cls = 'gms-cell', txt = '';
      if (open[i]) {
        cls += ' open';
        if (mine[i]) { txt = '💣'; cls += ' mine'; }
        else if (num[i] > 0) { txt = String(num[i]); cls += ' n' + num[i]; }
      } else if (flag[i]) {
        txt = (over && !mine[i]) ? '❌' : '🚩';
        cls += ' flag';
      }
      if (i === boom) { cls += ' boom'; txt = '💥'; }
      if (kb && !over && i === cursor) cls += ' cur';
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== txt) el.textContent = txt;
    }
  }

  /* ---------------- 指针输入 ---------------- */
  function idxFrom(e) {
    var t = e.target;
    if (!t || !t.closest) return -1;
    var el = t.closest('.gms-cell');
    if (!el) return -1;
    var i = parseInt(el.getAttribute('data-i'), 10);
    return isNaN(i) ? -1 : i;
  }
  function ptOf(e) { return { x: e.clientX || 0, y: e.clientY || 0 }; }
  function isTouch(e) {
    return e.pointerType === 'touch' || e.pointerType === 'pen' || e.type === 'touchstart';
  }
  function clearTimer() {
    if (pendingTimer) { clearTimeout(pendingTimer); pendingTimer = null; }
  }

  function onDown(e) {
    if (!app.isRunning() || over) return;
    var i = idxFrom(e);
    if (i < 0) return;
    if (e.button === 2) { e.preventDefault(); toggleFlag(i); return; }
    if (e.button !== undefined && e.button !== 0) return;
    downIdx = i;
    downPt = ptOf(e);
    longFired = false;
    clearTimer();
    if (flagMode) { longFired = true; toggleFlag(i); return; }
    if (isTouch(e)) {
      pendingTimer = setTimeout(function () {
        pendingTimer = null;
        if (downIdx === i && app.isRunning() && !over) { longFired = true; toggleFlag(i); }
      }, 380);
    }
  }

  function onMove(e) {
    if (downIdx < 0 || !downPt) return;
    var p = ptOf(e);
    if (Math.abs(p.x - downPt.x) > 16 || Math.abs(p.y - downPt.y) > 16) {
      clearTimer();
      downIdx = -1;
      longFired = false;
    }
  }

  function onUp() {
    clearTimer();
    var i = downIdx;
    downIdx = -1;
    downPt = null;
    if (i < 0 || longFired) { longFired = false; return; }
    if (app.isRunning() && !over) reveal(i);
  }

  if (window.PointerEvent) {
    board.addEventListener('pointerdown', onDown);
    board.addEventListener('pointermove', onMove);
    board.addEventListener('pointerup', onUp);
    board.addEventListener('pointercancel', onUp);
  } else {
    board.addEventListener('mousedown', onDown);
    board.addEventListener('mousemove', onMove);
    board.addEventListener('mouseup', onUp);
    board.addEventListener('touchstart', onDown, { passive: false });
    board.addEventListener('touchmove', onMove, { passive: false });
    board.addEventListener('touchend', onUp);
  }
  board.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  bindTap(flagBtn, function () {
    if (!app.isRunning()) return;
    flagMode = !flagMode;
    flagBtn.textContent = '🚩 插旗模式：' + (flagMode ? '开' : '关');
    flagBtn.classList.toggle('on', flagMode);
    app.Sfx.click();
  });

  /* ---------------- 键盘输入 ---------------- */
  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key, r = (cursor / N) | 0, c = cursor % N, moved = true;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') c = Math.max(0, c - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') c = Math.min(N - 1, c + 1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') r = Math.max(0, r - 1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') r = Math.min(N - 1, r + 1);
    else if (k === ' ' || k === 'Enter' || e.code === 'Space') { kb = true; reveal(cursor); return; }
    else if (k === 'f' || k === 'F') { kb = true; toggleFlag(cursor); return; }
    else moved = false;

    if (moved) {
      kb = true;
      cursor = r * N + c;
      render();
    }
  });

  /* ---------------- 生命周期 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () {
    if (app.isRunning() && !over && Math.floor(app.time()) !== lastSec) updateHUD();
  });

  reset();
  app.render();
})();
