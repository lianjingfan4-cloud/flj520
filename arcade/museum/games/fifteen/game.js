/* ============================================================
   数字华容道 fifteen · DOM 网格类
   4x4 滑块 · 从已解状态随机合法移动打乱（必定可解）· 点击相邻块滑动
   ============================================================ */
(function () {
  'use strict';

  var N = 4, TOTAL = 16, WALK = 240;

  var app = MG.mount({
    id: 'fifteen',
    title: '数字华容道',
    emoji: '🔀',
    canvas: false,
    help: [
      '点击与空格相邻的数字块，块会滑进空格',
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>：空格朝该方向移动',
      '把数字块还原成从左到右、从上到下 1-15 即通关',
      '步数越少得分越高'
    ]
  });

  /* ---------------- DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'g15';
  var board = document.createElement('div');
  board.className = 'g15-board';
  wrap.appendChild(board);
  var tip = document.createElement('div');
  tip.className = 'g15-tip';
  tip.textContent = '目标：1 → 15 依次排好';
  wrap.appendChild(tip);
  app.stage.appendChild(wrap);

  var cells = [], i;
  for (i = 0; i < TOTAL; i++) {
    var cell = document.createElement('div');
    cell.className = 'g15-cell';
    cell.setAttribute('data-s', String(i));
    board.appendChild(cell);
    cells.push(cell);
  }

  /* ---------------- 状态 ---------------- */
  var t, blank, moves, over;

  function neighbor(s, d) {
    var r = (s / N) | 0, c = s % N;
    if (d === 0) return r > 0 ? s - N : -1;
    if (d === 2) return r < N - 1 ? s + N : -1;
    if (d === 3) return c > 0 ? s - 1 : -1;
    return c < N - 1 ? s + 1 : -1;
  }

  function solved() {
    for (var k = 0; k < TOTAL; k++) if (t[k] !== (k + 1) % TOTAL) return false;
    return true;
  }

  function slide(slot) {
    t[blank] = t[slot];
    t[slot] = 0;
    blank = slot;
  }

  /* 从已解状态随机走 WALK 步 → 一定可解，且几乎不可能是已解 */
  function scramble() {
    for (var attempt = 0; attempt < 8; attempt++) {
      t = [];
      for (var k = 0; k < TOTAL; k++) t.push((k + 1) % TOTAL);
      blank = TOTAL - 1;
      var prev = -1, guard = 0;
      while (guard++ < WALK) {
        var opts = [], d;
        for (d = 0; d < 4; d++) {
          var nb = neighbor(blank, d);
          if (nb >= 0 && nb !== prev) opts.push(nb);
        }
        if (!opts.length) {
          for (d = 0; d < 4; d++) {
            var nb2 = neighbor(blank, d);
            if (nb2 >= 0) opts.push(nb2);
          }
        }
        if (!opts.length) break;
        var pick = opts[Math.floor(Math.random() * opts.length)];
        prev = blank;
        slide(pick);
      }
      if (!solved()) return;
    }
  }

  function reset() {
    scramble();
    moves = 0;
    over = false;
    app.setScore(800);
    app.setStatus('进行中');
    updateHUD();
    render();
  }

  function updateHUD() {
    app.setHUD('步数 ' + moves);
  }

  function render() {
    for (var k = 0; k < TOTAL; k++) {
      var v = t[k];
      var el = cells[k];
      var cls = 'g15-cell';
      if (!v) cls += ' blank';
      else if (v === k + 1) cls += ' ok';
      var txt = v ? String(v) : '';
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== txt) el.textContent = txt;
    }
  }

  /* ---------------- 走一步 ---------------- */
  function step(slot) {
    if (!app.isRunning() || over) return;
    if (slot < 0 || slot >= TOTAL || t[slot] === 0) return;
    var r = (slot / N) | 0, c = slot % N;
    var br = (blank / N) | 0, bc = blank % N;
    if (Math.abs(r - br) + Math.abs(c - bc) !== 1) return; // 必须与空格相邻

    slide(slot);
    moves++;
    app.setScore(Math.max(0, 800 - moves * 4));
    updateHUD();
    app.Sfx.pop();
    render();

    if (solved()) {
      over = true;
      var score = Math.max(0, 800 - moves * 4);
      app.setScore(score);
      app.win('还原完成！共 ' + moves + ' 步，得分 ' + score, '🎉 拼好了');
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
    var el = tg.closest('.g15-cell');
    if (!el) return;
    var s = parseInt(el.getAttribute('data-s'), 10);
    if (isNaN(s)) return;
    step(s);
  });

  app.onKey(function (e) {
    var k = e.key, d = -1;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') d = 0;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') d = 1;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') d = 2;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') d = 3;
    if (d < 0) return;
    step(neighbor(blank, d));
  });

  /* ---------------- 生命周期 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () { /* 回合制：无需逐帧更新 */ });

  reset();
  app.render();
})();
