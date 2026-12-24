/* ============================================================
   小行星 asteroids · Canvas 实时类
   飞船有惯性、可穿越边缘；击碎小行星会分裂；3 条命。
   触屏：底部虚拟按钮（左转 / 右转 / 推进 / 开火）。
   ============================================================ */
(function () {
  'use strict';

  var W = 520, H = 420;
  var BAR = 78, PLAY_H = H - BAR;
  var SHIP_R = 12, LIVES = 3;
  var RAD = [0, 11, 20, 34], PTS = [0, 100, 50, 20];

  var app = MG.mount({
    id: 'asteroids',
    title: '小行星',
    emoji: '☄️',
    canvas: { width: W, height: H },
    help: [
      '方向键 <kbd>←</kbd><kbd>→</kbd> 旋转飞船，<kbd>↑</kbd> 推进（有惯性）',
      '<kbd>空格</kbd> 发射子弹，画面边缘可以穿越',
      '大行星被击碎会分裂成更小的碎片',
      '触屏：按住底部按钮 左转 / 右转 / 推进 / 开火'
    ]
  });

  var ship, bullets, rocks, parts, lives, score, wave, cool, invuln, clock;

  /* ---------------- 生命周期 ---------------- */
  function spawnRock(size, x, y) {
    var sp = 22 + wave * 5 + (3 - size) * 16;
    var a = app.rand(0, Math.PI * 2);
    var shape = [];
    for (var i = 0; i < 9; i++) shape.push(app.rand(0.76, 1.2));
    rocks.push({
      x: x, y: y, size: size, r: RAD[size],
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      rot: app.rand(0, Math.PI * 2), spin: app.rand(-1.1, 1.1), shape: shape, hue: app.rand(20, 45)
    });
  }

  function nextWave(first) {
    rocks = [];
    var n = Math.min(3 + wave, 8);
    for (var i = 0; i < n; i++) {
      var x = app.rand(0, W), y = app.rand(30, PLAY_H - 30), tries = 0;
      while (tries++ < 12 && Math.abs(x - W / 2) < 130 && Math.abs(y - PLAY_H / 2) < 110) {
        x = app.rand(0, W);
        y = app.rand(30, PLAY_H - 30);
      }
      spawnRock(3, x, y);
    }
    if (!first) {
      score += 150;
      app.setScore(score);
      app.Sfx.win();
    }
    updateHUD();
  }

  function updateHUD() {
    app.setHUD('第 ' + wave + ' 波 · 生命 ' + Math.max(0, lives));
  }

  function reset() {
    ship = { x: W / 2, y: PLAY_H / 2, vx: 0, vy: 0, a: -Math.PI / 2 };
    bullets = [];
    parts = [];
    lives = LIVES;
    score = 0;
    wave = 1;
    cool = 0;
    invuln = 2;
    clock = 0;
    nextWave(true);
    app.setScore(0);
    app.setStatus('进行中');
  }

  function burst(x, y, n, color) {
    for (var i = 0; i < n && parts.length < 90; i++) {
      var a = app.rand(0, Math.PI * 2), s = app.rand(30, 150);
      parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: app.rand(0.25, 0.7), max: 0.7, c: color });
    }
  }

  function wrap(o) {
    if (o.x < 0) o.x += W; else if (o.x >= W) o.x -= W;
    if (o.y < 0) o.y += PLAY_H; else if (o.y >= PLAY_H) o.y -= PLAY_H;
  }

  function tryFire() {
    if (cool > 0 || bullets.length >= 4) return;
    cool = 0.2;
    bullets.push({
      x: ship.x + Math.cos(ship.a) * SHIP_R,
      y: ship.y + Math.sin(ship.a) * SHIP_R,
      vx: Math.cos(ship.a) * 430 + ship.vx * 0.4,
      vy: Math.sin(ship.a) * 430 + ship.vy * 0.4,
      life: 0.95
    });
    app.Sfx.beep(880, 0.05, 'square', 0.04);
  }

  function hurt() {
    if (invuln > 0) return;
    lives--;
    updateHUD();
    app.Sfx.hit();
    burst(ship.x, ship.y, 18, '#38bdf8');
    if (lives <= 0) {
      app.gameOver('飞船被撞毁，得分 ' + score + '（第 ' + wave + ' 波）');
      return;
    }
    ship.x = W / 2; ship.y = PLAY_H / 2; ship.vx = 0; ship.vy = 0; ship.a = -Math.PI / 2;
    invuln = 2.2;
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    clock += dt;
    if (cool > 0) cool -= dt;
    if (invuln > 0) invuln -= dt;

    // 旋转
    var rot = (keys.left ? -1 : 0) + (keys.right ? 1 : 0) + (btn.left ? -1 : 0) + (btn.right ? 1 : 0);
    rot = app.clamp(rot, -1, 1);
    ship.a += rot * 3.8 * dt;

    // 推进
    if (keys.up || btn.thrust) {
      ship.vx += Math.cos(ship.a) * 250 * dt;
      ship.vy += Math.sin(ship.a) * 250 * dt;
      if (Math.random() < 0.6 && parts.length < 90) {
        parts.push({
          x: ship.x - Math.cos(ship.a) * SHIP_R, y: ship.y - Math.sin(ship.a) * SHIP_R,
          vx: -Math.cos(ship.a) * 90 + app.rand(-30, 30), vy: -Math.sin(ship.a) * 90 + app.rand(-30, 30),
          life: 0.3, max: 0.3, c: '#fbbf24'
        });
      }
    }
    // 阻力 + 限速
    ship.vx *= (1 - 0.42 * dt);
    ship.vy *= (1 - 0.42 * dt);
    var sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (sp > 330) { ship.vx = ship.vx / sp * 330; ship.vy = ship.vy / sp * 330; }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    wrap(ship);

    // 开火
    if (keys.fire || btn.fire) tryFire();

    // 子弹
    for (var i = bullets.length - 1; i >= 0; i--) {
      var b = bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.life -= dt;
      wrap(b);
      if (b.life <= 0) bullets.splice(i, 1);
    }

    // 小行星
    for (i = 0; i < rocks.length; i++) {
      var r = rocks[i];
      r.x += r.vx * dt; r.y += r.vy * dt;
      r.rot += r.spin * dt;
      wrap(r);
    }

    // 子弹命中
    for (i = bullets.length - 1; i >= 0; i--) {
      var bl = bullets[i];
      var hitIdx = -1;
      for (var j = 0; j < rocks.length; j++) {
        var rk = rocks[j];
        var dx = bl.x - rk.x, dy = bl.y - rk.y;
        if (dx * dx + dy * dy < rk.r * rk.r) { hitIdx = j; break; }
      }
      if (hitIdx < 0) continue;
      var hit = rocks[hitIdx];
      bullets.splice(i, 1);
      rocks.splice(hitIdx, 1);
      score += PTS[hit.size];
      app.setScore(score);
      app.Sfx.coin();
      burst(hit.x, hit.y, hit.size * 5, 'hsl(' + hit.hue + ',70%,65%)');
      if (hit.size > 1) {
        spawnRock(hit.size - 1, hit.x, hit.y);
        spawnRock(hit.size - 1, hit.x, hit.y);
      }
    }

    // 粒子
    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= (1 - 1.6 * dt); p.vy *= (1 - 1.6 * dt);
      p.life -= dt;
      if (p.life <= 0) parts.splice(i, 1);
    }

    // 撞船
    if (invuln <= 0) {
      for (i = 0; i < rocks.length; i++) {
        var ddx = ship.x - rocks[i].x, ddy = ship.y - rocks[i].y;
        if (ddx * ddx + ddy * ddy < (rocks[i].r + SHIP_R * 0.7) * (rocks[i].r + SHIP_R * 0.7)) {
          hurt();
          break;
        }
      }
      if (!app.isRunning()) return;
    }

    // 波次推进
    if (!rocks.length) { wave++; nextWave(false); }
  }

  /* ---------------- 绘制 ---------------- */
  function drawRock(c, r) {
    c.save();
    c.translate(r.x, r.y);
    c.rotate(r.rot);
    c.beginPath();
    for (var i = 0; i < r.shape.length; i++) {
      var a = i / r.shape.length * Math.PI * 2;
      var rr = r.r * r.shape[i];
      var px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
    c.fillStyle = 'hsl(' + r.hue + ',32%,34%)';
    c.fill();
    c.strokeStyle = 'hsl(' + r.hue + ',55%,62%)';
    c.lineWidth = 2;
    c.stroke();
    c.restore();
  }

  function drawButton(c, x, y, r, label, on) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = on ? 'rgba(74,222,128,.32)' : 'rgba(255,255,255,.07)';
    c.fill();
    c.strokeStyle = on ? '#4ade80' : 'rgba(255,255,255,.22)';
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = on ? '#eafff2' : 'rgba(255,255,255,.7)';
    if (label === 'thrust') {
      c.beginPath();
      c.moveTo(x, y - r * 0.5);
      c.lineTo(x + r * 0.55, y + r * 0.45);
      c.lineTo(x - r * 0.55, y + r * 0.45);
      c.closePath();
      c.fill();
    } else if (label === 'fire') {
      c.beginPath(); c.arc(x, y, r * 0.36, 0, Math.PI * 2); c.fill();
    } else {
      c.beginPath();
      var d = label === 'left' ? -1 : 1;
      c.moveTo(x + d * r * 0.45, y);
      c.lineTo(x - d * r * 0.32, y - r * 0.5);
      c.lineTo(x - d * r * 0.32, y + r * 0.5);
      c.closePath();
      c.fill();
    }
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    c.fillStyle = '#05080f';
    c.fillRect(0, 0, W, H);
    c.fillStyle = '#070c1a';
    c.fillRect(0, 0, W, PLAY_H);

    for (var i = 0; i < rocks.length; i++) drawRock(c, rocks[i]);

    // 粒子
    for (i = 0; i < parts.length; i++) {
      var p = parts[i];
      c.globalAlpha = app.clamp(p.life / p.max, 0, 1);
      c.fillStyle = p.c;
      c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
    }
    c.globalAlpha = 1;

    // 子弹
    c.fillStyle = '#fde047';
    for (i = 0; i < bullets.length; i++) {
      c.beginPath(); c.arc(bullets[i].x, bullets[i].y, 2.6, 0, Math.PI * 2); c.fill();
    }

    // 飞船
    if (lives > 0) {
      var blink = invuln > 0 && Math.floor(clock * 10) % 2 === 0;
      c.save();
      c.translate(ship.x, ship.y);
      c.rotate(ship.a);
      c.globalAlpha = blink ? 0.35 : 1;
      c.beginPath();
      c.moveTo(SHIP_R + 3, 0);
      c.lineTo(-SHIP_R * 0.75, -SHIP_R * 0.8);
      c.lineTo(-SHIP_R * 0.35, 0);
      c.lineTo(-SHIP_R * 0.75, SHIP_R * 0.8);
      c.closePath();
      c.fillStyle = '#e0f2fe';
      c.fill();
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 2;
      c.stroke();
      c.globalAlpha = 1;
      c.restore();
    }

    // 生命
    c.font = 'bold 15px system-ui, sans-serif';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(56,189,248,.85)';
    var s = '';
    for (i = 0; i < Math.max(0, lives); i++) s += '▲';
    c.fillText(s, 12, 16);
    c.textAlign = 'right';
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fillText('第 ' + wave + ' 波 · 剩余 ' + rocks.length, W - 12, 16);

    // 控制栏
    c.fillStyle = 'rgba(255,255,255,.05)';
    c.fillRect(0, PLAY_H, W, BAR);
    c.strokeStyle = 'rgba(255,255,255,.12)';
    c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, PLAY_H + 0.5); c.lineTo(W, PLAY_H + 0.5); c.stroke();

    drawButton(c, 72, PLAY_H + 39, 30, 'left', btn.left);
    drawButton(c, 170, PLAY_H + 39, 30, 'right', btn.right);
    drawButton(c, 310, PLAY_H + 39, 34, 'thrust', btn.thrust);
    drawButton(c, 440, PLAY_H + 39, 30, 'fire', btn.fire);
  }

  /* ---------------- 输入 ---------------- */
  var keys = { left: false, right: false, up: false, fire: false };
  var btn = { left: false, right: false, thrust: false, fire: false };

  function btnAt(x, y) {
    var cy = PLAY_H + 39;
    if (Math.abs(y - cy) > 52) return null;
    var chk = [[72, 30, 'left'], [170, 30, 'right'], [310, 34, 'thrust'], [440, 30, 'fire']];
    for (var i = 0; i < chk.length; i++) {
      var dx = x - chk[i][0], dy = y - cy, rr = chk[i][1] + 10;
      if (dx * dx + dy * dy <= rr * rr) return chk[i][2];
    }
    return null;
  }

  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = true;
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = true;
    else if (e.code === 'Space' || k === ' ') keys.fire = true;
  });
  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = false;
    else if (e.code === 'Space' || k === ' ') keys.fire = false;
  });

  app.onPointer(function (p) {
    if (p.type === 'up') {
      btn.left = btn.right = btn.thrust = btn.fire = false;
      return;
    }
    if (!p.down) {
      btn.left = btn.right = btn.thrust = btn.fire = false;
      return;
    }
    var name = btnAt(p.x, p.y);
    btn.left = btn.right = btn.thrust = btn.fire = false;
    if (name) btn[name] = true;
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
