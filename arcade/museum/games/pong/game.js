/* ============================================================
   乒乓 pong · Canvas 实时类
   左侧玩家挡板 vs 右侧 AI 挡板，先到 7 分获胜。
   ============================================================ */
(function () {
  'use strict';

  var W = 480, H = 360;
  var PW = 10, PH = 70, MARGIN = 16, R = 6;
  var WIN_PTS = 7, SPEED0 = 260, SPEED_MAX = 520;

  var app = MG.mount({
    id: 'pong',
    title: '乒乓',
    emoji: '🏓',
    canvas: { width: W, height: H },
    help: [
      '方向键 <kbd>↑</kbd><kbd>↓</kbd> 或 <kbd>W</kbd><kbd>S</kbd> 控制左侧挡板',
      '鼠标 / 手指在画面上上下拖动同样可以操作',
      '球撞到挡板会<b>加速</b>，并按落点改变角度',
      '先拿到 <b>7</b> 分者获胜'
    ]
  });

  var playerY, aiY, aiWob, aiWobT, ball, pScore, aScore, timer, dir, rally, hitFlash;

  /* ---------------- 生命周期 ---------------- */
  function reset() {
    playerY = H / 2;
    aiY = H / 2;
    aiWob = 0;
    aiWobT = 0;
    pScore = 0;
    aScore = 0;
    rally = 0;
    hitFlash = 0;
    serve(1.0, Math.random() < 0.5 ? -1 : 1);
    app.setScore(0);
    app.setHUD('你 0 : 0 AI');
    app.setStatus('进行中');
  }

  function serve(delay, d) {
    dir = d;
    timer = delay;
    ball = { x: W / 2, y: H / 2 + app.rand(-40, 40), vx: 0, vy: 0 };
  }

  function launch() {
    var a = app.rand(-0.32, 0.32);
    ball.vx = dir * SPEED0 * Math.cos(a);
    ball.vy = SPEED0 * Math.sin(a);
    rally = 0;
  }

  function speed() { return Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy); }

  function bounce(py) {
    var sp = Math.min(SPEED_MAX, speed() * 1.07);
    var off = app.clamp((ball.y - py) / (PH / 2), -1, 1);
    // 正中命中时给一个随机小角度，避免出现无限对拉的水平直线球
    if (Math.abs(off) < 0.18) off = (Math.random() < 0.5 ? -1 : 1) * app.rand(0.18, 0.3);
    var ang = app.clamp(off * 0.95 + app.rand(-0.06, 0.06), -1.05, 1.05);
    var sx = ball.vx > 0 ? -1 : 1;
    ball.vx = sx * sp * Math.cos(ang);
    ball.vy = sp * Math.sin(ang);
    rally++;
    hitFlash = 0.14;
  }

  function point(serveDir) {
    app.setScore(pScore * 100);
    app.setHUD('你 ' + pScore + ' : ' + aScore + ' AI');
    if (pScore >= WIN_PTS) {
      app.win('你以 ' + pScore + ' : ' + aScore + ' 赢下比赛！');
      return;
    }
    if (aScore >= WIN_PTS) {
      app.gameOver('AI 以 ' + aScore + ' : ' + pScore + ' 获胜');
      return;
    }
    app.Sfx.coin();
    serve(0.9, serveDir);
  }

  /* ---------------- 更新 ---------------- */
  function update(dt) {
    if (hitFlash > 0) hitFlash -= dt;

    // 玩家挡板：键盘
    var k = (keys.up ? -1 : 0) + (keys.down ? 1 : 0);
    if (k) playerY += k * 430 * dt;
    playerY = app.clamp(playerY, PH / 2, H - PH / 2);

    // AI 挡板（带一点瞄点误差，避免变成永不失球）
    if (aiWobT <= 0) { aiWob = app.rand(-20, 20); aiWobT = app.rand(0.5, 1.1); }
    aiWobT -= dt;
    var aiTarget = ball.vx > 0 && timer <= 0 ? ball.y + aiWob : H / 2;
    var step = 258 * dt;
    var diff = aiTarget - aiY;
    aiY += app.clamp(diff, -step, step);
    aiY = app.clamp(aiY, PH / 2, H - PH / 2);

    if (timer > 0) {
      timer -= dt;
      if (timer <= 0) launch();
      return;
    }

    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    // 上下墙
    if (ball.y < R) { ball.y = R; ball.vy = Math.abs(ball.vy); app.Sfx.beep(300, 0.03, 'square', 0.03); }
    if (ball.y > H - R) { ball.y = H - R; ball.vy = -Math.abs(ball.vy); app.Sfx.beep(300, 0.03, 'square', 0.03); }

    // 左挡板
    if (ball.vx < 0 && ball.x - R <= MARGIN + PW && ball.x > MARGIN - R &&
        Math.abs(ball.y - playerY) <= PH / 2 + R) {
      ball.x = MARGIN + PW + R;
      bounce(playerY);
      app.Sfx.pop();
    }
    // 右挡板
    if (ball.vx > 0 && ball.x + R >= W - MARGIN - PW && ball.x < W - MARGIN + R &&
        Math.abs(ball.y - aiY) <= PH / 2 + R) {
      ball.x = W - MARGIN - PW - R;
      bounce(aiY);
      app.Sfx.pop();
    }

    // 得分
    if (ball.x < -R) { aScore++; point(-1); }
    else if (ball.x > W + R) { pScore++; point(1); }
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
    g.addColorStop(0, '#0a1024');
    g.addColorStop(1, '#070b16');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // 中线
    c.strokeStyle = 'rgba(255,255,255,.13)';
    c.lineWidth = 2;
    c.setLineDash([9, 12]);
    c.beginPath(); c.moveTo(W / 2, 8); c.lineTo(W / 2, H - 8); c.stroke();
    c.setLineDash([]);

    // 大比分
    c.font = 'bold 44px system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = 'rgba(255,255,255,.09)';
    c.fillText(String(pScore), W / 2 - 70, 54);
    c.fillText(String(aScore), W / 2 + 70, 54);

    // 挡板
    c.fillStyle = '#4ade80';
    roundRect(c, MARGIN, playerY - PH / 2, PW, PH, 5);
    c.fill();
    c.fillStyle = hitFlash > 0 ? '#ffffff' : '#f87171';
    roundRect(c, W - MARGIN - PW, aiY - PH / 2, PW, PH, 5);
    c.fill();

    // 球
    if (ball) {
      c.fillStyle = 'rgba(255,255,255,.16)';
      c.beginPath(); c.arc(ball.x, ball.y, R + 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fde68a';
      c.beginPath(); c.arc(ball.x, ball.y, R, 0, Math.PI * 2); c.fill();
    }

    // 提示
    c.font = '13px system-ui, sans-serif';
    c.fillStyle = 'rgba(255,255,255,.42)';
    if (timer > 0 && pScore + aScore === 0) c.fillText('↑↓ / W S 或拖动鼠标控制挡板', W / 2, H - 18);
    else if (timer > 0) c.fillText('准备发球… 第 ' + (pScore + aScore + 1) + ' 球', W / 2, H - 18);
    else if (rally >= 4) c.fillText('连续对拉 ' + rally + ' 次！', W / 2, H - 18);
  }

  /* ---------------- 输入 ---------------- */
  var keys = { up: false, down: false };

  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = true;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = true;
  });
  app.onKeyUp(function (e) {
    var k = e.key;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') keys.up = false;
    else if (k === 'ArrowDown' || k === 's' || k === 'S') keys.down = false;
  });

  app.onPointer(function (p) {
    if (p.type === 'up') return;
    playerY = app.clamp(p.y, PH / 2, H - PH / 2);
    // 拖动时以指针为准，取消键盘长按状态
    keys.up = keys.down = false;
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
