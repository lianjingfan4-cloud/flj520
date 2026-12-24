/* ============================================================
   打砖块 breakout · Canvas 实时类
   弹球击碎全部砖块即通关，3 条生命。
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 420;
  var COLS = 9, ROWS = 5;
  var PADX = 14, BRICK_TOP = 56, BW = (W - PADX * 2) / COLS, BH = 18;
  var PW = 88, PH = 12, PAD_Y = H - 34;
  var R = 7, TOP = 26, BASE_SPEED = 250, MAX_SPEED = 430;
  var COLORS = ['#f87171', '#fbbf24', '#4ade80', '#38bdf8', '#a78bfa'];
  var POINTS = [50, 40, 30, 20, 10];
  var LIVES = 3;

  var app = MG.mount({
    id: 'breakout',
    title: '打砖块',
    emoji: '🧨',
    canvas: { width: W, height: H },
    help: [
      '方向键 <kbd>←</kbd><kbd>→</kbd> 或 <kbd>A</kbd><kbd>D</kbd> 移动挡板',
      '鼠标 / 手指左右拖动同样可以移动挡板',
      '点击画面或按 <kbd>空格</kbd> 发球',
      '共 <b>3</b> 条生命，清空全部砖块即通关'
    ]
  });

  var bricks, paddle, ball, lives, score, mode, waitT, speed, flash, remain;

  /* ---------------- 生命周期 ---------------- */
  function buildBricks() {
    bricks = [];
    remain = 0;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        bricks.push({
          x: PADX + c * BW + 2,
          y: BRICK_TOP + r * BH + 2,
          w: BW - 4,
          h: BH - 4,
          row: r,
          alive: true
        });
        remain++;
      }
    }
  }

  function reset() {
    buildBricks();
    paddle = { x: W / 2 - PW / 2, y: PAD_Y, w: PW, h: PH };
    lives = LIVES;
    score = 0;
    speed = BASE_SPEED;
    flash = 0;
    waitT = 0;
    mode = 'serve';
    attachBall();
    app.setScore(0);
    app.setHUD('生命 ' + lives + ' · 砖块 ' + remain);
    app.setStatus('进行中');
  }

  function attachBall() {
    ball = { x: paddle.x + paddle.w / 2, y: paddle.y - R - 1, vx: 0, vy: 0 };
  }

  function launch() {
    var a = app.rand(-0.5, 0.5);
    ball.vx = speed * Math.sin(a);
    ball.vy = -speed * Math.cos(a);
    mode = 'play';
    app.Sfx.pop();
  }

  function loseLife() {
    lives--;
    app.setHUD('生命 ' + lives + ' · 砖块 ' + remain);
    app.Sfx.hit();
    if (lives <= 0) {
      mode = 'done';
      app.gameOver('生命耗尽，得分 ' + score + '（剩余砖块 ' + remain + '）');
      return;
    }
    mode = 'wait';
    waitT = 0.85;
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    if (flash > 0) flash -= dt;

    if (keys.left) paddle.x -= 540 * dt;
    if (keys.right) paddle.x += 540 * dt;
    paddle.x = app.clamp(paddle.x, 0, W - paddle.w);

    if (mode === 'wait') {
      waitT -= dt;
      if (waitT <= 0) { mode = 'serve'; attachBall(); }
      return;
    }

    if (mode === 'serve') {
      attachBall();
      return;
    }

    if (mode !== 'play') return;

    var dist = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
    var steps = Math.min(14, Math.max(1, Math.ceil(dist * dt / 5)));
    var h = dt / steps;
    for (var i = 0; i < steps && mode === 'play'; i++) {
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      collide();
    }
  }

  function collide() {
    // 左右墙
    if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); app.Sfx.beep(420, 0.03, 'square', 0.035); }
    if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); app.Sfx.beep(420, 0.03, 'square', 0.035); }
    // 顶部
    if (ball.y < TOP + R) { ball.y = TOP + R; ball.vy = Math.abs(ball.vy); app.Sfx.beep(420, 0.03, 'square', 0.035); }

    // 挡板
    if (ball.vy > 0 && ball.y + R >= paddle.y && ball.y - R <= paddle.y + paddle.h &&
        ball.x + R >= paddle.x && ball.x - R <= paddle.x + paddle.w) {
      ball.y = paddle.y - R;
      var off = app.clamp((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), -1, 1);
      if (Math.abs(off) < 0.22) off = off < 0 ? -0.22 : 0.22; // 保证球始终有横向位移
      var ang = off * 1.0;
      ball.vx = speed * Math.sin(ang);
      ball.vy = -speed * Math.cos(ang);
      app.Sfx.pop();
    }

    // 砖块（每步最多破坏一块）
    for (var i = 0; i < bricks.length; i++) {
      var b = bricks[i];
      if (!b.alive) continue;
      var ox = (b.w / 2 + R) - Math.abs(ball.x - (b.x + b.w / 2));
      var oy = (b.h / 2 + R) - Math.abs(ball.y - (b.y + b.h / 2));
      if (ox <= 0 || oy <= 0) continue;

      b.alive = false;
      remain--;
      score += POINTS[b.row] || 10;
      speed = Math.min(MAX_SPEED, speed + 5);
      flash = 0.1;
      app.setScore(score);
      app.setHUD('生命 ' + lives + ' · 砖块 ' + remain);
      app.Sfx.coin();

      if (ox < oy) {
        ball.vx = -ball.vx;
        ball.x += (ball.vx > 0 ? 1 : -1) * ox;
      } else {
        ball.vy = -ball.vy;
        ball.y += (ball.vy > 0 ? 1 : -1) * oy;
      }

      if (remain <= 0) {
        mode = 'done';
        app.win('砖块全部清空！得分 ' + score + '，剩余生命 ' + lives);
      }
      return;
    }

    // 掉出底部
    if (ball.y - R > H) loseLife();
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

    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1226');
    g.addColorStop(1, '#06090f');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 顶部线
    c.strokeStyle = 'rgba(255,255,255,.10)';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, TOP); c.lineTo(W, TOP); c.stroke();

    // 生命
    c.font = '15px system-ui, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#f87171';
    var hearts = '';
    for (var i = 0; i < Math.max(0, lives); i++) hearts += '❤';
    c.fillText(hearts, 12, TOP / 2 + 1);
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.textAlign = 'right';
    c.fillText('剩余 ' + remain + ' 块', W - 12, TOP / 2 + 1);

    // 砖块
    for (var k = 0; k < bricks.length; k++) {
      var b = bricks[k];
      if (!b.alive) continue;
      c.fillStyle = COLORS[b.row % COLORS.length];
      c.globalAlpha = flash > 0 ? 1 : 0.92;
      roundRect(c, b.x, b.y, b.w, b.h, 4);
      c.fill();
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(255,255,255,.22)';
      c.fillRect(b.x + 3, b.y + 2, b.w - 6, 2);
    }

    // 挡板
    var pg = c.createLinearGradient(0, paddle.y, 0, paddle.y + paddle.h);
    pg.addColorStop(0, '#7dd3fc');
    pg.addColorStop(1, '#2563eb');
    c.fillStyle = pg;
    roundRect(c, paddle.x, paddle.y, paddle.w, paddle.h, 6);
    c.fill();

    // 球
    c.fillStyle = 'rgba(253,224,71,.18)';
    c.beginPath(); c.arc(ball.x, ball.y, R + 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fde047';
    c.beginPath(); c.arc(ball.x, ball.y, R, 0, Math.PI * 2); c.fill();

    // 发球提示
    if (mode === 'serve') {
      c.strokeStyle = 'rgba(253,224,71,.35)';
      c.setLineDash([5, 7]);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(ball.x, ball.y - R - 4);
      c.lineTo(ball.x, TOP + R + 6);
      c.stroke();
      c.setLineDash([]);
      c.font = '14px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillText('点击画面或按空格发球', W / 2, H / 2 + 40);
    }
  }

  /* ---------------- 输入 ---------------- */
  var keys = { left: false, right: false };
  var KEY_L = { ArrowLeft: 1, a: 1, A: 1 };
  var KEY_R = { ArrowRight: 1, d: 1, D: 1 };

  app.onKey(function (e) {
    if (KEY_L[e.key]) keys.left = true;
    else if (KEY_R[e.key]) keys.right = true;
    else if (e.code === 'Space' || e.key === ' ') fire();
  });
  app.onKeyUp(function (e) {
    if (KEY_L[e.key]) keys.left = false;
    else if (KEY_R[e.key]) keys.right = false;
  });

  function fire() {
    if (!app.isRunning()) return;
    if (mode === 'serve') launch();
  }

  app.onPointer(function (p) {
    if (p.type === 'up') return;
    paddle.x = app.clamp(p.x - paddle.w / 2, 0, W - paddle.w);
    keys.left = keys.right = false;
    if (p.type === 'down') fire();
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
