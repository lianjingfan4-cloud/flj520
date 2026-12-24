/* ============================================================
   太空侵略者 space-invaders · Canvas 实时类
   外星舰队左右移动逐波下压，击落全部进入下一波，波次越高越快。
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 420;
  var COLS = 7, ROWS = 4, AW = 32, AH = 22, SX = 52, SY = 38;
  var X0 = 68, Y0 = 66;
  var PLAYER_W = 36, PLAYER_H = 18, PLAYER_Y = H - 38;
  var LIVES = 3;

  var app = MG.mount({
    id: 'space-invaders',
    title: '太空侵略者',
    emoji: '👾',
    canvas: { width: W, height: H },
    help: [
      '方向键 <kbd>←</kbd><kbd>→</kbd> 或 <kbd>A</kbd><kbd>D</kbd> 左右移动飞船',
      '按 <kbd>空格</kbd> 发射子弹',
      '触屏：按住左 / 右半屏移动，点按即开火',
      '击落整队外星人进入下一波，波次越高速度越快'
    ]
  });

  var aliens, pBullets, eBooks, stars, px, lives, score, wave;
  var fleetDir, fleetSpeed, fireT, cool, invuln, flash, clock;

  /* ---------------- 生命周期 ---------------- */
  function makeStars() {
    stars = [];
    for (var i = 0; i < 46; i++) {
      stars.push({ x: app.rand(0, W), y: app.rand(0, H - 40), r: app.rand(0.6, 1.8), a: app.rand(0.15, 0.6) });
    }
  }

  function buildWave() {
    aliens = [];
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        aliens.push({ x: X0 + c * SX, y: Y0 + r * SY, row: r, alive: true });
      }
    }
    fleetDir = 1;
    fleetSpeed = 26 + (wave - 1) * 6;
    pBullets = [];
    eBooks = [];
    fireT = Math.max(0.55, 1.4 - wave * 0.1);
    cool = 0;
    px = W / 2;
    invuln = 1.2;
    app.setHUD('第 ' + wave + ' 波 · 生命 ' + lives);
  }

  function reset() {
    lives = LIVES;
    score = 0;
    wave = 1;
    flash = 0;
    clock = 0;
    makeStars();
    buildWave();
    app.setScore(0);
    app.setStatus('进行中');
  }

  function aliveCount() {
    var n = 0;
    for (var i = 0; i < aliens.length; i++) if (aliens[i].alive) n++;
    return n;
  }

  function nextWave() {
    wave++;
    score += 100 * (wave - 1);
    app.setScore(score);
    app.Sfx.win();
    app.toast('第 ' + wave + ' 波来袭！');
    buildWave();
  }

  function hitPlayer() {
    if (invuln > 0) return;
    lives--;
    invuln = 1.6;
    flash = 0.25;
    eBooks = [];
    app.Sfx.hit();
    app.setHUD('第 ' + wave + ' 波 · 生命 ' + Math.max(0, lives));
    if (lives <= 0) app.gameOver('飞船被击落，得分 ' + score + '（第 ' + wave + ' 波）');
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    clock += dt;
    if (invuln > 0) invuln -= dt;
    if (cool > 0) cool -= dt;
    if (flash > 0) flash -= dt;

    // 玩家移动
    var mv = (keys.left ? -1 : 0) + (keys.right ? 1 : 0) + touchDir;
    mv = app.clamp(mv, -1, 1);
    px += mv * 250 * dt;
    px = app.clamp(px, PLAYER_W / 2 + 4, W - PLAYER_W / 2 - 4);

    // 舰队移动
    var minX = 1e9, maxX = -1e9, i, a;
    for (i = 0; i < aliens.length; i++) {
      a = aliens[i];
      if (!a.alive) continue;
      if (a.x < minX) minX = a.x;
      if (a.x + AW > maxX) maxX = a.x + AW;
    }
    if (minX > 1e8) { nextWave(); return; }

    var dxm = fleetDir * fleetSpeed * dt;
    if (minX + dxm < 8 || maxX + dxm > W - 8) {
      for (i = 0; i < aliens.length; i++) if (aliens[i].alive) aliens[i].y += 16;
      fleetDir = -fleetDir;
    } else {
      for (i = 0; i < aliens.length; i++) if (aliens[i].alive) aliens[i].x += dxm;
    }

    // 是否压到玩家
    var maxY = -1e9;
    for (i = 0; i < aliens.length; i++) {
      a = aliens[i];
      if (a.alive && a.y + AH > maxY) maxY = a.y + AH;
    }
    if (maxY >= PLAYER_Y - 10) {
      app.gameOver('外星人突破了防线，得分 ' + score + '（第 ' + wave + ' 波）');
      return;
    }

    // 外星人开火
    fireT -= dt;
    if (fireT <= 0 && eBooks.length < 6) {
      var list = [];
      for (i = 0; i < aliens.length; i++) if (aliens[i].alive) list.push(aliens[i]);
      if (list.length) {
        var src = list[app.randInt(0, list.length - 1)];
        eBooks.push({ x: src.x + AW / 2, y: src.y + AH, vy: 185 + wave * 7 });
        app.Sfx.beep(150, 0.05, 'square', 0.035);
      }
      fireT = Math.max(0.4, 1.4 - wave * 0.1) * app.rand(0.75, 1.3);
    }

    // 玩家子弹
    for (i = pBullets.length - 1; i >= 0; i--) {
      var b = pBullets[i];
      b.y -= 440 * dt;
      if (b.y < -12) { pBullets.splice(i, 1); continue; }
      for (var j = 0; j < aliens.length; j++) {
        var al = aliens[j];
        if (!al.alive) continue;
        if (b.x > al.x && b.x < al.x + AW && b.y < al.y + AH && b.y > al.y) {
          al.alive = false;
          pBullets.splice(i, 1);
          score += 10 + (wave - 1) * 5;
          app.setScore(score);
          app.Sfx.coin();
          break;
        }
      }
    }

    // 外星人子弹
    var pl = px - PLAYER_W / 2, pr = px + PLAYER_W / 2, pt = PLAYER_Y - PLAYER_H / 2, pb = PLAYER_Y + PLAYER_H / 2;
    for (i = eBooks.length - 1; i >= 0; i--) {
      var e = eBooks[i];
      e.y += e.vy * dt;
      if (e.y > H - 6) { eBooks.splice(i, 1); continue; }
      if (e.x > pl && e.x < pr && e.y > pt - 4 && e.y < pb + 4) {
        eBooks.splice(i, 1);
        hitPlayer();
        if (!app.isRunning()) return;
      }
    }
  }

  function fire() {
    if (!app.isRunning() || cool > 0 || pBullets.length >= 3) return;
    pBullets.push({ x: px, y: PLAYER_Y - PLAYER_H / 2 - 4 });
    cool = 0.3;
    app.Sfx.beep(760, 0.06, 'square', 0.04);
  }

  /* ---------------- 绘制 ---------------- */
  function drawAlien(c, x, y, color) {
    var w = AW, h = AH;
    c.fillStyle = color;
    // 身体
    c.beginPath();
    c.moveTo(x + 5, y + h - 6);
    c.quadraticCurveTo(x + w / 2, y - 2, x + w - 5, y + h - 6);
    c.lineTo(x + w - 8, y + h - 2);
    c.lineTo(x + 8, y + h - 2);
    c.closePath();
    c.fill();
    // 触角
    c.fillRect(x + w / 2 - 1, y + 3, 2, 6);
    // 眼睛
    c.fillStyle = '#0a1024';
    c.fillRect(x + 9, y + h - 13, 5, 5);
    c.fillRect(x + w - 14, y + h - 13, 5, 5);
  }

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
    g.addColorStop(0, '#050a18');
    g.addColorStop(1, '#0b1024');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 星空
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      c.fillStyle = 'rgba(255,255,255,' + (s.a * (0.7 + 0.3 * Math.sin(clock * 2 + i))) + ')';
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
    }

    // 外星人
    var COL = ['#f472b6', '#a78bfa', '#38bdf8', '#4ade80'];
    for (i = 0; i < aliens.length; i++) {
      var a = aliens[i];
      if (!a.alive) continue;
      drawAlien(c, a.x, a.y, flash > 0 && i % 2 === 0 ? '#ffffff' : COL[a.row % COL.length]);
    }

    // 玩家子弹
    c.fillStyle = '#fde047';
    for (i = 0; i < pBullets.length; i++) {
      roundRect(c, pBullets[i].x - 2, pBullets[i].y - 9, 4, 14, 2);
      c.fill();
    }

    // 外星人子弹
    for (i = 0; i < eBooks.length; i++) {
      var e = eBooks[i];
      c.fillStyle = 'rgba(248,113,113,.3)';
      c.beginPath(); c.arc(e.x, e.y, 5, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#f87171';
      c.beginPath(); c.arc(e.x, e.y, 3, 0, Math.PI * 2); c.fill();
    }

    // 飞船
    var blink = invuln > 0 && Math.floor(clock * 12) % 2 === 0;
    c.globalAlpha = blink ? 0.4 : 1;
    var pl = px - PLAYER_W / 2, pt = PLAYER_Y - PLAYER_H / 2;
    c.fillStyle = '#38bdf8';
    c.beginPath();
    c.moveTo(px, pt);
    c.lineTo(px + PLAYER_W / 2, pt + PLAYER_H);
    c.lineTo(px - PLAYER_W / 2, pt + PLAYER_H);
    c.closePath();
    c.fill();
    c.fillStyle = '#e0f2fe';
    c.fillRect(px - 4, pt + 6, 8, 5);
    c.fillStyle = 'rgba(253,224,71,' + (0.5 + 0.5 * Math.random()) + ')';
    c.fillRect(px - 3, pt + PLAYER_H, 6, 4 + Math.random() * 4);
    c.globalAlpha = 1;

    // 底线
    c.fillStyle = 'rgba(74,222,128,.55)';
    c.fillRect(0, H - 6, W, 3);

    // 提示
    c.font = '13px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,.42)';
    c.fillText('← → / A D 移动 · 空格开火 · 触屏按住左右半屏 / 点按开火', W / 2, H - 18);
  }

  /* ---------------- 输入 ---------------- */
  var keys = { left: false, right: false };
  var touchDir = 0;

  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = true;
    else if (e.code === 'Space' || k === ' ') fire();
  });
  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });

  app.onPointer(function (p) {
    if (p.type === 'up') { touchDir = 0; return; }
    touchDir = p.x < W / 2 ? -1 : 1;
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
