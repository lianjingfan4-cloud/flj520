/* ============================================================
   极速贪吃蛇 snake-variant · Canvas 实时类
   四周穿墙（无边界）/ 吃一个就明显加速 / 一口长两节 / 咬到自己结束
   ============================================================ */
(function () {
  'use strict';

  var COLS = 20, ROWS = 20, CELL = 24;
  var W = COLS * CELL, H = ROWS * CELL;
  var TICK0 = 0.15, TICK_MIN = 0.045, TICK_STEP = 0.009;

  var app = MG.mount({
    id: 'snake-variant',
    title: '极速贪吃蛇',
    emoji: '🪱',
    canvas: { width: W, height: H },
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 控制方向',
      '<b>四周穿墙</b>：从一边出去会从对面回来，没有边界',
      '每吃一个果实 <b>+10</b> 分、长 2 节，速度明显提升',
      '咬到自己的身体即结束；填满整块场地则通关',
      '触屏设备：在画面上滑动即可转向'
    ]
  });

  var snake, dir, nextDir, food, score, acc, tick, grow, alive, blink;

  function reset() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 };
    nextDir = { x: 1, y: 0 };
    score = 0;
    acc = 0;
    tick = TICK0;
    grow = 0;
    alive = true;
    blink = 0;
    placeFood();
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function speedLevel() {
    return Math.min(99, Math.round((TICK0 - tick) / TICK_STEP) + 1);
  }

  function updateHUD() {
    app.setHUD('长度 ' + snake.length + ' · 速度 ' + speedLevel());
  }

  function hitsBody(x, y) {
    var last = grow > 0 ? snake.length : snake.length - 1;
    for (var i = 0; i < last; i++) if (snake[i].x === x && snake[i].y === y) return true;
    return false;
  }

  function placeFood() {
    var free = [];
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var hit = false;
        for (var i = 0; i < snake.length; i++) {
          if (snake[i].x === x && snake[i].y === y) { hit = true; break; }
        }
        if (!hit) free.push({ x: x, y: y });
      }
    }
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    if (!food) {
      alive = false;
      app.win('你填满了整个场地！长度 ' + snake.length + '，得分 ' + score);
    }
  }

  function setDir(d) {
    if (!alive) return;
    if (d.x === -dir.x && d.y === -dir.y) return; // 禁止 180° 掉头
    nextDir = d;
  }

  function stepSnake() {
    dir = nextDir;
    var head = { x: (snake[0].x + dir.x + COLS) % COLS, y: (snake[0].y + dir.y + ROWS) % ROWS };
    if (hitsBody(head.x, head.y)) return die();

    snake.unshift(head);
    if (food && head.x === food.x && head.y === food.y) {
      score += 10;
      grow += 2;
      tick = Math.max(TICK_MIN, tick - TICK_STEP);
      app.setScore(score);
      app.Sfx.coin();
      placeFood();
    }
    if (grow > 0) grow--;
    else snake.pop();
    if (alive) updateHUD();
  }

  function die() {
    if (!alive) return;
    alive = false;
    updateHUD();
    app.gameOver('最终长度 ' + snake.length + '，速度 ' + speedLevel() + '，得分 ' + score);
  }

  function update(dt) {
    if (!alive) return;
    acc += dt;
    var guard = 0;
    while (acc >= tick && alive && guard++ < 10) {
      acc -= tick;
      stepSnake();
    }
    blink += dt;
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

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#0a0f1f';
    c.fillRect(0, 0, W, H);

    c.strokeStyle = 'rgba(255,255,255,.045)';
    c.lineWidth = 1;
    for (var i = 1; i < COLS; i++) {
      c.beginPath(); c.moveTo(i * CELL, 0); c.lineTo(i * CELL, H); c.stroke();
      c.beginPath(); c.moveTo(0, i * CELL); c.lineTo(W, i * CELL); c.stroke();
    }

    // 穿墙提示：虚线边框 + 四角箭头
    c.save();
    c.setLineDash([6, 6]);
    c.strokeStyle = 'rgba(34,211,238,.35)';
    c.lineWidth = 2;
    c.strokeRect(1, 1, W - 2, H - 2);
    c.restore();
    c.fillStyle = 'rgba(34,211,238,.45)';
    c.font = 'bold 13px system-ui, -apple-system, sans-serif';
    c.textAlign = 'center';
    c.fillText('↔', 13, H / 2 + 5);
    c.fillText('↔', W - 13, H / 2 + 5);
    c.fillText('↕', W / 2, 17);
    c.fillText('↕', W / 2, H - 8);

    if (food) {
      var pulse = 1 + Math.sin(blink * 6) * 0.1;
      c.fillStyle = '#f87171';
      c.beginPath();
      c.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.34 * pulse, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)';
      c.beginPath();
      c.arc(food.x * CELL + CELL * 0.38, food.y * CELL + CELL * 0.36, CELL * 0.07, 0, Math.PI * 2);
      c.fill();
    }

    for (var k = snake.length - 1; k >= 0; k--) {
      var s = snake[k];
      var t = k / Math.max(1, snake.length - 1);
      c.fillStyle = k === 0
        ? '#4ade80'
        : 'rgb(' + Math.round(34 + t * 40) + ',' + Math.round(210 - t * 110) + ',' + Math.round(130 - t * 50) + ')';
      roundRect(c, s.x * CELL + 2, s.y * CELL + 2, CELL - 4, CELL - 4, 6);
      c.fill();
    }

    if (snake.length) {
      var h = snake[0];
      c.fillStyle = '#0b1020';
      var ex = h.x * CELL + CELL / 2 + dir.x * 4;
      var ey = h.y * CELL + CELL / 2 + dir.y * 4;
      var ox = dir.x !== 0 ? 0 : 4, oy = dir.y !== 0 ? 0 : 4;
      c.beginPath(); c.arc(ex - ox, ey - oy, 2.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + ox, ey + oy, 2.2, 0, Math.PI * 2); c.fill();
    }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') setDir({ x: 0, y: -1 });
    else if (k === 'ArrowDown' || k === 's' || k === 'S') setDir({ x: 0, y: 1 });
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') setDir({ x: -1, y: 0 });
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') setDir({ x: 1, y: 0 });
  });

  var downAt = null;
  app.onPointer(function (p) {
    if (p.type === 'down') { downAt = { x: p.x, y: p.y }; return; }
    if (p.type === 'up' && downAt) {
      var dx = p.x - downAt.x, dy = p.y - downAt.y;
      downAt = null;
      if (Math.abs(dx) < 16 && Math.abs(dy) < 16) return;
      if (Math.abs(dx) > Math.abs(dy)) setDir({ x: dx > 0 ? 1 : -1, y: 0 });
      else setDir({ x: 0, y: dy > 0 ? 1 : -1 });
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
