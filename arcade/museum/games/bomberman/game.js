/* ============================================================
   炸弹人 bomberman · Canvas 迷宫实时类（13 × 11）
   所有计时（炸弹引信、爆炸、无敌、AI 步进）都由 setStep 的 dt 驱动
   ============================================================ */
(function () {
  'use strict';

  var COLS = 13, ROWS = 11, CELL = 32;
  var W = COLS * CELL, H = ROWS * CELL;

  var FUSE = 2.2;          // 炸弹引信（秒）
  var BLAST = 0.4;         // 火焰持续时间（秒）
  var RANGE = 2;           // 爆炸范围（格）
  var STEP_T = 0.13;       // 玩家每走一格的时间
  var ENEMY_T = 0.45;      // 敌人每走一格的时间
  var LIVES = 3;
  var ENEMY_N = 3;

  var DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];

  var app = MG.mount({
    id: 'bomberman',
    title: '炸弹人',
    emoji: '💣',
    canvas: { width: W, height: H },
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动，触摸用屏幕方向键',
      '<kbd>空格</kbd> 或 <b>💣</b> 按钮放置炸弹，引信 2 秒后十字爆炸',
      '爆炸可以炸毁软墙（+10 分）与敌人（+200 分），硬墙无法破坏',
      '清除全部敌人即通关；被炸到或撞到敌人会损失一条生命（共 ' + LIVES + ' 条）'
    ]
  });

  var hard, soft, bombs, flames, enemies, player, lives, score, over;
  var pressed, lastHud;

  /* ---------------- 触摸方向键 ---------------- */
  app.stage.classList.add('bmb-stage');

  var ctrl = document.createElement('div');
  ctrl.className = 'bmb-ctrl';
  var dpad = document.createElement('div');
  dpad.className = 'bmb-dpad';

  var layout = [
    [null, 'up', null],
    ['left', 'bomb', 'right'],
    [null, 'down', null]
  ];
  layout.forEach(function (row) {
    row.forEach(function (key) {
      if (!key) {
        var gap = document.createElement('div');
        gap.className = 'bmb-empty';
        dpad.appendChild(gap);
        return;
      }
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bmb-btn' + (key === 'bomb' ? ' bomb' : '');
      b.textContent = key === 'bomb' ? '💣' : ({ up: '▲', down: '▼', left: '◀', right: '▶' })[key];
      if (key === 'bomb') {
        b.addEventListener('pointerdown', function (e) { e.preventDefault(); placeBomb(); });
      } else {
        bindDirButton(b, key);
      }
      dpad.appendChild(b);
    });
  });
  ctrl.appendChild(dpad);
  app.stage.appendChild(ctrl);

  function bindDirButton(btn, name) {
    var down = function () { btn.classList.add('held'); pressDir(name); };
    var up = function () { btn.classList.remove('held'); releaseDir(name); };
    btn.addEventListener('pointerdown', function (e) { e.preventDefault(); down(); });
    btn.addEventListener('pointerup', function (e) { e.preventDefault(); up(); });
    btn.addEventListener('pointerleave', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  /* ---------------- 地图 ---------------- */
  function genMap() {
    var cands = [], attempt = 0, x, y;
    while (attempt++ < 30) {
      hard = []; soft = [];
      for (x = 0; x < COLS; x++) {
        hard[x] = []; soft[x] = [];
        for (y = 0; y < ROWS; y++) {
          // 外围一圈是不可破坏的硬墙，内部每隔一格再放一根硬柱
          hard[x][y] = (x === 0 || y === 0 || x === COLS - 1 || y === ROWS - 1) ||
                       (x % 2 === 0 && y % 2 === 0);
          soft[x][y] = false;
        }
      }
      for (x = 1; x < COLS - 1; x++) {
        for (y = 1; y < ROWS - 1; y++) {
          if (hard[x][y]) continue;
          if (x <= 2 && y <= 2) continue;               // 出生区保持通畅
          if (Math.random() < 0.55) soft[x][y] = true;
        }
      }
      cands = [];
      for (x = 1; x < COLS - 1; x++) {
        for (y = 1; y < ROWS - 1; y++) {
          if (hard[x][y] || soft[x][y]) continue;
          if (Math.abs(x - 1) + Math.abs(y - 1) < 8) continue;
          cands.push({ x: x, y: y });
        }
      }
      if (cands.length >= ENEMY_N) break;
    }
    return app.shuffle(cands).slice(0, ENEMY_N);
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    var spots = genMap();
    player = { x: 1, y: 1, cd: 0, invuln: 1.2 };
    enemies = spots.map(function (s) { return { x: s.x, y: s.y, cd: app.rand(0.2, 0.6), dir: -1 }; });
    bombs = [];
    flames = [];
    pressed = [];
    lastHud = '';
    lives = LIVES;
    score = 0;
    over = false;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function updateHUD() {
    var hearts = '';
    for (var i = 0; i < lives; i++) hearts += '❤️';
    for (var k = lives; k < LIVES; k++) hearts += '🖤';
    var line = hearts + ' · 剩余敌人 ' + enemies.length;
    if (line !== lastHud) { lastHud = line; app.setHUD(line); }
  }

  /* ---------------- 输入 ---------------- */
  function pressDir(name) {
    releaseDir(name);
    pressed.push(name);
  }
  function releaseDir(name) {
    var i = pressed.indexOf(name);
    if (i >= 0) pressed.splice(i, 1);
  }
  function desiredDir() {
    if (!pressed.length) return null;
    var name = pressed[pressed.length - 1];
    if (name === 'up') return DIRS[0];
    if (name === 'right') return DIRS[1];
    if (name === 'down') return DIRS[2];
    return DIRS[3];
  }

  var KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right'
  };

  app.onKey(function (e) {
    var name = KEYMAP[e.code];
    if (name) { pressDir(name); return; }
    if (e.code === 'Space' || e.key === ' ') {
      if (!e.repeat) placeBomb();
    }
  });

  app.onKeyUp(function (e) {
    var name = KEYMAP[e.code];
    if (name) releaseDir(name);
  });

  /* ---------------- 规则 ---------------- */
  function walkable(x, y) {
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return false;
    return !hard[x][y] && !soft[x][y];
  }

  function flameAt(x, y) {
    for (var i = 0; i < flames.length; i++) {
      if (flames[i].x === x && flames[i].y === y) return true;
    }
    return false;
  }

  function bombIndex(x, y) {
    for (var i = 0; i < bombs.length; i++) {
      if (bombs[i].x === x && bombs[i].y === y) return i;
    }
    return -1;
  }

  function placeBomb() {
    if (!app.isRunning() || over) return;
    if (bombs.length >= 1) return;
    if (bombIndex(player.x, player.y) >= 0) return;
    bombs.push({ x: player.x, y: player.y, t: FUSE });
    app.Sfx.beep(180, 0.08, 'square', 0.05);
  }

  function addScore(n) {
    score += n;
    app.setScore(score);
  }

  function explode(first) {
    var queue = [first];
    var guard = 0;
    while (queue.length && guard++ < 64) {
      var b = queue.shift();
      var cells = [{ x: b.x, y: b.y }];
      for (var d = 0; d < DIRS.length; d++) {
        for (var i = 1; i <= RANGE; i++) {
          var nx = b.x + DIRS[d].x * i;
          var ny = b.y + DIRS[d].y * i;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) break;
          if (hard[nx][ny]) break;
          cells.push({ x: nx, y: ny });
          if (soft[nx][ny]) { soft[nx][ny] = false; addScore(10); break; }
          var idx = bombIndex(nx, ny);
          if (idx >= 0) queue.push(bombs.splice(idx, 1)[0]);
        }
      }
      for (var k = 0; k < cells.length; k++) {
        flames.push({ x: cells[k].x, y: cells[k].y, t: BLAST });
        blastHit(cells[k].x, cells[k].y);
      }
    }
    app.Sfx.hit();
  }

  function blastHit(x, y) {
    var i;
    for (i = enemies.length - 1; i >= 0; i--) {
      if (enemies[i].x === x && enemies[i].y === y) {
        enemies.splice(i, 1);
        addScore(200);
        app.Sfx.coin();
      }
    }
    if (player.x === x && player.y === y) hurt();
    updateHUD();
  }

  function hurt() {
    if (over || player.invuln > 0) return;
    lives--;
    app.Sfx.lose();
    if (lives <= 0) {
      over = true;
      updateHUD();
      app.gameOver('生命耗尽，还剩 ' + enemies.length + ' 个敌人');
      return;
    }
    player.x = 1;
    player.y = 1;
    player.cd = 0;
    player.invuln = 2;
    app.toast('被击中！剩余生命 ' + lives);
    updateHUD();
  }

  function moveEnemy(e) {
    var opts = [], i;
    for (i = 0; i < DIRS.length; i++) {
      var nx = e.x + DIRS[i].x, ny = e.y + DIRS[i].y;
      if (walkable(nx, ny) && !flameAt(nx, ny)) opts.push(i);
    }
    if (!opts.length) return;
    var pick = opts[0];
    if (Math.random() < 0.65) {
      var best = 1e9;
      for (i = 0; i < opts.length; i++) {
        var d = opts[i];
        var dist = Math.abs(e.x + DIRS[d].x - player.x) + Math.abs(e.y + DIRS[d].y - player.y);
        if (dist < best) { best = dist; pick = d; }
      }
    } else {
      pick = app.choice(opts);
    }
    if (opts.length > 1 && e.dir >= 0 && pick === (e.dir + 2) % 4) {
      for (i = 0; i < opts.length; i++) {
        if (opts[i] !== pick) { pick = opts[i]; break; }
      }
    }
    e.dir = pick;
    e.x += DIRS[pick].x;
    e.y += DIRS[pick].y;
  }

  function update(dt) {
    if (over) return;
    var i, b;

    // 玩家
    player.cd -= dt;
    if (player.invuln > 0) player.invuln -= dt;
    if (player.cd <= 0) {
      var d = desiredDir();
      if (d) {
        var nx = player.x + d.x, ny = player.y + d.y;
        if (walkable(nx, ny)) {
          player.x = nx;
          player.y = ny;
          player.cd = STEP_T;
        } else {
          player.cd = 0.06;
        }
      }
    }

    // 敌人
    for (i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      e.cd -= dt;
      if (e.cd <= 0) { e.cd = ENEMY_T; moveEnemy(e); }
    }

    // 炸弹
    for (i = bombs.length - 1; i >= 0; i--) {
      if (i >= bombs.length) continue;   // 该炸弹可能已被连锁引爆移除
      bombs[i].t -= dt;
      if (bombs[i].t <= 0) explode(bombs.splice(i, 1)[0]);
      if (over) return;
    }

    // 火焰
    for (i = flames.length - 1; i >= 0; i--) {
      flames[i].t -= dt;
      if (flames[i].t <= 0) flames.splice(i, 1);
    }

    // 撞到敌人 / 走进火焰
    for (i = 0; i < enemies.length; i++) {
      if (enemies[i].x === player.x && enemies[i].y === player.y) hurt();
      else if (flameAt(enemies[i].x, enemies[i].y)) {
        enemies.splice(i, 1);
        addScore(200);
        app.Sfx.coin();
        i--;
      }
      if (over) return;
    }
    if (player.invuln <= 0 && flameAt(player.x, player.y)) hurt();

    if (!over && enemies.length === 0) {
      over = true;
      updateHUD();
      app.win('全部敌人清除！得分 ' + score);
      return;
    }
    updateHUD();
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
    if (!c || !hard) return;
    var x, y, i;

    c.fillStyle = '#0b1020';
    c.fillRect(0, 0, W, H);

    for (x = 0; x < COLS; x++) {
      for (y = 0; y < ROWS; y++) {
        var px = x * CELL, py = y * CELL;
        if (hard[x][y]) {
          c.fillStyle = ((x + y) % 2) ? '#3b4a72' : '#334066';
          roundRect(c, px + 1, py + 1, CELL - 2, CELL - 2, 4);
          c.fill();
          c.fillStyle = 'rgba(255,255,255,.10)';
          c.fillRect(px + 4, py + 4, CELL - 8, 3);
        } else if (soft[x][y]) {
          c.fillStyle = '#8a5a2b';
          roundRect(c, px + 1, py + 1, CELL - 2, CELL - 2, 4);
          c.fill();
          c.strokeStyle = 'rgba(0,0,0,.28)';
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(px + 1, py + CELL / 2);
          c.lineTo(px + CELL - 1, py + CELL / 2);
          c.moveTo(px + CELL / 2, py + 1);
          c.lineTo(px + CELL / 2, py + CELL / 2);
          c.moveTo(px + CELL / 4, py + CELL / 2);
          c.lineTo(px + CELL / 4, py + CELL - 1);
          c.moveTo(px + CELL * 0.75, py + 1);
          c.lineTo(px + CELL * 0.75, py + CELL / 2);
          c.stroke();
        } else {
          c.fillStyle = ((x + y) % 2) ? '#111b33' : '#0e1730';
          c.fillRect(px, py, CELL, CELL);
        }
      }
    }

    // 炸弹
    for (i = 0; i < bombs.length; i++) {
      var b = bombs[i];
      var cx = b.x * CELL + CELL / 2, cy = b.y * CELL + CELL / 2;
      var pulse = b.t < 0.6 ? 1 + Math.sin(b.t * 40) * 0.12 : 1;
      c.fillStyle = '#0d0d12';
      c.beginPath();
      c.arc(cx, cy, CELL * 0.32 * pulse, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(cx, cy - CELL * 0.3);
      c.quadraticCurveTo(cx + 6, cy - CELL * 0.5, cx + 9, cy - CELL * 0.36);
      c.stroke();
      c.fillStyle = (Math.floor(b.t * 8) % 2) ? '#fbbf24' : '#fef08a';
      c.beginPath();
      c.arc(cx + 9, cy - CELL * 0.36, 2.6, 0, Math.PI * 2);
      c.fill();
    }

    // 火焰
    for (i = 0; i < flames.length; i++) {
      var f = flames[i];
      var a = Math.max(0, Math.min(1, f.t / BLAST));
      c.globalAlpha = 0.35 + a * 0.6;
      c.fillStyle = a > 0.5 ? '#fde047' : '#f97316';
      roundRect(c, f.x * CELL + 2, f.y * CELL + 2, CELL - 4, CELL - 4, 7);
      c.fill();
      c.globalAlpha = 1;
    }

    // 玩家
    if (player.invuln > 0 && Math.floor(player.invuln * 12) % 2 === 0) {
      c.globalAlpha = 0.35;
    }
    var ppx = player.x * CELL, ppy = player.y * CELL;
    c.fillStyle = '#38bdf8';
    roundRect(c, ppx + 4, ppy + 4, CELL - 8, CELL - 8, 9);
    c.fill();
    c.fillStyle = '#0b1020';
    c.beginPath(); c.arc(ppx + CELL * 0.38, ppy + CELL * 0.44, 2.6, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(ppx + CELL * 0.62, ppy + CELL * 0.44, 2.6, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;

    // 敌人
    for (i = 0; i < enemies.length; i++) {
      var en = enemies[i];
      var ex = en.x * CELL, ey = en.y * CELL;
      c.fillStyle = '#c084fc';
      c.beginPath();
      c.arc(ex + CELL / 2, ey + CELL / 2 + 1, CELL * 0.33, Math.PI, 0);
      c.lineTo(ex + CELL * 0.83, ey + CELL * 0.78);
      c.lineTo(ex + CELL * 0.62, ey + CELL * 0.68);
      c.lineTo(ex + CELL * 0.5, ey + CELL * 0.8);
      c.lineTo(ex + CELL * 0.38, ey + CELL * 0.68);
      c.lineTo(ex + CELL * 0.17, ey + CELL * 0.78);
      c.closePath();
      c.fill();
      c.fillStyle = '#1b1030';
      c.beginPath(); c.arc(ex + CELL * 0.39, ey + CELL * 0.44, 2.6, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex + CELL * 0.61, ey + CELL * 0.44, 2.6, 0, Math.PI * 2); c.fill();
    }
  }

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
