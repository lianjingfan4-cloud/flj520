/* ============================================================
   打地鼠 whack-a-mole · Canvas 实时类
   3×3 洞，地鼠随机冒头并自动缩回（漏掉不扣分），限时 30 秒，
   敲中 +10，结束显示总分与命中率。
   输入：鼠标 / 触摸点击洞口，或数字键 1-9 对应九个洞。
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 480, COLS = 3, ROWS = 3, CELL = W / COLS;
  var LIMIT = 30, TOP = 34;

  var app = MG.mount({
    id: 'whack-a-mole',
    title: '打地鼠',
    emoji: '🔨',
    canvas: { width: W, height: H },
    help: [
      '地鼠会从 9 个洞里随机冒头，限时 <b>30 秒</b>',
      '敲中 <b>+10</b> 分；地鼠会自己缩回去，漏掉<b>不扣分</b>',
      '鼠标 / 触摸直接点洞口，也可按数字键 <kbd>1</kbd>~<kbd>9</kbd> 对应九个洞',
      '结束后显示总分与命中率，越快越准分越高'
    ]
  });

  var slots, hits, spawns, score, left, spawnT, floaters, elapsed, over;

  function reset() {
    slots = [];
    for (var i = 0; i < 9; i++) slots.push({ up: false, t: 0 });
    hits = 0;
    spawns = 0;
    score = 0;
    left = LIMIT;
    spawnT = 0.45;
    floaters = [];
    elapsed = 0;
    over = false;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('命中 0/0 · 命中率 0%');
    draw();
  }

  function accuracy() { return spawns ? Math.round(hits / spawns * 100) : 0; }

  function syncHUD() {
    app.setHUD('命中 ' + hits + '/' + spawns + ' · 命中率 ' + accuracy() + '%');
  }

  function update(dt) {
    if (over) return;
    elapsed += dt;
    left -= dt;
    if (left <= 0) { left = 0; return finish(); }

    var i;
    for (i = 0; i < 9; i++) {
      if (slots[i].up) {
        slots[i].t -= dt;
        if (slots[i].t <= 0) slots[i].up = false;   // 自己缩回，不扣分
      }
    }

    spawnT -= dt;
    if (spawnT <= 0) {
      var free = [], upCount = 0;
      for (i = 0; i < 9; i++) {
        if (slots[i].up) upCount++;
        else free.push(i);
      }
      var cap = elapsed > 12 ? 2 : 1;               // 12 秒后可能同时冒两只
      if (free.length && upCount < cap) {
        var k = free[app.randInt(0, free.length - 1)];
        slots[k].up = true;
        slots[k].t = Math.max(0.45, 1.15 - elapsed * 0.022);
        spawns++;
        syncHUD();
      }
      spawnT = Math.max(0.28, 0.72 - elapsed * 0.012);
    }

    for (i = floaters.length - 1; i >= 0; i--) {
      floaters[i].t -= dt;
      if (floaters[i].t <= 0) floaters.splice(i, 1);
    }
  }

  function finish() {
    over = true;
    syncHUD();
    app.gameOver('30 秒敲中 ' + hits + ' 只 · 命中率 ' + accuracy() + '% · 得分 ' + score, '⏰ 时间到！');
  }

  function whack(index) {
    if (!app.isRunning() || over) return;
    var s = slots[index];
    if (!s || !s.up) { app.Sfx.click(); return; }   // 空敲不扣分
    s.up = false;
    hits++;
    score += 10;
    app.setScore(score);
    app.Sfx.hit();
    floaters.push({ i: index, t: 0.6 });
    syncHUD();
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

  function holeCenter(i) {
    var col = i % COLS, row = Math.floor(i / COLS);
    return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 + 8 };
  }

  function drawMole(c, x, y) {
    c.fillStyle = '#8a6244';
    c.beginPath();
    c.arc(x - 26, y + 4, 10, 0, Math.PI * 2);
    c.arc(x + 26, y + 4, 10, 0, Math.PI * 2);
    c.fill();

    var g = c.createRadialGradient(x - 10, y - 22, 6, x, y - 6, 40);
    g.addColorStop(0, '#c79a70');
    g.addColorStop(1, '#7a5539');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 34, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#f2e0cb';
    c.beginPath();
    c.ellipse(x, y + 11, 20, 14, 0, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#1a1208';
    c.beginPath();
    c.arc(x - 12, y - 8, 4.6, 0, Math.PI * 2);
    c.arc(x + 12, y - 8, 4.6, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#e07a8a';
    c.beginPath();
    c.arc(x, y + 6, 5, 0, Math.PI * 2);
    c.fill();
  }

  function drawTimer(c) {
    var pad = 12, w = W - pad * 2, h = 16, y = 10;
    c.fillStyle = 'rgba(255,255,255,.10)';
    roundRect(c, pad, y, w, h, 8);
    c.fill();

    var r = Math.max(0, left / LIMIT);
    var grad = c.createLinearGradient(pad, 0, pad + w, 0);
    grad.addColorStop(0, r < 0.3 ? '#ef4444' : '#22d3ee');
    grad.addColorStop(1, r < 0.3 ? '#f59e0b' : '#6366f1');
    c.fillStyle = grad;
    roundRect(c, pad, y, Math.max(8, w * r), h, 8);
    c.fill();

    c.fillStyle = '#e8ecff';
    c.font = 'bold 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(left.toFixed(1) + 's', W / 2, y + h / 2 + 1);
    c.textBaseline = 'alphabetic';
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);

    for (var i = 0; i < 9; i++) {
      var p = holeCenter(i);
      c.fillStyle = '#050810';
      c.beginPath();
      c.ellipse(p.x, p.y + 30, 56, 26, 0, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(130,160,230,.22)';
      c.lineWidth = 3;
      c.stroke();
      if (slots[i].up) drawMole(c, p.x, p.y - 6);
    }

    for (var f = 0; f < floaters.length; f++) {
      var fl = floaters[f], fp = holeCenter(fl.i), k = 1 - fl.t / 0.6;
      c.globalAlpha = Math.max(0, fl.t / 0.6);
      c.fillStyle = '#fbbf24';
      c.font = 'bold 26px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('+10', fp.x, fp.y - 52 - k * 22);
      c.globalAlpha = 1;
    }

    drawTimer(c);
  }

  /* ---------------- 输入 ---------------- */
  app.onPointer(function (p) {
    if (p.type !== 'down' || p.y < TOP) return;
    var col = app.clamp(Math.floor(p.x / CELL), 0, COLS - 1);
    var row = app.clamp(Math.floor(p.y / CELL), 0, ROWS - 1);
    whack(row * COLS + col);
  });

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9) whack(n - 1);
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
