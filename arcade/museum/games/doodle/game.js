/* ============================================================
   跳跳乐 doodle · Canvas 实时类参考
   角色自动弹跳，落到平台上再次弹起，平台随高度上滚；
   掉出屏幕底部即结束，分数 = 攀爬高度。
   ============================================================ */
(function () {
  'use strict';

  var W = 400, H = 620;
  var PW = 34, PH = 36;          // 角色碰撞盒
  var GRAV = 1500;               // 重力 px/s²
  var JUMP = -660;               // 弹跳初速度（约可跳 145px）
  var MOVE = 300;                // 水平移动速度 px/s
  var LINE = H * 0.42;           // 相机跟随线
  var TAU = Math.PI * 2;

  var app = MG.mount({
    id: 'doodle',
    title: '跳跳乐',
    emoji: '🦘',
    canvas: { width: W, height: H },
    help: [
      '方向键 ←→ / <kbd>A</kbd><kbd>D</kbd> 左右移动（可左右穿屏）',
      '落到平台上会自动弹起，平台随高度向上滚动',
      '掉出屏幕底部即结束，分数 = 攀爬高度',
      '触屏：按住屏幕左 / 右半边即可移动'
    ]
  });

  var plats, player, climbed, topY, dead, carry, keys, touchDir, faceDir, stars, nextCoin;

  /* ---------------- 平台生成 ---------------- */
  function addPlat(y) {
    var w = app.rand(66, 104) - Math.min(16, climbed / 200);
    if (w < 48) w = 48;
    // 62% 的平台靠近下一层，保证失手后通常还能落回来（可玩性 > 纯随机）
    var prev = plats.length ? plats[plats.length - 1] : null;
    var x;
    if (prev && Math.random() < 0.62) x = prev.x + prev.w / 2 - w / 2 + app.rand(-90, 90);
    else x = app.rand(0, W - w);
    var p = { x: app.clamp(x, 0, W - w), y: y, w: w, h: 12, vx: 0 };
    if (Math.random() < 0.22) p.vx = (Math.random() < 0.5 ? -1 : 1) * app.rand(28, 58);
    plats.push(p);
  }

  function gapSize() {
    var base = 64 + Math.min(26, climbed / 260); // 越高间距越大（仍小于弹跳高度）
    return app.rand(base, base + 32);
  }

  function generate() {
    var guard = 0;
    while (topY > -60 && guard++ < 40) {   // 有界循环，绝不会无限生成
      topY -= gapSize();
      addPlat(topY);
    }
  }

  /* ---------------- 重置 ---------------- */
  function reset() {
    plats = [];
    player = { x: W / 2 - PW / 2, y: H - 90 - PH, vx: 0, vy: JUMP }; // 站在起始平台上，开局即弹起
    climbed = 0; dead = false; carry = 0; touchDir = 0; faceDir = 1;
    nextCoin = 100;
    keys = { left: false, right: false };
    plats.push({ x: W / 2 - 110, y: H - 90, w: 220, h: 12, vx: 0 });  // 起始平台更宽，落地更宽容
    topY = H - 90;
    stars = [];
    for (var i = 0; i < 46; i++) {
      stars.push({ x: app.rand(0, W), y: app.rand(0, H), r: app.rand(0.6, 1.9), k: app.rand(0.12, 0.5) });
    }
    generate();
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('高度 0');
  }

  /* ---------------- 逻辑 ---------------- */
  function update(dt) {
    if (dead) return;

    var dir = 0;
    if (keys.left) dir -= 1;
    if (keys.right) dir += 1;
    if (!dir) dir = touchDir;                 // 键盘优先，其次触摸
    if (dir) faceDir = dir;
    carry *= Math.max(0, 1 - 2.5 * dt);
    player.vx = dir * MOVE + carry;

    // 移动平台
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (!p.vx) continue;
      p.x += p.vx * dt;
      if (p.x < 0) { p.x = 0; p.vx = -p.vx; }
      else if (p.x + p.w > W) { p.x = W - p.w; p.vx = -p.vx; }
    }

    // 垂直运动（单向平台：仅下落时判定，用「上一帧底部」跨越检测，避免穿透）
    var prevBottom = player.y + PH;
    player.vy += GRAV * dt;
    if (player.vy > 1500) player.vy = 1500;
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // 左右穿屏
    if (player.x + PW < 0) player.x = W;
    else if (player.x > W) player.x = -PW;

    // 落到平台上 → 弹起
    if (player.vy > 0) {
      var bottom = player.y + PH;
      for (i = 0; i < plats.length; i++) {
        p = plats[i];
        if (prevBottom <= p.y + 1 && bottom >= p.y &&
            player.x + PW > p.x + 3 && player.x < p.x + p.w - 3) {
          player.y = p.y - PH;
          player.vy = JUMP;
          carry = p.vx * 0.8;                 // 移动平台会带一点横向速度
          app.Sfx.jump();
          break;
        }
      }
    }

    // 相机跟随
    if (player.y < LINE) {
      var d = LINE - player.y;
      player.y = LINE;
      climbed += d;
      for (i = 0; i < plats.length; i++) plats[i].y += d;
      topY += d;
      // 出界平台回收（数量始终有界）
      var keep = [];
      for (i = 0; i < plats.length; i++) if (plats[i].y < H + 60) keep.push(plats[i]);
      plats = keep;
      generate();
      var score = Math.floor(climbed / 10);
      app.setScore(score);
      app.setHUD('高度 ' + score);
      if (score >= nextCoin) { nextCoin += 100; app.Sfx.coin(); }
    }

    if (player.y > H + 20) {
      dead = true;
      app.gameOver('攀爬高度 ' + Math.floor(climbed / 10) + '，得分 ' + Math.floor(climbed / 10));
    }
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

  function drawPlayer(c) {
    var cx = player.x + PW / 2, cy = player.y + PH / 2;
    var t = app.clamp(player.vy / 700, -1, 1);
    // 尾巴
    c.strokeStyle = '#c97a3d';
    c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(cx - faceDir * 6, cy + 10);
    c.quadraticCurveTo(cx - faceDir * 26, cy + 16 + t * 6, cx - faceDir * 31, cy + 2);
    c.stroke();
    // 身体 / 头 / 耳朵
    c.fillStyle = '#e79a54';
    c.beginPath(); c.ellipse(cx, cy + 3, 15, 14, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(cx + faceDir * 4, cy - 13, 10, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(cx + faceDir * 1, cy - 26, 3.4, 8, -0.25, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(cx + faceDir * 9, cy - 25, 3.4, 8, 0.3, 0, TAU); c.fill();
    // 肚皮 / 眼睛
    c.fillStyle = '#f7d9b4';
    c.beginPath(); c.ellipse(cx + faceDir * 2, cy + 7, 8, 8, 0, 0, TAU); c.fill();
    c.fillStyle = '#2a1c12';
    c.beginPath(); c.arc(cx + faceDir * 7, cy - 15, 2, 0, TAU); c.fill();
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1026');
    g.addColorStop(0.6, '#111c3c');
    g.addColorStop(1, '#16264a');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 星空（随高度视差滚动）
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var y = (((s.y + climbed * s.k) % H) + H) % H;
      c.globalAlpha = 0.3 + 0.55 * ((i % 7) / 7);
      c.fillStyle = '#e2e8f0';
      c.beginPath(); c.arc(s.x, y, s.r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;

    // 平台
    for (i = 0; i < plats.length; i++) {
      var p = plats[i];
      c.fillStyle = p.vx ? '#38bdf8' : '#4ade80';
      roundRect(c, p.x, p.y, p.w, p.h, 6); c.fill();
      c.fillStyle = 'rgba(255,255,255,.38)';
      roundRect(c, p.x + 4, p.y + 2.5, Math.max(2, p.w - 8), 2.5, 2); c.fill();
    }

    drawPlayer(c);
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = true;
  });

  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') keys.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') keys.right = false;
  });

  app.onPointer(function (p) {
    if (p.type === 'down' || (p.type === 'move' && p.down)) {
      touchDir = p.x < W / 2 ? -1 : 1;
    } else if (p.type === 'up') {
      touchDir = 0;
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
