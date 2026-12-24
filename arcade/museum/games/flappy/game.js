/* ============================================================
   像素飞鸟 flappy · Canvas 实时类
   点击 / 空格拍翅，穿过水管缝隙得分；速度随分数略微增加。
   ============================================================ */
(function () {
  'use strict';

  var W = 400, H = 520;
  var GROUND = 46, FLOOR = H - GROUND;
  var BIRD_X = 112, BIRD_R = 13;
  var GRAVITY = 1500, FLAP = -420, MAX_FALL = 540;
  var PIPE_W = 64, SPACING = 200;

  var app = MG.mount({
    id: 'flappy',
    title: '像素飞鸟',
    emoji: '🐤',
    canvas: { width: W, height: H },
    help: [
      '点击画面 / 触摸屏幕 / 按 <kbd>空格</kbd> 拍翅上升',
      '穿过水管之间的缝隙 <b>+10</b> 分',
      '撞到水管或掉到地面就结束',
      '得分越高，水管越窄、速度越快'
    ]
  });

  var bird, pipes, passed, score, mode, clock, clouds, groundOff;

  /* ---------------- 生命周期 ---------------- */
  function makeClouds() {
    clouds = [];
    for (var i = 0; i < 5; i++) {
      clouds.push({ x: app.rand(0, W), y: app.rand(40, FLOOR - 180), s: app.rand(0.7, 1.5), v: app.rand(8, 20) });
    }
  }

  function reset() {
    bird = { x: BIRD_X, y: H * 0.42, vy: 0, rot: 0, wing: 0 };
    pipes = [];
    passed = 0;
    score = 0;
    mode = 'wait';
    clock = 0;
    groundOff = 0;
    makeClouds();
    app.setScore(0);
    app.setHUD('穿过 0 根水管');
    app.setStatus('进行中');
  }

  function pipeSpeed() { return Math.min(272, 158 + passed * 8); }
  function pipeGap() { return Math.max(118, 142 - passed * 2); }

  function addPipe(x) {
    var gap = pipeGap();
    var margin = 54;
    var gapY = app.rand(margin, FLOOR - margin - gap);
    pipes.push({ x: x, gapY: gapY, gap: gap, passed: false });
  }

  function flap() {
    if (!app.isRunning()) return;
    if (mode === 'wait') {
      mode = 'play';
      addPipe(W + 70);
    }
    bird.vy = FLAP;
    bird.wing = 1;
    app.Sfx.jump();
  }

  function die(msg) {
    mode = 'over';
    app.gameOver(msg + '，得分 ' + score + '（穿过 ' + passed + ' 根水管）');
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    clock += dt;
    groundOff = (groundOff + pipeSpeed() * dt) % 40;

    // 云
    for (var i = 0; i < clouds.length; i++) {
      clouds[i].x -= clouds[i].v * dt;
      if (clouds[i].x < -70) { clouds[i].x = W + app.rand(10, 90); clouds[i].y = app.rand(40, FLOOR - 180); }
    }

    if (mode === 'wait') {
      bird.y = H * 0.42 + Math.sin(clock * 3) * 6;
      bird.rot = 0;
      bird.wing = (Math.sin(clock * 8) + 1) / 2;
      return;
    }
    if (mode !== 'play') return;

    // 小鸟物理
    bird.vy = Math.min(MAX_FALL, bird.vy + GRAVITY * dt);
    bird.y += bird.vy * dt;
    bird.rot = app.clamp(bird.vy / 700, -0.5, 1.1);
    bird.wing = Math.max(0, bird.wing - dt * 3);
    if (bird.y < BIRD_R) { bird.y = BIRD_R; bird.vy = 0; }

    // 水管
    var sp = pipeSpeed() * dt;
    for (i = pipes.length - 1; i >= 0; i--) {
      var p = pipes[i];
      p.x -= sp;
      if (p.x + PIPE_W < -6) { pipes.splice(i, 1); continue; }
      if (!p.passed && p.x + PIPE_W < bird.x - BIRD_R) {
        p.passed = true;
        passed++;
        score += 10;
        app.setScore(score);
        app.setHUD('穿过 ' + passed + ' 根水管');
        app.Sfx.coin();
      }
    }
    var last = pipes[pipes.length - 1];
    if (!last || last.x < W - SPACING) addPipe(last ? last.x + SPACING : W + 70);

    // 碰撞：地面
    if (bird.y + BIRD_R >= FLOOR) { bird.y = FLOOR - BIRD_R; die('小鸟落地了'); return; }

    // 碰撞：水管
    for (i = 0; i < pipes.length; i++) {
      var q = pipes[i];
      if (hitRect(bird.x, bird.y, BIRD_R, q.x, 0, PIPE_W, q.gapY) ||
          hitRect(bird.x, bird.y, BIRD_R, q.x, q.gapY + q.gap, PIPE_W, FLOOR - q.gapY - q.gap)) {
        die('撞到水管了');
        return;
      }
    }
  }

  function hitRect(cx, cy, r, rx, ry, rw, rh) {
    var nx = app.clamp(cx, rx, rx + rw);
    var ny = app.clamp(cy, ry, ry + rh);
    var dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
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

  function drawPipe(c, x, top, bottom) {
    var g = c.createLinearGradient(x, 0, x + PIPE_W, 0);
    g.addColorStop(0, '#15803d');
    g.addColorStop(0.35, '#4ade80');
    g.addColorStop(1, '#166534');
    c.fillStyle = g;
    if (bottom > top) c.fillRect(x, top, PIPE_W, bottom - top);
    // 管口
    c.fillStyle = '#22c55e';
    c.fillRect(x - 4, top - 22, PIPE_W + 8, 22);
    c.fillRect(x - 4, bottom, PIPE_W + 8, 22);
    c.strokeStyle = 'rgba(0,0,0,.28)';
    c.lineWidth = 2;
    c.strokeRect(x - 4, top - 22, PIPE_W + 8, 22);
    c.strokeRect(x - 4, bottom, PIPE_W + 8, 22);
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    var sky = c.createLinearGradient(0, 0, 0, FLOOR);
    sky.addColorStop(0, '#0d2a4a');
    sky.addColorStop(0.6, '#124a63');
    sky.addColorStop(1, '#1b6b6b');
    c.fillStyle = sky;
    c.fillRect(0, 0, W, FLOOR);

    // 云
    for (var i = 0; i < clouds.length; i++) {
      var cl = clouds[i];
      c.fillStyle = 'rgba(255,255,255,.10)';
      c.beginPath();
      c.arc(cl.x, cl.y, 20 * cl.s, 0, Math.PI * 2);
      c.arc(cl.x + 22 * cl.s, cl.y + 5 * cl.s, 15 * cl.s, 0, Math.PI * 2);
      c.arc(cl.x - 20 * cl.s, cl.y + 6 * cl.s, 13 * cl.s, 0, Math.PI * 2);
      c.fill();
    }

    // 水管
    for (i = 0; i < pipes.length; i++) {
      var p = pipes[i];
      drawPipe(c, p.x, 0, p.gapY);
      drawPipe(c, p.x, p.gapY + p.gap, FLOOR);
    }

    // 地面
    c.fillStyle = '#3f2d1c';
    c.fillRect(0, FLOOR, W, GROUND);
    c.fillStyle = '#4ade80';
    c.fillRect(0, FLOOR, W, 8);
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (i = -1; i < W / 40 + 1; i++) {
      c.fillRect(i * 40 - groundOff, FLOOR + 8, 20, GROUND - 8);
    }

    // 小鸟
    c.save();
    c.translate(bird.x, bird.y);
    c.rotate(bird.rot);
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath(); c.arc(2, 3, BIRD_R, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.arc(0, 0, BIRD_R, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#b45309';
    c.lineWidth = 2;
    c.stroke();
    // 翅膀
    var wing = -6 - bird.wing * 8;
    c.fillStyle = '#fde68a';
    c.beginPath();
    c.ellipse(-3, wing * 0.55, 8, 5, wing * 0.05, 0, Math.PI * 2);
    c.fill();
    // 眼睛 / 喙
    c.fillStyle = '#0b1020';
    c.beginPath(); c.arc(5, -4, 2.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#f97316';
    c.beginPath();
    c.moveTo(BIRD_R - 1, 1);
    c.lineTo(BIRD_R + 8, 4);
    c.lineTo(BIRD_R - 1, 7);
    c.closePath();
    c.fill();
    c.restore();

    // 文案
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    if (mode === 'wait') {
      c.font = 'bold 20px system-ui, sans-serif';
      c.fillStyle = 'rgba(255,255,255,.9)';
      c.fillText('点击 / 空格 拍翅', W / 2, FLOOR - 130);
      c.font = '13px system-ui, sans-serif';
      c.fillStyle = 'rgba(255,255,255,.55)';
      c.fillText('鼠标点击、触摸屏幕、空格键都可以', W / 2, FLOOR - 100);
    } else if (mode === 'play') {
      c.font = 'bold 52px system-ui, sans-serif';
      c.fillStyle = 'rgba(255,255,255,.22)';
      c.fillText(String(passed), W / 2, 90);
    }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      if (e.repeat) return;
      flap();
    }
  });

  app.onPointer(function (p) {
    if (p.type === 'down') flap();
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
