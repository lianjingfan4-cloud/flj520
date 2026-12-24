/* ============================================================
   跑酷 runner · Canvas 实时类参考
   角色自动向前跑，空格 / ↑ / 点击跳跃（二段跳），
   躲避地面仙人掌与空中飞鸟；速度随距离递增，撞到即结束。
   ============================================================ */
(function () {
  'use strict';

  var W = 640, H = 360;
  var GROUND = H - 56;
  var P_W = 30, P_H = 44;
  var PX = 96;                    // 角色固定的屏幕横坐标
  var GRAV = 2000;
  var JUMP1 = -700, JUMP2 = -620;
  var TAU = Math.PI * 2;

  var app = MG.mount({
    id: 'runner',
    title: '跑酷',
    emoji: '🏃',
    canvas: { width: W, height: H },
    help: [
      '<kbd>空格</kbd> / ↑ / <kbd>W</kbd> 跳跃，空中再按一次可 <b>二段跳</b>',
      '跳过地面仙人掌，注意别跳进低空飞鸟',
      '速度随距离越来越快，撞到障碍即结束',
      '触屏：点击画面即可跳跃'
    ]
  });

  var player, obstacles, speed, dist, spawnLeft, dead, runPhase, hillOff;

  /* ---------------- 重置 ---------------- */
  function reset() {
    player = { y: GROUND - P_H, vy: 0, jumps: 0 };
    obstacles = [];
    speed = 300;
    dist = 0;
    spawnLeft = 420;
    dead = false;
    runPhase = 0;
    hillOff = 0;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('距离 0 米');
  }

  /* ---------------- 障碍生成 ---------------- */
  function spawnObstacle() {
    var r = Math.random();
    var o;
    if (r < 0.24 && dist > 320) {
      // 低空飞鸟：不跳就安全，跳太高也能过，跳一半最危险
      var bh = 24;
      o = { x: W + 30, w: 40, y: GROUND - 104, h: bh, kind: 'bird' };
      o.y = GROUND - 104 - Math.round(app.rand(0, 12));
      spawnLeft = app.rand(340, 520);
    } else {
      var oh = Math.round(app.rand(30, 52));
      var ow = r < 0.6 ? 26 : 34;
      o = { x: W + 30, w: ow, y: GROUND - oh, h: oh, kind: 'cactus' };
      spawnLeft = Math.max(250, app.rand(300, 500) - (speed - 300) * 0.22);
    }
    obstacles.push(o);
  }

  /* ---------------- 逻辑 ---------------- */
  function update(dt) {
    if (dead) return;

    speed = 300 + Math.min(420, dist / 22);
    var move = speed * dt;
    dist += move;
    hillOff += move * 0.25;
    runPhase += dt * (6 + speed / 90);

    // 障碍推进 / 回收
    var keep = [];
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      o.x -= move;
      if (o.x + o.w > -40) keep.push(o);
    }
    obstacles = keep;

    // 生成
    spawnLeft -= move;
    if (spawnLeft <= 0) spawnObstacle();

    // 角色物理
    player.vy += GRAV * dt;
    player.y += player.vy * dt;
    if (player.y + P_H >= GROUND) {
      player.y = GROUND - P_H;
      player.vy = 0;
      player.jumps = 0;
    }

    // 碰撞（内缩判定，手感更宽容）
    for (i = 0; i < obstacles.length; i++) {
      o = obstacles[i];
      if (PX + 5 < o.x + o.w - 4 && PX + P_W - 5 > o.x + 4 &&
          player.y + 6 < o.y + o.h - 4 && player.y + P_H - 2 > o.y + 4) {
        dead = true;
        var meters = Math.floor(dist / 20);
        app.setScore(meters);
        app.setHUD('距离 ' + meters + ' 米');
        app.Sfx.hit();
        app.gameOver('跑了 ' + meters + ' 米，得分 ' + meters);
        return;
      }
    }

    app.setScore(Math.floor(dist / 20));
    app.setHUD('距离 ' + Math.floor(dist / 20) + ' 米');
  }

  function jump() {
    if (dead || !app.isRunning()) return;
    if (player.jumps >= 2) return;
    player.vy = player.jumps === 0 ? JUMP1 : JUMP2;
    player.jumps++;
    app.Sfx.jump();
  }

  /* ---------------- 绘制 ---------------- */
  function drawRunner(c) {
    var cx = PX + P_W / 2;
    var feet = player.y + P_H;
    var air = feet < GROUND - 1;

    // 腿
    c.strokeStyle = '#e2e8f0';
    c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath();
    if (air) {
      c.moveTo(cx, feet - 22); c.lineTo(cx - 10, feet - 8); c.lineTo(cx - 15, feet);
      c.moveTo(cx, feet - 22); c.lineTo(cx + 10, feet - 12); c.lineTo(cx + 15, feet - 4);
    } else {
      var s1 = Math.sin(runPhase), s2 = Math.sin(runPhase + Math.PI);
      c.moveTo(cx, feet - 22); c.lineTo(cx + s1 * 9, feet - 11); c.lineTo(cx + s1 * 15, feet - Math.abs(s1) * 3);
      c.moveTo(cx, feet - 22); c.lineTo(cx + s2 * 9, feet - 11); c.lineTo(cx + s2 * 15, feet - Math.abs(s2) * 3);
    }
    c.stroke();

    // 身体
    c.fillStyle = '#38bdf8';
    c.beginPath(); c.ellipse(cx, feet - 32, 9, 13, 0, 0, TAU); c.fill();

    // 手臂
    c.strokeStyle = '#f8fafc';
    c.beginPath();
    c.moveTo(cx, feet - 36);
    c.lineTo(cx + 13, feet - 32 + (air ? -10 : Math.sin(runPhase + 1) * 7));
    c.stroke();

    // 头
    c.fillStyle = '#fcd9b6';
    c.beginPath(); c.arc(cx + 2, feet - 49, 8, 0, TAU); c.fill();
    // 头发 + 眼
    c.fillStyle = '#334155';
    c.beginPath(); c.arc(cx + 2, feet - 52, 8, Math.PI, TAU); c.fill();
    c.fillStyle = '#1e293b';
    c.beginPath(); c.arc(cx + 6, feet - 48, 1.8, 0, TAU); c.fill();
  }

  function drawObstacle(c, o) {
    if (o.kind === 'bird') {
      var flap = Math.sin(dist / 22) * 6;
      c.fillStyle = '#a78bfa';
      c.beginPath(); c.ellipse(o.x + o.w / 2, o.y + o.h / 2, 15, 9, 0, 0, TAU); c.fill();
      c.beginPath();
      c.moveTo(o.x + o.w / 2, o.y + o.h / 2);
      c.lineTo(o.x + o.w / 2 - 16, o.y + o.h / 2 - 8 - flap);
      c.lineTo(o.x + o.w / 2 - 4, o.y + o.h / 2 + 2);
      c.closePath(); c.fill();
      c.fillStyle = '#fbbf24';
      c.beginPath();
      c.moveTo(o.x + o.w - 2, o.y + o.h / 2);
      c.lineTo(o.x + o.w + 8, o.y + o.h / 2 + 2);
      c.lineTo(o.x + o.w - 2, o.y + o.h / 2 + 5);
      c.closePath(); c.fill();
    } else {
      c.fillStyle = '#22c55e';
      c.fillRect(o.x + o.w * 0.3, o.y, o.w * 0.4, o.h);
      c.fillRect(o.x, o.y + o.h * 0.35, o.w * 0.35, o.h * 0.22);
      c.fillRect(o.x + o.w * 0.62, o.y + o.h * 0.2, o.w * 0.38, o.h * 0.2);
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.fillRect(o.x + o.w * 0.3, o.y, o.w * 0.12, o.h);
    }
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    // 天空
    var g = c.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, '#0b1220');
    g.addColorStop(1, '#1e3a8a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, GROUND);

    // 远山（两层视差）
    var i, k;
    for (k = 0; k < 2; k++) {
      var off = (hillOff * (k === 0 ? 0.6 : 1) + k * 220) % 320;
      c.fillStyle = k === 0 ? 'rgba(99,102,241,.30)' : 'rgba(56,189,248,.22)';
      c.beginPath();
      c.moveTo(-40, GROUND);
      for (i = -1; i <= 6; i++) {
        var bx = i * 320 - off;
        c.lineTo(bx + 160, GROUND - (k === 0 ? 92 : 62));
        c.lineTo(bx + 320, GROUND);
      }
      c.closePath();
      c.fill();
    }

    // 地面
    c.fillStyle = '#0f172a';
    c.fillRect(0, GROUND, W, H - GROUND);
    c.fillStyle = '#38bdf8';
    c.fillRect(0, GROUND, W, 3);
    c.fillStyle = 'rgba(226,232,240,.35)';
    for (i = 0; i < 16; i++) {
      var dx = (i * 48 - (dist % 48) + W) % (W + 48) - 24;
      c.fillRect(dx, GROUND + 22, 22, 3);
    }

    for (i = 0; i < obstacles.length; i++) drawObstacle(c, obstacles[i]);
    drawRunner(c);

    // 速度感线条
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 2;
    for (i = 0; i < 6; i++) {
      var ly = 40 + i * 42 + ((dist * (1 + i * 0.2)) % 60);
      if (ly > GROUND - 20) continue;
      c.beginPath();
      c.moveTo(W - ((dist * 1.4 + i * 130) % (W + 160)), ly);
      c.lineTo(W - ((dist * 1.4 + i * 130) % (W + 160)) + 60, ly);
      c.stroke();
    }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'w' || k === 'W' || e.code === 'Space') jump();
  });

  app.onPointer(function (p) {
    if (p.type === 'down') jump();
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
