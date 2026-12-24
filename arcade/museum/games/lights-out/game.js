/* ============================================================
   关灯 lights-out · DOM 网格类
   5x5 灯阵 · 点击翻转自己与上下左右邻灯
   由「已解（全灭）状态反向点击」生成，因此必定有解 · 全灭即通关
   ============================================================ */
(function () {
  'use strict';

  var N = 5, TOTAL = N * N;

  var app = MG.mount({
    id: 'lights-out',
    title: '关灯',
    emoji: '💡',
    canvas: false,
    help: [
      '点击一盏灯会翻转它自己与上下左右相邻的灯',
      '目标：把所有灯都熄灭',
      '方向键移动光标，<kbd>空格</kbd> / <kbd>回车</kbd> 翻转',
      '步数越少得分越高，可随时点「重开」换一局'
    ]
  });

  /* ---------------- 相邻格 ---------------- */
  var NB = [];
  for (var bi = 0; bi < TOTAL; bi++) {
    var list = [bi];
    var br = (bi / N) | 0, bc = bi % N;
    if (br > 0) list.push(bi - N);
    if (br < N - 1) list.push(bi + N);
    if (bc > 0) list.push(bi - 1);
    if (bc < N - 1) list.push(bi + 1);
    NB.push(list);
  }

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'glo';
  var board = document.createElement('div');
  board.className = 'glo-board';
  wrap.appendChild(board);
  var tip = document.createElement('div');
  tip.className = 'glo-tip';
  tip.textContent = '点亮着的灯 = 还没关掉';
  wrap.appendChild(tip);
  app.stage.appendChild(wrap);

  var cells = [], i;
  for (i = 0; i < TOTAL; i++) {
    var cell = document.createElement('div');
    cell.className = 'glo-cell';
    cell.setAttribute('data-i', String(i));
    board.appendChild(cell);
    cells.push(cell);
  }

  /* ---------------- 状态 ---------------- */
  var on, moves, over, cursor, kb;

  function flip(idx) {
    var list = NB[idx];
    for (var k = 0; k < list.length; k++) on[list[k]] = !on[list[k]];
  }

  function litCount() {
    var n = 0;
    for (var k = 0; k < TOTAL; k++) if (on[k]) n++;
    return n;
  }

  /* 从全灭（已解）出发随机点若干下：得到的状态一定可以点回全灭 */
  function generate() {
    for (var attempt = 0; attempt < 10; attempt++) {
      for (var k = 0; k < TOTAL; k++) on[k] = false;
      var order = app.shuffle(seq(TOTAL));
      var hits = app.randInt(4, 9);
      for (k = 0; k < hits; k++) flip(order[k]);
      if (litCount() > 0) return;
    }
  }

  function seq(n) {
    var a = [];
    for (var k = 0; k < n; k++) a.push(k);
    return a;
  }

  function reset() {
    on = new Array(TOTAL).fill(false);
    moves = 0;
    over = false;
    cursor = 12;
    kb = false;
    generate();
    app.setScore(500);
    app.setStatus('进行中');
    updateHUD();
    render();
  }

  function updateHUD() {
    app.setHUD('步数 ' + moves + ' · 亮灯 ' + litCount());
  }

  function render() {
    for (var k = 0; k < TOTAL; k++) {
      var el = cells[k];
      var cls = 'glo-cell' + (on[k] ? ' on' : '') + ((kb && !over && k === cursor) ? ' cur' : '');
      if (el.className !== cls) el.className = cls;
    }
  }

  /* ---------------- 一步 ---------------- */
  function toggle(idx) {
    if (!app.isRunning() || over || idx < 0) return;
    flip(idx);
    moves++;
    app.setScore(Math.max(0, 500 - moves * 5));
    app.Sfx.pop();
    updateHUD();
    render();
    if (litCount() === 0) {
      over = true;
      var score = Math.max(0, 500 - moves * 5);
      app.setScore(score);
      app.win('全部熄灭！用了 ' + moves + ' 步，得分 ' + score, '🎉 关灯成功');
    }
  }

  /* ---------------- 输入 ---------------- */
  function bindTap(el, fn) {
    if (window.PointerEvent) {
      el.addEventListener('pointerdown', function (e) {
        if (e.button === undefined || e.button === 0) fn(e);
      });
    } else {
      el.addEventListener('click', fn);
    }
  }

  bindTap(board, function (e) {
    var tg = e.target;
    if (!tg || !tg.closest) return;
    var el = tg.closest('.glo-cell');
    if (!el) return;
    var idx = parseInt(el.getAttribute('data-i'), 10);
    if (isNaN(idx)) return;
    toggle(idx);
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    var k = e.key;
    var r = (cursor / N) | 0, c = cursor % N, moved = true;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') c = Math.max(0, c - 1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') c = Math.min(N - 1, c + 1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') r = Math.max(0, r - 1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') r = Math.min(N - 1, r + 1);
    else if (k === ' ' || k === 'Enter' || e.code === 'Space') { kb = true; toggle(cursor); return; }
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

  app.setStep(function () { /* 回合制：无需逐帧更新 */ });

  reset();
  app.render();
})();
