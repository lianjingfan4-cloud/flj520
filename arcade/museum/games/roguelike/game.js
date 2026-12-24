/* ============================================================
   地牢探险 roguelike · 回合制地牢爬行
   程序化生成房间+走廊；撞怪战斗、捡药水/金币、下楼梯进入更深处。
   回合制：玩家每行动一次，怪物行动一次。
   ============================================================ */
(function () {
  'use strict';

  var MW = 32, MH = 20, TILE = 18;
  var W = MW * TILE, H = MH * TILE;
  var VIEW = 7; // 视野半径（切比雪夫距离）

  var app = MG.mount({
    id: 'roguelike',
    title: '地牢探险',
    emoji: '🗡️',
    canvas: { width: W, height: H },
    help: [
      '<kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd> 或 <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 移动一格',
      '走向怪物即攻击；走到 <b>⬇</b> 楼梯进入下一层',
      '捡 <b>🧪</b> 回血、捡 <b>💰</b> 加分；怪物会主动靠近你',
      '生命归零即结束，走得越深分数越高',
      '触屏：使用画面底部的方向键'
    ]
  });

  var MONSTERS = [
    { ch: '🐀', name: '巨鼠', hp: 5, atk: 1, score: 10 },
    { ch: '👺', name: '哥布林', hp: 8, atk: 2, score: 18 },
    { ch: '👹', name: '恶鬼', hp: 13, atk: 3, score: 30 },
    { ch: '🐉', name: '幼龙', hp: 20, atk: 4, score: 60 }
  ];

  var grid, seen, rooms, px, py, hp, maxHp, atk, floor, monsters, items, stairs, score, over, log;

  var BTN = {
    up: { x: W / 2 - 24, y: H - 96, w: 48, h: 28, label: '▲' },
    down: { x: W / 2 - 24, y: H - 32, w: 48, h: 28, label: '▼' },
    left: { x: W / 2 - 82, y: H - 64, w: 48, h: 28, label: '◀' },
    right: { x: W / 2 + 34, y: H - 64, w: 48, h: 28, label: '▶' }
  };

  /* ---------------- 地图生成 ---------------- */
  function genMap() {
    grid = [];
    seen = [];
    for (var y = 0; y < MH; y++) {
      grid.push([]); seen.push([]);
      for (var x = 0; x < MW; x++) { grid[y].push(1); seen[y].push(false); }
    }
    rooms = [];
    for (var t = 0; t < 260 && rooms.length < 7; t++) {
      var rw = app.randInt(4, 9), rh = app.randInt(3, 6);
      var rx = app.randInt(1, MW - rw - 2), ry = app.randInt(1, MH - rh - 2);
      var ok = true;
      for (var i = 0; i < rooms.length; i++) {
        var r = rooms[i];
        if (rx < r.x + r.w + 1 && rx + rw + 1 > r.x && ry < r.y + r.h + 1 && ry + rh + 1 > r.y) { ok = false; break; }
      }
      if (!ok) continue;
      for (var yy = ry; yy < ry + rh; yy++) for (var xx = rx; xx < rx + rw; xx++) grid[yy][xx] = 0;
      rooms.push({ x: rx, y: ry, w: rw, h: rh });
    }
    // 走廊：依次连接相邻房间中心
    for (var k = 1; k < rooms.length; k++) {
      var a = rooms[k - 1], b = rooms[k];
      var ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2);
      var bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
      var cx = ax;
      while (cx !== bx) { grid[ay][cx] = 0; cx += (bx > cx ? 1 : -1); }
      var cy = ay;
      while (cy !== by) { grid[cy][bx] = 0; cy += (by > cy ? 1 : -1); }
      grid[by][bx] = 0;
    }
  }

  function freeTileIn(room, avoid) {
    for (var t = 0; t < 60; t++) {
      var x = app.randInt(room.x, room.x + room.w - 1);
      var y = app.randInt(room.y, room.y + room.h - 1);
      if (grid[y][x] !== 0) continue;
      if (avoid && avoid.some(function (o) { return o.x === x && o.y === y; })) continue;
      if (x === px && y === py) continue;
      return { x: x, y: y };
    }
    return null;
  }

  /* ---------------- 状态 ---------------- */
  function newFloor(first) {
    genMap();
    var r0 = rooms[0];
    px = Math.floor(r0.x + r0.w / 2);
    py = Math.floor(r0.y + r0.h / 2);

    var last = rooms[rooms.length - 1];
    stairs = { x: Math.floor(last.x + last.w / 2), y: Math.floor(last.y + last.h / 2) };

    monsters = [];
    items = [];
    var n = 3 + floor;
    for (var i = 0; i < n; i++) {
      var room = rooms[app.randInt(1, rooms.length - 1)];
      var pos = freeTileIn(room, monsters.concat(items));
      if (!pos) continue;
      var kindIdx = Math.min(MONSTERS.length - 1, Math.floor(app.rand(0, Math.min(floor + 1, MONSTERS.length))));
      var kind = MONSTERS[kindIdx];
      monsters.push({ x: pos.x, y: pos.y, hp: kind.hp + floor, max: kind.hp + floor, atk: kind.atk, ch: kind.ch, name: kind.name, score: kind.score });
    }
    for (var j = 0; j < 2 + Math.floor(floor / 2); j++) {
      var room2 = rooms[app.randInt(0, rooms.length - 1)];
      var p2 = freeTileIn(room2, monsters.concat(items));
      if (!p2) continue;
      items.push({ x: p2.x, y: p2.y, kind: Math.random() < 0.5 ? 'potion' : 'gold' });
    }
    if (!first) app.toast('进入地下第 ' + floor + ' 层');
    reveal();
    updateHUD();
  }

  function reset() {
    hp = 24; maxHp = 24; atk = 4; floor = 1; score = 0; over = false;
    log = ['你手持短剑，踏入了幽暗的地牢入口。'];
    app.setScore(0);
    app.setStatus('探索中');
    newFloor(true);
  }

  function updateHUD() {
    app.setHUD('❤ ' + hp + '/' + maxHp + ' · ⚔ ' + atk + ' · 第 ' + floor + ' 层 · 怪物 ' + monsters.length);
  }

  function say(s) {
    log.push(s);
    if (log.length > 3) log.shift();
  }

  function reveal() {
    for (var y = Math.max(0, py - VIEW); y <= Math.min(MH - 1, py + VIEW); y++) {
      for (var x = Math.max(0, px - VIEW); x <= Math.min(MW - 1, px + VIEW); x++) seen[y][x] = true;
    }
  }

  function monsterAt(x, y) {
    for (var i = 0; i < monsters.length; i++) if (monsters[i].x === x && monsters[i].y === y) return monsters[i];
    return null;
  }
  function itemAt(x, y) {
    for (var i = 0; i < items.length; i++) if (items[i].x === x && items[i].y === y) return items[i];
    return null;
  }

  function attack(m) {
    m.hp -= atk;
    app.Sfx.hit();
    if (m.hp <= 0) {
      monsters.splice(monsters.indexOf(m), 1);
      score += m.score;
      app.setScore(score);
      say('你击杀了' + m.name + '（+' + m.score + ' 分）');
    } else {
      say('你砍中' + m.name + '，它还剩 ' + m.hp + ' 点生命');
    }
  }

  function hurt(dmg) {
    hp -= dmg;
    app.Sfx.beep(160, 0.14, 'sawtooth', 0.06);
    updateHUD();
    if (hp <= 0 && !over) {
      over = true;
      app.gameOver('你倒在了第 ' + floor + ' 层，总分 ' + score);
    }
  }

  function endTurn() {
    if (over) return;
    for (var i = monsters.length - 1; i >= 0; i--) {
      var m = monsters[i];
      var d = Math.max(Math.abs(m.x - px), Math.abs(m.y - py));
      if (d <= 1) { hurt(m.atk); if (over) return; continue; }
      if (d <= 8) {
        var dx = Math.sign(px - m.x), dy = Math.sign(py - m.y);
        var nx = m.x + dx, ny = m.y + dy;
        if (grid[ny] && grid[ny][nx] === 0 && !monsterAt(nx, ny)) { m.x = nx; m.y = ny; }
        else {
          var alt = (Math.abs(px - m.x) > Math.abs(py - m.y)) ? { x: m.x, y: m.y + dy } : { x: m.x + dx, y: m.y };
          if (grid[alt.y] && grid[alt.y][alt.x] === 0 && !monsterAt(alt.x, alt.y)) { m.x = alt.x; m.y = alt.y; }
        }
      }
    }
    updateHUD();
  }

  function step(dx, dy) {
    if (!app.isRunning() || over) return;
    var nx = px + dx, ny = py + dy;
    if (!grid[ny] || grid[ny][nx] === 1) { say('前方是墙。'); return; }
    var m = monsterAt(nx, ny);
    if (m) { attack(m); reveal(); endTurn(); return; }

    px = nx; py = ny;
    var it = itemAt(px, py);
    if (it) {
      if (it.kind === 'potion') {
        hp = Math.min(maxHp, hp + 8);
        say('你喝下药水，恢复了生命。');
        app.Sfx.coin();
      } else {
        score += 15;
        app.setScore(score);
        say('你捡到一袋金币（+15 分）。');
        app.Sfx.coin();
      }
      items.splice(items.indexOf(it), 1);
    }
    reveal();
    updateHUD();

    if (px === stairs.x && py === stairs.y) {
      floor++;
      score += 50;
      app.setScore(score);
      app.Sfx.win();
      newFloor(false);
      return;
    }
    endTurn();
  }

  /* ---------------- 绘制 ---------------- */
  function draw() {
    var c = app.ctx;
    if (!c) return;
    c.fillStyle = '#070b16';
    c.fillRect(0, 0, W, H);

    for (var y = 0; y < MH; y++) {
      for (var x = 0; x < MW; x++) {
        if (!seen[y][x]) continue;
        var sx = x * TILE, sy = y * TILE;
        if (grid[y][x] === 1) { c.fillStyle = '#25304f'; c.fillRect(sx, sy, TILE, TILE); }
        else { c.fillStyle = '#111a33'; c.fillRect(sx, sy, TILE, TILE); }
      }
    }

    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = Math.floor(TILE * 0.86) + 'px system-ui, sans-serif';

    if (seen[stairs.y] && seen[stairs.y][stairs.x]) c.fillText('⬇', stairs.x * TILE + TILE / 2, stairs.y * TILE + TILE / 2);

    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!seen[it.y][it.x]) continue;
      c.fillText(it.kind === 'potion' ? '🧪' : '💰', it.x * TILE + TILE / 2, it.y * TILE + TILE / 2);
    }
    for (var k = 0; k < monsters.length; k++) {
      var m = monsters[k];
      if (!seen[m.y][m.x]) continue;
      c.fillText(m.ch, m.x * TILE + TILE / 2, m.y * TILE + TILE / 2);
    }
    c.fillText('🧙', px * TILE + TILE / 2, py * TILE + TILE / 2);

    // 消息
    c.font = '13px system-ui, sans-serif';
    c.textAlign = 'left';
    c.fillStyle = 'rgba(7,11,22,.78)';
    c.fillRect(0, H - 118, W, 22 * log.length + 8);
    c.fillStyle = '#cbd5e1';
    for (var q = 0; q < log.length; q++) c.fillText(log[q], 8, H - 108 + q * 20);

    // 触摸方向键
    var active = pointerBtn;
    for (var name in BTN) {
      var b = BTN[name];
      c.globalAlpha = active === name ? 0.95 : 0.55;
      c.fillStyle = active === name ? '#6366f1' : '#334155';
      c.beginPath();
      c.moveTo(b.x + 6, b.y);
      c.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, 8);
      c.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, 8);
      c.arcTo(b.x, b.y + b.h, b.x, b.y, 8);
      c.arcTo(b.x, b.y, b.x + b.w, b.y, 8);
      c.closePath(); c.fill();
      c.globalAlpha = 1;
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.font = 'bold 15px system-ui, sans-serif';
      c.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
  }

  /* ---------------- 输入 ---------------- */
  var KEYMAP = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0], W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0]
  };
  app.onKey(function (e) {
    if (e.repeat) return;
    var mv = KEYMAP[e.key];
    if (mv) step(mv[0], mv[1]);
  });

  var pointerBtn = null;
  function hitBtn(p) {
    for (var name in BTN) {
      var b = BTN[name];
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return name;
    }
    return null;
  }
  app.onPointer(function (p) {
    if (p.type === 'down') {
      var b = hitBtn(p);
      pointerBtn = b;
      if (b === 'up') step(0, -1);
      else if (b === 'down') step(0, 1);
      else if (b === 'left') step(-1, 0);
      else if (b === 'right') step(1, 0);
    } else if (p.type === 'up') {
      pointerBtn = null;
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function () { draw(); });
  reset();
  app.render();
})();
