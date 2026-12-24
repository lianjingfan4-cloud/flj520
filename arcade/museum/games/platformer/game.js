/* ============================================================
   平台跳跃 platformer · Canvas 单屏关卡制
   3 个关卡，每关一屏：跳过尖刺 / 吃掉金币 / 触碰旗杆过关。
   物理：重力 + AABB 碰撞（先解水平、再解垂直）。
   ============================================================ */
(function () {
  'use strict';

  var W = 800, H = 450;
  var GRAVITY = 1500, MOVE = 250, JUMP = -560;
  var PW = 26, PH = 30;

  var app = MG.mount({
    id: 'platformer',
    title: '平台跳跃',
    emoji: '🍄',
    canvas: { width: W, height: H },
    help: [
      '<kbd>←</kbd><kbd>→</kbd> 或 <kbd>A</kbd><kbd>D</kbd> 左右移动',
      '<kbd>空格</kbd> / <kbd>↑</kbd> / <kbd>W</kbd> 跳跃（落地才能再跳）',
      '收集 🪙 金币得分，碰到 🔺 尖刺会从本关起点重生',
      '走到 🚩 旗杆即过关，通过全部 3 关通关',
      '触屏：使用画面底部三个按钮'
    ]
  });

  /* 关卡数据：platforms/coins/spikes = [x,y,w,h]；goal = [x,y] */
  var LEVELS = [
    {
      start: [30, 360],
      plats: [[0, 410, 800, 40], [200, 320, 150, 16], [430, 260, 150, 16], [650, 330, 140, 16]],
      coins: [[250, 285], [320, 285], [480, 225], [550, 225], [700, 295], [130, 375]],
      spikes: [[360, 384, 56, 26]],
      goal: [755, 350]
    },
    {
      start: [24, 360],
      plats: [[0, 410, 800, 40], [150, 340, 110, 16], [320, 280, 110, 16], [500, 220, 110, 16],
              [660, 320, 120, 16], [150, 190, 90, 16]],
      coins: [[185, 305], [355, 245], [535, 185], [700, 285], [180, 155], [430, 380], [620, 380]],
      spikes: [[250, 384, 60, 26], [430, 384, 60, 26], [600, 384, 60, 26]],
      goal: [755, 350]
    },
    {
      start: [20, 360],
      plats: [[0, 410, 800, 40], [120, 350, 80, 14], [250, 300, 80, 14], [380, 250, 80, 14],
              [510, 200, 80, 14], [640, 150, 130, 14], [250, 130, 90, 14]],
      coins: [[150, 315], [280, 265], [410, 215], [540, 165], [690, 115], [285, 95], [90, 375], [740, 375]],
      spikes: [[200, 384, 200, 26], [560, 384, 200, 26]],
      goal: [755, 350]
    }
  ];

  var level, player, coins, spikes, plats, goal, score, deaths, onGround, won;

  /* 触摸按钮 */
  var BTN = {
    left: { x: 14, y: H - 62, w: 58, h: 48, label: '◀' },
    right: { x: 82, y: H - 62, w: 58, h: 48, label: '▶' },
    jump: { x: W - 96, y: H - 62, w: 82, h: 48, label: '跳' }
  };
  var input = { left: false, right: false, jumpHeld: false };
  var pointerDown = { left: false, right: false, jump: false };

  function loadLevel(i) {
    var L = LEVELS[i];
    level = i;
    plats = L.plats.map(function (p) { return { x: p[0], y: p[1], w: p[2], h: p[3] }; });
    spikes = L.spikes.map(function (p) { return { x: p[0], y: p[1], w: p[2], h: p[3] }; });
    goal = { x: L.goal[0], y: L.goal[1], w: 22, h: 60 };
    coins = L.coins.map(function (c) { return { x: c[0], y: c[1], r: 11, got: false }; });
    player = { x: L.start[0], y: L.start[1], w: PW, h: PH, vx: 0, vy: 0 };
    onGround = false;
    updateHUD();
    app.setStatus('第 ' + (level + 1) + ' 关');
  }

  function reset() {
    score = 0;
    deaths = 0;
    won = false;
    app.setScore(0);
    loadLevel(0);
  }

  function updateHUD() {
    var left = coins.filter(function (c) { return !c.got; }).length;
    app.setHUD('第 ' + (level + 1) + '/3 关 · 金币 ' + left + ' · 失误 ' + deaths);
  }

  function overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function hurt() {
    if (won) return;
    deaths++;
    app.Sfx.hit();
    player.x = LEVELS[level].start[0];
    player.y = LEVELS[level].start[1];
    player.vx = player.vy = 0;
    updateHUD();
  }

  function update(dt) {
    if (won) return;

    var left = input.left || pointerDown.left;
    var right = input.right || pointerDown.right;
    var wantJump = input.jumpHeld || pointerDown.jump;

    player.vx = (right ? MOVE : 0) - (left ? MOVE : 0);

    if (wantJump && onGround) {
      player.vy = JUMP;
      onGround = false;
      app.Sfx.jump();
    }

    // 水平
    player.x += player.vx * dt;
    if (player.x < 0) player.x = 0;
    if (player.x + player.w > W) player.x = W - player.w;
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      if (overlap(player, p)) {
        if (player.vx > 0) player.x = p.x - player.w;
        else if (player.vx < 0) player.x = p.x + p.w;
      }
    }

    // 垂直
    player.vy += GRAVITY * dt;
    if (player.vy > 900) player.vy = 900;
    player.y += player.vy * dt;
    onGround = false;
    for (var j = 0; j < plats.length; j++) {
      var q = plats[j];
      if (overlap(player, q)) {
        if (player.vy > 0) { player.y = q.y - player.h; player.vy = 0; onGround = true; }
        else if (player.vy < 0) { player.y = q.y + q.h; player.vy = 0; }
      }
    }
    if (player.y > H + 60) { hurt(); return; }

    // 尖刺
    for (var s = 0; s < spikes.length; s++) {
      if (overlap(player, spikes[s])) { hurt(); return; }
    }

    // 金币
    for (var c = 0; c < coins.length; c++) {
      var co = coins[c];
      if (co.got) continue;
      var cx = co.x, cy = co.y;
      if (cx + co.r > player.x && cx - co.r < player.x + player.w &&
          cy + co.r > player.y && cy - co.r < player.y + player.h) {
        co.got = true;
        score += 10;
        app.setScore(score);
        app.Sfx.coin();
        updateHUD();
      }
    }

    // 旗杆
    if (overlap(player, goal)) {
      if (level < LEVELS.length - 1) {
        app.Sfx.win();
        loadLevel(level + 1);
      } else {
        won = true;
        app.win('三关全部通过！得分 ' + score + '，失误 ' + deaths + ' 次');
      }
    }
  }

  /* ---------------- 绘制 ---------------- */
  function rrect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawButton(c, b, active) {
    c.globalAlpha = active ? 0.95 : 0.6;
    c.fillStyle = active ? '#6366f1' : '#334155';
    rrect(c, b.x, b.y, b.w, b.h, 10);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#fff';
    c.font = 'bold 20px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;
    c.clearRect(0, 0, W, H);

    // 远景
    c.fillStyle = 'rgba(255,255,255,.05)';
    c.beginPath(); c.arc(660, 90, 46, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,.04)';
    for (var d = 0; d < 7; d++) { c.beginPath(); c.arc(80 + d * 110, 70 + (d % 3) * 22, 3, 0, Math.PI * 2); c.fill(); }

    // 平台
    for (var i = 0; i < plats.length; i++) {
      var p = plats[i];
      c.fillStyle = '#2f7d5a';
      rrect(c, p.x, p.y, p.w, p.h, 5); c.fill();
      c.fillStyle = '#46b07c';
      c.fillRect(p.x, p.y, p.w, 5);
    }

    // 尖刺
    for (var s = 0; s < spikes.length; s++) {
      var sp = spikes[s];
      c.fillStyle = '#e2e8f0';
      var n = Math.max(2, Math.round(sp.w / 16));
      var step = sp.w / n;
      for (var k = 0; k < n; k++) {
        c.beginPath();
        c.moveTo(sp.x + k * step, sp.y + sp.h);
        c.lineTo(sp.x + k * step + step / 2, sp.y);
        c.lineTo(sp.x + (k + 1) * step, sp.y + sp.h);
        c.closePath();
        c.fill();
      }
    }

    // 金币
    c.font = '20px system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (var ci = 0; ci < coins.length; ci++) {
      var co = coins[ci];
      if (co.got) continue;
      c.fillText('🪙', co.x, co.y);
    }

    // 旗杆
    c.fillStyle = '#cbd5e1';
    c.fillRect(goal.x + 8, goal.y, 4, goal.h);
    c.font = '26px system-ui, sans-serif';
    c.fillText('🚩', goal.x + 8, goal.y - 6);

    // 玩家
    c.fillStyle = '#fbbf24';
    rrect(c, player.x, player.y, player.w, player.h, 7); c.fill();
    c.fillStyle = '#1b2340';
    var look = (input.right || pointerDown.right) ? 4 : ((input.left || pointerDown.left) ? -4 : 0);
    c.beginPath(); c.arc(player.x + player.w / 2 - 5 + look, player.y + 10, 2.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(player.x + player.w / 2 + 5 + look, player.y + 10, 2.6, 0, Math.PI * 2); c.fill();

    // 触摸按钮
    drawButton(c, BTN.left, pointerDown.left);
    drawButton(c, BTN.right, pointerDown.right);
    drawButton(c, BTN.jump, pointerDown.jump);
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = true;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = true;
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') input.jumpHeld = true;
  });
  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') input.left = false;
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') input.right = false;
    else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') input.jumpHeld = false;
  });

  function hitBtn(pt) {
    for (var name in BTN) {
      var b = BTN[name];
      if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) return name;
    }
    return null;
  }
  app.onPointer(function (p) {
    if (p.type === 'down') {
      var b = hitBtn(p);
      // 点在按钮上才拦截；否则也算跳跃（方便单手玩）
      if (b) { pointerDown[b] = true; }
      else if (p.y > H * 0.35) { pointerDown.jump = true; }
    } else if (p.type === 'up') {
      pointerDown.left = pointerDown.right = pointerDown.jump = false;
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
