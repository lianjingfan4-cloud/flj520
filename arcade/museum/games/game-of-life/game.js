/* ============================================================
   生命游戏 game-of-life · Canvas 元胞自动机（康威规则 + 环形边界）
   世代推进完全由 setStep 的 dt 累加器控制，暂停即停止
   ============================================================ */
(function () {
  'use strict';

  var W = 640, H = 384;
  var TICK = 0.12;                 // 每 0.12 秒演化一代
  var GOAL_GEN = 100;              // 种群延续 100 代即通关
  var SIZES = [
    { c: 20, r: 12 },
    { c: 32, r: 19 },
    { c: 40, r: 24 },              // 默认 40 × 24
    { c: 50, r: 32 }
  ];
  var DEFAULT_SIZE = 2;

  var app = MG.mount({
    id: 'game-of-life',
    title: '生命游戏',
    emoji: '🧬',
    canvas: { width: W, height: H },
    help: [
      '点击（触摸）格子切换细胞死活，也可以先「随机填充」',
      '康威规则：活细胞邻居 2~3 个存活，死细胞邻居正好 3 个则新生',
      '运行中每 0.12 秒自动演化一代，用工具栏「暂停/继续」控制',
      '「单步」手动推进一代，「尺寸」切换网格大小',
      '让种群延续 <b>' + GOAL_GEN + '</b> 代即通关；全部死亡则结束'
    ]
  });

  var grid, age, cols, rows, cell, ox, oy, gen, alive, peak, acc, sizeIdx, over;

  /* ---------------- 构建 DOM 控制条 ---------------- */
  app.stage.classList.add('gol-stage');

  var bar = document.createElement('div');
  bar.className = 'gol-bar';
  var legend = document.createElement('div');
  legend.className = 'gol-legend';
  legend.textContent = '点击格子 = 切换细胞';

  var btnRandom = addBtn('🎲 随机填充', function () {
    if (over) return;
    randomFill();
    app.Sfx.pop();
  });
  var btnClear = addBtn('🧹 清空', function () {
    if (over) return;
    clearAll();
    app.Sfx.click();
  });
  var btnStep = addBtn('⏭ 单步', function () { manualStep(); });
  var btnSize = addBtn('🔍 尺寸', function () {
    if (over) return;
    sizeIdx = (sizeIdx + 1) % SIZES.length;
    applySize();
    randomFill();
    app.Sfx.click();
  });

  app.stage.appendChild(bar);
  app.stage.appendChild(legend);

  function addBtn(label, fn) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'gol-btn';
    b.textContent = label;
    b.addEventListener('click', fn);
    bar.appendChild(b);
    return b;
  }

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    sizeIdx = DEFAULT_SIZE;
    gen = 0;
    peak = 0;
    acc = 0;
    over = false;
    applySize();
    randomFill();
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function applySize() {
    var s = SIZES[sizeIdx];
    cols = s.c;
    rows = s.r;
    cell = Math.min(Math.floor(W / cols), Math.floor(H / rows));
    ox = Math.floor((W - cols * cell) / 2);
    oy = Math.floor((H - rows * cell) / 2);
    grid = new Uint8Array(cols * rows);
    age = new Uint8Array(cols * rows);
    btnSize.textContent = '🔍 ' + cols + '×' + rows;
    legend.textContent = '点击格子 = 切换细胞 · 网格 ' + cols + ' × ' + rows;
  }

  function randomFill() {
    for (var i = 0; i < grid.length; i++) {
      grid[i] = Math.random() < 0.3 ? 1 : 0;
      age[i] = 0;
    }
    countAlive();
    updateHUD();
  }

  function clearAll() {
    grid.fill(0);
    age.fill(0);
    countAlive();
    updateHUD();
  }

  function countAlive() {
    var n = 0;
    for (var i = 0; i < grid.length; i++) if (grid[i]) n++;
    alive = n;
    if (n > peak) {
      peak = n;
      app.setScore(peak);
    }
    return n;
  }

  function neighbours(x, y) {
    var n = 0;
    for (var dy = -1; dy <= 1; dy++) {
      for (var dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        var nx = (x + dx + cols) % cols;
        var ny = (y + dy + rows) % rows;
        if (grid[ny * cols + nx]) n++;
      }
    }
    return n;
  }

  function advance() {
    var next = new Uint8Array(cols * rows);
    var nextAge = new Uint8Array(cols * rows);
    var before = alive;
    var y, x, i, n, live;
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        i = y * cols + x;
        live = grid[i];
        n = neighbours(x, y);
        if ((live && (n === 2 || n === 3)) || (!live && n === 3)) {
          next[i] = 1;
          nextAge[i] = live ? Math.min(255, age[i] + 1) : 0;
        }
      }
    }
    grid = next;
    age = nextAge;
    gen++;
    countAlive();
    updateHUD();

    if (alive === 0 && before > 0) {
      over = true;
      app.gameOver('种群在 ' + gen + ' 代后全部死亡（峰值 ' + peak + ' 个细胞）');
      return;
    }
    if (gen >= GOAL_GEN) {
      over = true;
      app.win('种群延续了 ' + GOAL_GEN + ' 代！峰值 ' + peak + ' 个细胞');
    }
  }

  function manualStep() {
    if (over || !grid) return;
    if (!app.isRunning() && app.phase() !== 'paused') return;
    advance();
    app.Sfx.beep(660, 0.05, 'square', 0.04);
    app.render();
  }

  function updateHUD() {
    app.setHUD('世代 ' + gen + ' · 存活 ' + alive + ' · 峰值 ' + peak);
  }

  function toggleCell(x, y) {
    if (over || !app.isRunning()) return;
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    var i = y * cols + x;
    grid[i] = grid[i] ? 0 : 1;
    age[i] = 0;
    countAlive();
    updateHUD();
    app.Sfx.click();
  }

  function update(dt) {
    if (over) return;
    acc += dt;
    var guard = 0;
    while (acc >= TICK && !over && guard++ < 6) {
      acc -= TICK;
      advance();
    }
  }

  /* ---------------- 绘制 ---------------- */
  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#060a16';
    c.fillRect(0, 0, W, H);

    // 棋盘底纹
    c.fillStyle = 'rgba(255,255,255,.02)';
    c.fillRect(ox, oy, cols * cell, rows * cell);

    var y, x, i, t, col;
    for (y = 0; y < rows; y++) {
      for (x = 0; x < cols; x++) {
        i = y * cols + x;
        if (!grid[i]) continue;
        t = Math.min(1, age[i] / 14);
        col = 'rgb(' + Math.round(34 + t * 65) + ',' + Math.round(211 - t * 113) + ',' + Math.round(238 - t * 31) + ')';
        c.fillStyle = col;
        c.fillRect(ox + x * cell + 0.5, oy + y * cell + 0.5, cell - 1, cell - 1);
      }
    }

    // 网格线（格子足够大时才画）
    if (cell >= 10) {
      c.strokeStyle = 'rgba(255,255,255,.05)';
      c.lineWidth = 1;
      c.beginPath();
      for (x = 1; x < cols; x++) { c.moveTo(ox + x * cell, oy); c.lineTo(ox + x * cell, oy + rows * cell); }
      for (y = 1; y < rows; y++) { c.moveTo(ox, oy + y * cell); c.lineTo(ox + cols * cell, oy + y * cell); }
      c.stroke();
    }

    c.strokeStyle = 'rgba(255,255,255,.14)';
    c.strokeRect(ox + 0.5, oy + 0.5, cols * cell - 1, rows * cell - 1);
  }

  /* ---------------- 输入 ---------------- */
  app.onPointer(function (p) {
    if (p.type !== 'down') return;
    var x = Math.floor((p.x - ox) / cell);
    var y = Math.floor((p.y - oy) / cell);
    toggleCell(x, y);
  });

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = e.key;
    if (k === ' ' || k === 'Enter') {
      manualStep();
    } else if (k === 'c' || k === 'C') {
      clearAll();
      app.Sfx.click();
    } else if (k === 'r' || k === 'R') {
      randomFill();
      app.Sfx.pop();
    }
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
