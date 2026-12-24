/* ============================================================
   塔防 tower-defense · Canvas 实时
   ------------------------------------------------------------
   - 固定蛇形路径（格子组成的折线），敌人按波次沿路径前进
   - 点击路径旁的空地建塔（60 金币），塔自动攻击射程内最靠前的敌人
   - 击杀得金币 + 分数；敌人走到终点扣 1 生命；生命为 0 结束
   - 通过全部 8 波即通关；所有循环/集合规模均有上限
   ============================================================ */
(function () {
  'use strict';

  var COLS = 12, ROWS = 9, CELL = 44;
  var W = COLS * CELL, H = ROWS * CELL;        // 528 x 396

  var COST = 60, DMG = 16, COOL = 0.7, RANGE = 2.2 * CELL;
  var START_GOLD = 150, START_LIFE = 20;

  var app = MG.mount({
    id: 'tower-defense',
    title: '塔防',
    emoji: '🛡️',
    canvas: { width: W, height: H },
    help: [
      '点击（触摸）<b>路径旁的空地</b>建造箭塔，每座 <b>60</b> 金币',
      '塔自动攻击射程内最靠前的敌人，击杀获得金币与分数',
      '敌人走到终点会扣 <b>1 点生命</b>，生命归零即失败',
      '共 <b>8 波</b>，守住全部波次就通关；开局与每波之间有准备时间'
    ]
  });
  app.canvas.classList.add('gtd-canvas');

  /* ---------------- 路径 ---------------- */
  var WAY = [[-1, 1], [10, 1], [10, 3], [1, 3], [1, 5], [10, 5], [10, 7], [12, 7]];

  var pathPx = [], segLen = [], totalLen = 0, blocked = {}, exitPx = { x: 0, y: 0 };

  function buildPath() {
    pathPx = [];
    var i, dx, dy, d;
    for (i = 0; i < WAY.length; i++) pathPx.push({ x: WAY[i][0] * CELL + CELL / 2, y: WAY[i][1] * CELL + CELL / 2 });
    segLen = [];
    totalLen = 0;
    for (i = 1; i < pathPx.length; i++) {
      dx = pathPx[i].x - pathPx[i - 1].x;
      dy = pathPx[i].y - pathPx[i - 1].y;
      d = Math.sqrt(dx * dx + dy * dy);
      segLen.push(d);
      totalLen += d;
    }
    blocked = {};
    for (i = 1; i < WAY.length; i++) {
      var a = WAY[i - 1], b = WAY[i];
      var sc = a[0] === b[0] ? 0 : (b[0] > a[0] ? 1 : -1);
      var sr = a[1] === b[1] ? 0 : (b[1] > a[1] ? 1 : -1);
      var c = a[0], r = a[1], guard = 0;
      while (guard++ < 64) {
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) blocked[r * COLS + c] = 1;
        if (c === b[0] && r === b[1]) break;
        c += sc;
        r += sr;
      }
    }
    var last = pathPx[pathPx.length - 1];
    exitPx = { x: Math.min(last.x, W - 18), y: last.y };
  }

  function posAt(d) {
    if (d <= 0) return { x: pathPx[0].x, y: pathPx[0].y };
    var acc = 0, i, t;
    for (i = 0; i < segLen.length; i++) {
      if (d <= acc + segLen[i]) {
        t = segLen[i] ? (d - acc) / segLen[i] : 0;
        return {
          x: pathPx[i].x + (pathPx[i + 1].x - pathPx[i].x) * t,
          y: pathPx[i].y + (pathPx[i + 1].y - pathPx[i].y) * t
        };
      }
      acc += segLen[i];
    }
    return { x: exitPx.x, y: exitPx.y };
  }

  /* ---------------- 波次 ---------------- */
  var WAVES = [];
  (function () {
    for (var i = 0; i < 8; i++) {
      WAVES.push({
        count: 4 + i * 2,
        hp: 22 + i * 14,
        speed: (1.25 + i * 0.06) * CELL,
        reward: 8 + i
      });
    }
  })();

  /* ---------------- 状态 ---------------- */
  var gold, life, wave, toSpawn, spawnCd, prep, waveActive;
  var enemies, towers, beams, kills, score, over, hover;

  function reset() {
    buildPath();
    gold = START_GOLD;
    life = START_LIFE;
    wave = 0;
    toSpawn = 0;
    spawnCd = 0;
    prep = 6;
    waveActive = false;
    enemies = [];
    towers = [];
    beams = [];
    kills = 0;
    score = 0;
    over = false;
    hover = null;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function updateHUD() {
    app.setHUD('金币 ' + gold + ' · 生命 ' + life + ' · 波次 ' + Math.min(wave + 1, WAVES.length) + '/' + WAVES.length +
      ' · 击杀 ' + kills);
  }

  function finish(isWin) {
    if (over) return;
    over = true;
    if (isWin) {
      score += life * 20;
      app.setScore(score);
      app.win('守住了全部 ' + WAVES.length + ' 波！剩余生命 ' + life + '，得分 ' + score);
    } else {
      app.gameOver('基地被攻破了… 坚持到第 ' + Math.min(wave + 1, WAVES.length) + ' 波，得分 ' + score);
    }
  }

  /* ---------------- 建造 ---------------- */
  function towerAt(c, r) {
    for (var i = 0; i < towers.length; i++) if (towers[i].c === c && towers[i].r === r) return towers[i];
    return null;
  }

  function tryBuild(c, r) {
    if (over || !app.isRunning()) return;
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;
    if (blocked[r * COLS + c]) { app.toast('敌人的路径上不能建塔'); app.Sfx.hit(); return; }
    if (towerAt(c, r)) { app.toast('这里已经有塔了'); return; }
    if (gold < COST) { app.toast('金币不足，需要 ' + COST + ' 金币'); app.Sfx.hit(); return; }
    gold -= COST;
    towers.push({ c: c, r: r, x: c * CELL + CELL / 2, y: r * CELL + CELL / 2, cd: 0 });
    app.Sfx.coin();
    updateHUD();
  }

  /* ---------------- 波次/敌人 ---------------- */
  function spawnEnemy() {
    var w = WAVES[wave];
    if (!w) return;
    enemies.push({ d: 0, hp: w.hp, max: w.hp, speed: w.speed, reward: w.reward, dead: false });
  }

  function updateWaves(dt) {
    if (!waveActive) {
      prep -= dt;
      if (prep <= 0) {
        if (wave >= WAVES.length) { finish(true); return; }
        waveActive = true;
        toSpawn = WAVES[wave].count;
        spawnCd = 0;
        prep = 0;
      }
      return;
    }

    if (toSpawn > 0) {
      spawnCd -= dt;
      if (spawnCd <= 0) { spawnEnemy(); toSpawn--; spawnCd = 0.7; }
    } else if (!enemies.length) {
      wave++;
      waveActive = false;
      if (wave >= WAVES.length) { finish(true); return; }
      prep = 5;
      app.Sfx.pop();
    }
  }

  function updateEnemies(dt) {
    var i, e, p;
    for (i = 0; i < enemies.length; i++) {
      e = enemies[i];
      if (e.dead) continue;
      e.d += e.speed * dt;
      if (e.d >= totalLen) {
        e.dead = true;
        life--;
        app.Sfx.hit();
        updateHUD();
        if (life <= 0) { finish(false); return; }
      }
    }
    if (enemies.length) {
      enemies = enemies.filter(function (x) { return !x.dead; });
    }
  }

  function updateTowers(dt) {
    var i, j, t, e, p, best, bestD, dx, dy, bp;
    for (i = 0; i < towers.length; i++) {
      t = towers[i];
      t.cd -= dt;
      if (t.cd > 0) continue;

      best = null;
      bestD = -1;
      for (j = 0; j < enemies.length; j++) {
        e = enemies[j];
        if (e.dead) continue;
        p = posAt(e.d);
        dx = p.x - t.x;
        dy = p.y - t.y;
        if (dx * dx + dy * dy <= RANGE * RANGE && e.d > bestD) { best = e; bestD = e.d; }
      }
      if (!best) continue;

      bp = posAt(best.d);
      best.hp -= DMG;
      t.cd = COOL;
      beams.push({ x1: t.x, y1: t.y, x2: bp.x, y2: bp.y, t: 0.12 });

      if (best.hp <= 0) {
        best.dead = true;
        kills++;
        gold += best.reward;
        score += best.reward * 2 + 8;
        app.setScore(score);
        app.Sfx.coin();
        updateHUD();
      }
    }

    for (i = beams.length - 1; i >= 0; i--) {
      beams[i].t -= dt;
      if (beams[i].t <= 0) beams.splice(i, 1);
    }
    if (enemies.length) enemies = enemies.filter(function (x) { return !x.dead; });
  }

  function update(dt) {
    if (over) return;
    updateWaves(dt);
    if (over) return;
    updateEnemies(dt);
    if (over) return;
    updateTowers(dt);
  }

  /* ---------------- 绘制 ---------------- */
  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function draw() {
    var g = app.ctx;
    if (!g) return;
    var i, j, c, r, x, y;

    g.fillStyle = '#0a0f1f';
    g.fillRect(0, 0, W, H);

    /* 可建造的草地格 */
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (blocked[r * COLS + c]) continue;
        g.fillStyle = ((r + c) % 2 === 0) ? 'rgba(34, 197, 94, .07)' : 'rgba(34, 197, 94, .045)';
        g.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
      }
    }

    /* 路径 */
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (!blocked[r * COLS + c]) continue;
        g.fillStyle = '#2b3a5f';
        g.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
      }
    }
    g.strokeStyle = 'rgba(148, 163, 184, .45)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(pathPx[0].x, pathPx[0].y);
    for (i = 1; i < pathPx.length; i++) g.lineTo(pathPx[i].x, pathPx[i].y);
    g.stroke();

    /* 入口 / 基地 */
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '18px system-ui, "PingFang SC", sans-serif';
    g.fillText('👾', 12, pathPx[0].y);
    g.font = '20px system-ui, "PingFang SC", sans-serif';
    g.fillText('🏠', exitPx.x - 4, exitPx.y);

    /* 悬停预览 */
    if (hover && !over && app.isRunning()) {
      var ok = !blocked[hover.r * COLS + hover.c] && !towerAt(hover.c, hover.r) && gold >= COST;
      g.beginPath();
      g.arc(hover.c * CELL + CELL / 2, hover.r * CELL + CELL / 2, RANGE, 0, Math.PI * 2);
      g.fillStyle = ok ? 'rgba(34, 197, 94, .10)' : 'rgba(239, 68, 68, .10)';
      g.fill();
      g.lineWidth = 1.5;
      g.strokeStyle = ok ? 'rgba(34, 197, 94, .5)' : 'rgba(239, 68, 68, .5)';
      g.stroke();

      if (!blocked[hover.r * COLS + hover.c]) {
        g.fillStyle = ok ? 'rgba(34, 197, 94, .35)' : 'rgba(239, 68, 68, .35)';
        g.fillRect(hover.c * CELL + 2, hover.r * CELL + 2, CELL - 4, CELL - 4);
      }
    }

    /* 塔 */
    for (i = 0; i < towers.length; i++) {
      x = towers[i].x;
      y = towers[i].y;
      roundRect(g, x - 17, y - 17, 34, 34, 9);
      g.fillStyle = '#3b4a7a';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = '#22d3ee';
      g.stroke();
      g.font = '19px system-ui, "PingFang SC", sans-serif';
      g.fillStyle = '#ffffff';
      g.fillText('🏹', x, y + 1);
    }

    /* 敌人 */
    for (i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (e.dead) continue;
      var p = posAt(e.d);
      var ratio = Math.max(0, e.hp / e.max);
      g.beginPath();
      g.arc(p.x, p.y, 11, 0, Math.PI * 2);
      g.fillStyle = ratio > 0.6 ? '#f87171' : (ratio > 0.3 ? '#fbbf24' : '#a78bfa');
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = 'rgba(0,0,0,.4)';
      g.stroke();

      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillRect(p.x - 12, p.y - 19, 24, 4);
      g.fillStyle = '#4ade80';
      g.fillRect(p.x - 12, p.y - 19, 24 * ratio, 4);
    }

    /* 攻击特效 */
    g.lineWidth = 2.4;
    for (i = 0; i < beams.length; i++) {
      var b = beams[i];
      g.strokeStyle = 'rgba(34, 211, 238, ' + Math.max(0, b.t / 0.12).toFixed(3) + ')';
      g.beginPath();
      g.moveTo(b.x1, b.y1);
      g.lineTo(b.x2, b.y2);
      g.stroke();
    }

    /* 顶部信息条 */
    var info;
    if (over) info = '对局结束';
    else if (!waveActive) info = '第 ' + Math.min(wave + 1, WAVES.length) + '/' + WAVES.length + ' 波 · ' + Math.max(0, prep).toFixed(1) + 's 后出发';
    else info = '第 ' + (wave + 1) + '/' + WAVES.length + ' 波 · 剩余 ' + (enemies.length + toSpawn) + ' 只';

    g.font = '600 13px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif';
    var tw = g.measureText(info).width;
    roundRect(g, 8, 7, tw + 18, 24, 8);
    g.fillStyle = 'rgba(6, 10, 22, .72)';
    g.fill();
    g.strokeStyle = 'rgba(99, 102, 241, .6)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = '#e8ecff';
    g.textAlign = 'left';
    g.fillText(info, 17, 20);
    g.textAlign = 'center';
  }

  /* ---------------- 输入 ---------------- */
  function cellAt(x, y) {
    var c = Math.floor(x / CELL), r = Math.floor(y / CELL);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return null;
    return { c: c, r: r };
  }

  app.onPointer(function (p) {
    var cell = cellAt(p.x, p.y);
    if (p.type === 'move') { hover = cell; return; }
    if (p.type === 'down') {
      hover = cell;
      if (!cell) return;
      tryBuild(cell.c, cell.r);
      draw();
    }
  });

  app.onKey(function (e) {
    if (!app.isRunning() || over) return;
    /* 键盘 1-9：在光标（悬停）位置附近快速建塔的备用入口 */
    if (e.key === 'Enter' && hover) tryBuild(hover.c, hover.r);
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
