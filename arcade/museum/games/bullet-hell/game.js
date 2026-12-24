/* ============================================================
   弹幕躲闪 bullet-hell · Canvas 实时类参考
   玩家是一个小光点，在从画面边缘射出的密集弹幕中生存；
   难度随时间上升，分数 = 存活秒数 × 10。
   ============================================================ */
(function () {
  'use strict';

  var W = 420, H = 560;
  var R = 5;                     // 玩家半径（判定极小）
  var SPEED = 230;
  var MAXB = 260;                // 弹幕数量上限（避免无界增长）
  var HP_MAX = 3;                // 容错：被击中扣 1 点并短暂无敌
  var INVULN = 1.5;
  var TAU = Math.PI * 2;

  var app = MG.mount({
    id: 'bullet-hell',
    title: '弹幕躲闪',
    emoji: '🌀',
    canvas: { width: W, height: H },
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动光点',
      '触屏：按住并拖动，光点跟随手指移动',
      '弹幕从画面四周射来，数量与速度随时间提升',
      '有 3 点生命，被击中会短暂无敌；生命耗尽即结束，分数 = 存活秒数 × 10'
    ]
  });

  var player, bullets, keys, waveTimer, waveIndex, elapsed, dead, target, px, py, hp, invuln;

  /* ---------------- 重置 ---------------- */
  function reset() {
    player = { x: W / 2, y: H * 0.72, vx: 0, vy: 0 };
    bullets = [];
    keys = { up: false, down: false, left: false, right: false };
    waveTimer = 2.2;
    waveIndex = 0;
    elapsed = 0;
    dead = false;
    target = null;
    hp = HP_MAX;
    invuln = 0;
    px = player.x; py = player.y;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('生命 ' + hp + ' · 存活 0.0 秒');
  }

  /* ---------------- 弹幕生成（均在数量上限内） ---------------- */
  function push(x, y, ang, sp, color, r) {
    if (bullets.length >= MAXB) return;
    bullets.push({ x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, c: color, r: r || 5, a: 1 });
  }

  function aimedFan() {
    var side = app.randInt(0, 3);
    var sx, sy;
    if (side === 0) { sx = app.rand(30, W - 30); sy = -12; }
    else if (side === 1) { sx = app.rand(30, W - 30); sy = H + 12; }
    else if (side === 2) { sx = -12; sy = app.rand(30, H - 30); }
    else { sx = W + 12; sy = app.rand(30, H - 30); }
    var base = Math.atan2(player.y - sy, player.x - sx);
    var sp = 120 + Math.min(70, elapsed * 1.4);
    for (var i = -2; i <= 2; i++) push(sx, sy, base + i * 0.19, sp, '#f472b6');
  }

  function wall() {
    var fromLeft = Math.random() < 0.5;
    var sp = 135 + Math.min(80, elapsed * 1.5);
    var gap = app.randInt(1, 5);              // 1~5 号槽位留白，必定可躲
    for (var i = 0; i < 7; i++) {
      if (i === gap || i === gap + 1) continue;
      var y = 40 + i * 68;
      if (fromLeft) push(-14, y, 0, sp, '#38bdf8');
      else push(W + 14, y, Math.PI, sp, '#38bdf8');
    }
  }

  function spinFan() {
    // 发射点始终在画面边缘，旋转扇形朝场内散开（不会贴脸生成）
    var side = app.randInt(0, 3);
    var cx, cy;
    if (side === 0) { cx = app.rand(40, W - 40); cy = -12; }
    else if (side === 1) { cx = app.rand(40, W - 40); cy = H + 12; }
    else if (side === 2) { cx = -12; cy = app.rand(40, H - 40); }
    else { cx = W + 12; cy = app.rand(40, H - 40); }
    var base = Math.atan2(H / 2 - cy, W / 2 - cx) + waveIndex * 0.42;
    var sp = 120 + Math.min(70, elapsed * 1.2);
    for (var i = 0; i < 5; i++) push(cx, cy, base + i * (TAU / 5), sp, '#facc15');
  }

  function rain() {
    var sp = 140 + Math.min(90, elapsed * 1.5);
    var n = 6 + Math.min(5, Math.floor(elapsed / 12));
    for (var i = 0; i < n; i++) {
      var x = app.rand(16, W - 16);
      push(x, -12, Math.PI / 2 + app.rand(-0.22, 0.22), sp, '#a78bfa');
    }
  }

  function fireWave() {
    var kind = waveIndex % 4;
    if (kind === 0) aimedFan();
    else if (kind === 1) wall();
    else if (kind === 2) spinFan();
    else rain();
    waveIndex++;
  }

  /* ---------------- 逻辑 ---------------- */
  function update(dt) {
    if (dead) return;
    elapsed += dt;

    // 移动（键盘）
    var dx = 0, dy = 0;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;
    if (keys.up) dy -= 1;
    if (keys.down) dy += 1;
    if (dx || dy) {
      var len = Math.sqrt(dx * dx + dy * dy);
      player.x += (dx / len) * SPEED * dt;
      player.y += (dy / len) * SPEED * dt;
      target = null;
    } else if (target) {
      // 触摸拖动：光点平滑跟随手指
      var tx = target.x - player.x, ty = target.y - player.y;
      var d = Math.sqrt(tx * tx + ty * ty);
      if (d > 1) {
        var step = Math.min(d, SPEED * 1.5 * dt);
        player.x += (tx / d) * step;
        player.y += (ty / d) * step;
      }
    }
    player.x = app.clamp(player.x, R + 4, W - R - 4);
    player.y = app.clamp(player.y, R + 4, H - R - 4);
    px += (player.x - px) * Math.min(1, 14 * dt);
    py += (player.y - py) * Math.min(1, 14 * dt);

    // 生成弹幕
    waveTimer -= dt;
    if (waveTimer <= 0) {
      fireWave();
      waveTimer = Math.max(0.55, 1.35 - elapsed * 0.010);
    }
    if (invuln > 0) invuln = Math.max(0, invuln - dt);

    // 更新弹幕
    var keep = [];
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x > -60 && b.x < W + 60 && b.y > -60 && b.y < H + 60) {
        keep.push(b);
        // 圆形判定（玩家判定半径略小，手感更宽容）
        if (invuln <= 0 && !dead) {
          var ddx = b.x - player.x, ddy = b.y - player.y;
          var rr = R + b.r * 0.62;
          if (ddx * ddx + ddy * ddy < rr * rr) {
            hp--;
            invuln = INVULN;               // 短暂无敌，避免连续掉血
            app.Sfx.hit();
            if (hp <= 0) dead = true;
          }
        }
      }
    }
    bullets = keep;

    app.setScore(Math.floor(elapsed * 10));
    app.setHUD('生命 ' + Math.max(0, hp) + ' · 存活 ' + elapsed.toFixed(1) + ' 秒');

    if (dead) {
      app.gameOver('存活 ' + elapsed.toFixed(1) + ' 秒，得分 ' + Math.floor(elapsed * 10));
    }
  }

  /* ---------------- 绘制 ---------------- */
  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#05070f';
    c.fillRect(0, 0, W, H);

    // 背景网格
    c.strokeStyle = 'rgba(99,102,241,.13)';
    c.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 42) {
      c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, H); c.stroke();
    }
    for (var gy = 0; gy <= H; gy += 42) {
      c.beginPath(); c.moveTo(0, gy); c.lineTo(W, gy); c.stroke();
    }

    // 边缘发射口
    c.strokeStyle = 'rgba(56,189,248,.30)';
    c.lineWidth = 3;
    c.strokeRect(1.5, 1.5, W - 3, H - 3);

    // 弹幕
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      c.globalAlpha = 0.30;
      c.fillStyle = b.c;
      c.beginPath(); c.arc(b.x, b.y, b.r * 1.9, 0, TAU); c.fill();
      c.globalAlpha = 1;
      c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill();
    }

    // 玩家光点（带拖尾；无敌期间闪烁）
    var blink = invuln > 0 && Math.floor(invuln * 12) % 2 === 0;
    c.globalAlpha = blink ? 0.12 : 0.30;
    c.fillStyle = '#22d3ee';
    c.beginPath(); c.arc(px, py, R * 2.4, 0, TAU); c.fill();
    c.globalAlpha = blink ? 0.35 : 1;
    c.fillStyle = '#e0f2fe';
    c.beginPath(); c.arc(player.x, player.y, R, 0, TAU); c.fill();
    c.fillStyle = '#22d3ee';
    c.beginPath(); c.arc(player.x, player.y, R * 0.55, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = 1;
    c.beginPath(); c.arc(player.x, player.y, R + 3, 0, TAU); c.stroke();
    c.globalAlpha = 1;

    // 生命
    for (var h = 0; h < HP_MAX; h++) {
      c.fillStyle = h < hp ? '#f87171' : 'rgba(255,255,255,.16)';
      c.beginPath();
      c.arc(16 + h * 18, 22, 6, 0, TAU);
      c.fill();
    }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = true;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = true;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = true;
  });

  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = false;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = false;
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });

  app.onPointer(function (p) {
    if (p.type === 'down' || (p.type === 'move' && p.down)) {
      target = { x: app.clamp(p.x, R + 4, W - R - 4), y: app.clamp(p.y, R + 4, H - R - 4) };
    } else if (p.type === 'up') {
      target = null;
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
