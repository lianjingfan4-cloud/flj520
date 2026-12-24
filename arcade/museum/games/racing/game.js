/* ============================================================
   赛车 racing · Canvas 实时类参考
   俯视三车道公路，玩家车在底部躲避上方驶来的车辆；
   速度随距离递增，撞车结束，分数 = 行驶距离。
   ============================================================ */
(function () {
  'use strict';

  var W = 420, H = 620;
  var LANES = 3;
  var ROAD_X = 60, ROAD_W = W - ROAD_X * 2;
  var LANE_W = ROAD_W / LANES;
  var CAR_W = 44, CAR_H = 78;
  var PLAYER_Y = H - 160;
  var LANE_SPEED = 420;            // 变道横向速度
  var TAU = Math.PI * 2;
  var ENEMY_COLORS = ['#60a5fa', '#a78bfa', '#fbbf24', '#34d399', '#f472b6'];

  var app = MG.mount({
    id: 'racing',
    title: '赛车',
    emoji: '🏎️',
    canvas: { width: W, height: H },
    help: [
      '方向键 ←→ / <kbd>A</kbd><kbd>D</kbd> 变道躲避来车',
      '触屏：点击画面左 / 右半边即可变道',
      '车速越来越快，撞车即结束',
      '分数 = 行驶距离（米）'
    ]
  });

  var car, enemies, lane, speed, dist, spawnLeft, dead, roadScroll, shake;

  function laneCenter(i) {
    return ROAD_X + LANE_W * (i + 0.5);
  }

  function reset() {
    lane = 1;
    car = { x: laneCenter(1), y: PLAYER_Y, w: CAR_W, h: CAR_H };
    enemies = [];
    speed = 260;
    dist = 0;
    spawnLeft = 320;
    dead = false;
    roadScroll = 0;
    shake = 0;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('行驶 0 米');
  }

  function spawnCar() {
    // 挑选一条「顶部附近没有车」的车道，保证永远有可通行空间
    var free = [];
    for (var i = 0; i < LANES; i++) {
      var ok = true;
      for (var j = 0; j < enemies.length; j++) {
        if (enemies[j].lane === i && enemies[j].y < 180) { ok = false; break; }
      }
      if (ok) free.push(i);
    }
    if (!free.length) { spawnLeft = 160; return; }

    var l = app.choice(free);
    var e = {
      lane: l,
      x: laneCenter(l),
      y: -CAR_H - 20,
      w: CAR_W,
      h: CAR_H,
      c: app.choice(ENEMY_COLORS),
      rel: speed * app.rand(0.42, 0.78)   // 相对玩家的接近速度
    };
    enemies.push(e);

    // 高速时偶尔再来一辆（不同车道），但至少留一条空道
    if (free.length >= 2 && speed > 420 && Math.random() < 0.35) {
      var l2 = app.choice(free.filter(function (v) { return v !== l; }));
      enemies.push({
        lane: l2, x: laneCenter(l2), y: -CAR_H - 20 - app.rand(0, 60),
        w: CAR_W, h: CAR_H, c: app.choice(ENEMY_COLORS), rel: speed * app.rand(0.4, 0.7)
      });
    }

    spawnLeft = Math.max(190, app.rand(300, 460) - (speed - 260) * 0.35);
  }

  /* ---------------- 逻辑 ---------------- */
  function update(dt) {
    if (dead) return;

    speed = 260 + Math.min(340, dist / 42);
    var move = speed * dt;
    dist += move;
    roadScroll = (roadScroll + move) % 80;
    if (shake > 0) shake = Math.max(0, shake - dt * 3);

    // 玩家变道（横向平滑移动）
    var targetX = laneCenter(lane);
    var dx = targetX - car.x;
    var step = LANE_SPEED * dt;
    if (Math.abs(dx) <= step) car.x = targetX;
    else car.x += (dx > 0 ? 1 : -1) * step;

    // 来车
    var keep = [];
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      e.y += e.rel * dt;
      if (e.y < H + 60) keep.push(e);
    }
    enemies = keep;

    spawnLeft -= move;
    if (spawnLeft <= 0) spawnCar();

    // 碰撞（内缩判定）
    for (i = 0; i < enemies.length; i++) {
      e = enemies[i];
      if (Math.abs(e.x - car.x) < (e.w + car.w) / 2 - 9 &&
          Math.abs(e.y - car.y) < (e.h + car.h) / 2 - 12) {
        dead = true;
        shake = 1;
        var meters = Math.floor(dist / 20);
        app.setScore(meters);
        app.setHUD('行驶 ' + meters + ' 米');
        app.Sfx.hit();
        app.gameOver('行驶 ' + meters + ' 米，得分 ' + meters);
        return;
      }
    }

    app.setScore(Math.floor(dist / 20));
    app.setHUD('行驶 ' + Math.floor(dist / 20) + ' 米');
  }

  function shift(d) {
    if (dead || !app.isRunning()) return;
    var nl = app.clamp(lane + d, 0, LANES - 1);
    if (nl === lane) return;
    lane = nl;
    app.Sfx.click();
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

  function drawCar(c, x, y, w, h, body, isPlayer) {
    // 轮胎
    c.fillStyle = '#0b1120';
    roundRect(c, x - w / 2 - 3, y - h / 2 + 10, 6, 18, 3); c.fill();
    roundRect(c, x + w / 2 - 3, y - h / 2 + 10, 6, 18, 3); c.fill();
    roundRect(c, x - w / 2 - 3, y + h / 2 - 28, 6, 18, 3); c.fill();
    roundRect(c, x + w / 2 - 3, y + h / 2 - 28, 6, 18, 3); c.fill();
    // 车身
    c.fillStyle = body;
    roundRect(c, x - w / 2, y - h / 2, w, h, 10); c.fill();
    // 挡风玻璃
    c.fillStyle = 'rgba(10,16,32,.75)';
    roundRect(c, x - w / 2 + 7, y - h / 2 + (isPlayer ? 13 : 14), w - 14, 20, 6); c.fill();
    roundRect(c, x - w / 2 + 7, y + h / 2 - (isPlayer ? 34 : 33), w - 14, 16, 6); c.fill();
    // 车灯
    c.fillStyle = isPlayer ? '#fef3c7' : '#fca5a5';
    c.fillRect(x - w / 2 + 6, y - h / 2 + 2, 8, 4);
    c.fillRect(x + w / 2 - 14, y - h / 2 + 2, 8, 4);
    if (isPlayer) {
      c.fillStyle = 'rgba(255,255,255,.5)';
      c.fillRect(x - w / 2 + 6, y + h / 2 - 5, 8, 4);
      c.fillRect(x + w / 2 - 14, y + h / 2 - 5, 8, 4);
    }
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;

    var ox = shake > 0 ? app.rand(-4, 4) * shake : 0;
    var oy = shake > 0 ? app.rand(-4, 4) * shake : 0;
    c.save();
    c.translate(ox, oy);

    // 路两侧
    c.fillStyle = '#0a1020';
    c.fillRect(-10, -10, W + 20, H + 20);

    // 路面
    c.fillStyle = '#1b2438';
    c.fillRect(ROAD_X, -10, ROAD_W, H + 20);
    // 路肩
    c.fillStyle = '#e2e8f0';
    c.fillRect(ROAD_X - 6, -10, 6, H + 20);
    c.fillRect(ROAD_X + ROAD_W, -10, 6, H + 20);

    // 车道虚线
    c.fillStyle = 'rgba(226,232,240,.55)';
    for (var i = 1; i < LANES; i++) {
      var lx = ROAD_X + LANE_W * i;
      for (var y = -80 + roadScroll; y < H + 80; y += 80) {
        c.fillRect(lx - 2, y, 4, 40);
      }
    }

    // 来车速度虚线
    c.strokeStyle = 'rgba(255,255,255,.10)';
    c.lineWidth = 2;
    for (i = 0; i < 8; i++) {
      var sy = ((i * 90 + roadScroll * 2.4) % (H + 120)) - 60;
      c.beginPath();
      c.moveTo(ROAD_X + 10, sy);
      c.lineTo(ROAD_X + 40, sy);
      c.moveTo(ROAD_X + ROAD_W - 40, sy);
      c.lineTo(ROAD_X + ROAD_W - 10, sy);
      c.stroke();
    }

    // 车辆
    for (i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      drawCar(c, e.x, e.y, e.w, e.h, e.c, false);
    }
    if (!dead || shake > 0) drawCar(c, car.x, car.y, car.w, car.h, '#ef4444', true);

    c.restore();

    // 顶部速度条
    var sp = app.clamp((speed - 260) / 340, 0, 1);
    c.fillStyle = 'rgba(255,255,255,.10)';
    c.fillRect(0, 0, W, 6);
    c.fillStyle = sp > 0.7 ? '#f87171' : '#22d3ee';
    c.fillRect(0, 0, W * sp, 6);
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') shift(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') shift(1);
  });

  app.onPointer(function (p) {
    if (p.type !== 'down') return;
    shift(p.x < W / 2 ? -1 : 1);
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
