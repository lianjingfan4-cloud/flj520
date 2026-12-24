/* ============================================================
   汉诺塔 hanoi · Canvas 三柱 + 点击选盘
   3/4/5/6 个盘子可选，全部移到最右柱即通关
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 392;
  var PEG_TOP = 52, BASE_Y = 286, DISK_H = 24;
  var MAX_W = 144, MIN_W = 46;
  var PEG_X = [90, 240, 390];
  var FONT = '"Segoe UI Emoji","Apple Color Emoji",system-ui,sans-serif';

  var COLORS = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#3b82f6', '#a78bfa'];
  var COUNTS = [3, 4, 5, 6];

  var BTN_W = 80, BTN_H = 40, BTN_GAP = 12, BTN_Y = 330;
  var BTN_X0 = Math.floor((W - (BTN_W * COUNTS.length + BTN_GAP * (COUNTS.length - 1))) / 2);

  var app = MG.mount({
    id: 'hanoi',
    title: '汉诺塔',
    emoji: '🗼',
    canvas: { width: W, height: H },
    help: [
      '点柱子拿起最上面的盘子，再点另一根柱子放下',
      '键盘：<kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 选择柱子，<kbd>←</kbd><kbd>→</kbd> + <kbd>空格</kbd> 也可以',
      '<b>大盘不能压小盘</b>，一次只能移动一个盘子',
      '把所有盘子移到最右边的柱子即通关；最少步数为 2ⁿ-1'
    ]
  });

  var diskCount = 4;
  var pegs = [[], [], []];
  var sel = -1, moves = 0, score = 0, cursor = 0;

  function diskWidth(d, n) {
    if (n <= 1) return (MAX_W + MIN_W) / 2;
    return MIN_W + d * (MAX_W - MIN_W) / (n - 1); // d=0 是最小的盘子
  }

  function optimal() { return Math.pow(2, diskCount) - 1; }

  function reset() {
    pegs = [[], [], []];
    for (var i = diskCount - 1; i >= 0; i--) pegs[0].push(i); // 0 = 最小盘，位于最上层
    sel = -1;
    moves = 0;
    cursor = 0;
    syncScore();
    app.setStatus('进行中');
    syncHUD();
    draw();
  }

  function syncScore() {
    var extra = Math.max(0, moves - optimal());
    score = Math.max(0, optimal() * 20 - extra * 2);
    app.setScore(score);
  }

  function syncHUD() {
    app.setHUD('盘子 ' + diskCount + ' · 步数 ' + moves + ' / 最少 ' + optimal());
  }

  function clickPeg(p) {
    if (!app.isRunning()) return;
    cursor = p;
    if (sel < 0) {
      if (!pegs[p].length) { app.Sfx.hit(); app.toast('这根柱子是空的'); return; }
      sel = p;
      app.Sfx.click();
      return;
    }
    if (sel === p) { sel = -1; app.Sfx.click(); return; }

    var disk = pegs[sel][pegs[sel].length - 1];
    var top = pegs[p].length ? pegs[p][pegs[p].length - 1] : 99;
    if (top < disk) {
      app.Sfx.hit();
      app.toast('大盘不能压小盘');
      return;
    }
    pegs[sel].pop();
    pegs[p].push(disk);
    moves++;
    sel = -1;
    app.Sfx.pop();
    syncScore();
    syncHUD();
    if (pegs[2].length === diskCount) {
      app.setHUD('完成！步数 ' + moves + ' / 最少 ' + optimal());
      app.win('全部盘子移到了最右柱！用了 ' + moves + ' 步（最少 ' + optimal() + '），得分 ' + score);
    }
  }

  function setCount(n) {
    if (app.phase() === 'over') return;
    diskCount = n;
    reset();
    app.toast('已切换为 ' + n + ' 个盘子');
    app.Sfx.coin();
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

  function text(str, x, y, size, color) {
    var c = app.ctx;
    c.fillStyle = color;
    c.font = '700 ' + size + 'px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(str, x, y);
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);

    // 柱子
    for (var p = 0; p < 3; p++) {
      var rodActive = (p === sel) || (sel < 0 && p === cursor);
      c.fillStyle = rodActive ? 'rgba(99,102,241,.55)' : 'rgba(255,255,255,.16)';
      roundRect(c, PEG_X[p] - 5, PEG_TOP, 10, BASE_Y - PEG_TOP, 5);
      c.fill();
    }

    // 底座
    c.fillStyle = 'rgba(255,255,255,.10)';
    roundRect(c, 24, BASE_Y, W - 48, 12, 6);
    c.fill();

    // 盘子
    for (p = 0; p < 3; p++) {
      var stack = pegs[p];
      for (var i = 0; i < stack.length; i++) {
        var d = stack[i];
        var w = diskWidth(d, diskCount);
        var x = PEG_X[p] - w / 2;
        var y = BASE_Y - (i + 1) * DISK_H;
        var isTop = (i === stack.length - 1);
        if (p === sel && isTop) y -= 12;
        c.fillStyle = COLORS[d % COLORS.length];
        roundRect(c, x, y + 2, w, DISK_H - 4, (DISK_H - 4) / 2);
        c.fill();
        if (p === sel && isTop) {
          c.strokeStyle = '#fde047';
          c.lineWidth = 2.5;
          roundRect(c, x, y + 2, w, DISK_H - 4, (DISK_H - 4) / 2);
          c.stroke();
        }
      }
    }

    // 柱子序号 + 提示
    for (p = 0; p < 3; p++) {
      text(String(p + 1), PEG_X[p], BASE_Y + 24, 14, sel === p ? '#fde047' : '#9aa6cc');
    }
    if (sel >= 0) text('已拿起：第 ' + (sel + 1) + ' 根柱子顶部的盘子', W / 2, 24, 14, '#fde047');
    else text('点击柱子拿起顶部盘子，再点另一根柱子放下', W / 2, 24, 14, '#9aa6cc');

    // 盘子数量选择
    text('盘子数量', W / 2, BTN_Y - 16, 13, '#9aa6cc');
    for (var k = 0; k < COUNTS.length; k++) {
      var bx = BTN_X0 + k * (BTN_W + BTN_GAP);
      var on = COUNTS[k] === diskCount;
      c.fillStyle = on ? 'rgba(99,102,241,.45)' : 'rgba(255,255,255,.06)';
      roundRect(c, bx, BTN_Y, BTN_W, BTN_H, 10);
      c.fill();
      c.strokeStyle = on ? '#818cf8' : 'rgba(255,255,255,.15)';
      c.lineWidth = on ? 2 : 1;
      roundRect(c, bx, BTN_Y, BTN_W, BTN_H, 10);
      c.stroke();
      text(COUNTS[k] + ' 个', bx + BTN_W / 2, BTN_Y + BTN_H / 2 + 1, 14, on ? '#ffffff' : '#c7cff0');
    }
  }

  /* ---------------- 输入 ---------------- */
  function pegHit(x, y) {
    if (y < PEG_TOP - 12 || y > BASE_Y + 32) return -1;
    for (var p = 0; p < 3; p++) {
      if (x >= PEG_X[p] - 72 && x <= PEG_X[p] + 72) return p;
    }
    return -1;
  }

  function countHit(x, y) {
    if (y < BTN_Y || y > BTN_Y + BTN_H) return -1;
    for (var k = 0; k < COUNTS.length; k++) {
      var bx = BTN_X0 + k * (BTN_W + BTN_GAP);
      if (x >= bx && x <= bx + BTN_W) return COUNTS[k];
    }
    return -1;
  }

  app.onPointer(function (p) {
    if (p.type !== 'down') return;
    var n = countHit(p.x, p.y);
    if (n > 0) { setCount(n); return; }
    var peg = pegHit(p.x, p.y);
    if (peg >= 0) clickPeg(peg);
  });

  app.onKey(function (e) {
    var k = e.key;
    if (k === '1' || k === '2') {
      if (app.isRunning()) clickPeg(parseInt(k, 10) - 1);
      return;
    }
    if (k >= '3' && k <= '6' && k.length === 1) {
      if (app.isRunning() && k === '3') { clickPeg(2); return; }
      if (app.phase() !== 'over') setCount(parseInt(k, 10));
      return;
    }
    if (!app.isRunning()) return;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') { cursor = (cursor + 2) % 3; app.Sfx.click(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') { cursor = (cursor + 1) % 3; app.Sfx.click(); }
    else if (k === ' ' || k === 'Enter') clickPeg(cursor);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () {
    if (app.isRunning()) draw();
  });

  reset();
  app.render();
})();
