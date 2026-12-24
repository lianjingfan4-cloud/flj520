/* ============================================================
   泡泡龙 bubble-shooter · Canvas 实时类
   六边形阵列堆叠 / 鼠标·触摸瞄准 / 点击或空格发射 /
   三个及以上同色相连即消除 + 悬空泡泡掉落 / 顶部定时下压 / 限步数
   ============================================================ */
(function () {
  'use strict';

  var R = 18;                       // 泡泡半径
  var ROWH = R * Math.sqrt(3);      // 行距（六边形密排）
  var COLS = 9, ROWS = 11;
  var MARGIN = 12;
  var LEFT = MARGIN + R;            // 泡泡圆心最小 x
  var RIGHT = MARGIN + 18 * R;      // 泡泡圆心最大 x
  var PLAY_TOP = 26;
  var SH = { x: (LEFT + RIGHT) / 2, y: PLAY_TOP + R + ROWS * ROWH + 46 };
  var W = MARGIN + 19 * R + MARGIN;
  var H = Math.round(SH.y + 41);

  var COLORS = ['#f87171', '#60a5fa', '#4ade80', '#fbbf24', '#c084fc', '#22d3ee'];
  var SPEED = 620;
  var MAX_SHOTS = 60, MISS_LIMIT = 6, START_ROWS = 4;

  var app = MG.mount({
    id: 'bubble-shooter',
    title: '泡泡龙',
    emoji: '🫧',
    canvas: { width: W, height: H },
    help: [
      '鼠标移动 / 手指拖动来瞄准，<b>点击</b>或 <kbd>空格</kbd> 发射',
      '<kbd>←</kbd> <kbd>→</kbd> 也可以微调角度',
      '三个及以上<b>同色相连</b>的泡泡会爆掉并加分',
      '失去支撑的悬空泡泡会一起掉落，额外加分',
      '连续 6 发没消掉泡泡，顶部会下压一整排',
      '限 <b>' + MAX_SHOTS + '</b> 发；全部清空即通关，泡泡触底即结束'
    ]
  });

  var rows, score, shots, miss, shot, cur, nxt, aim, over;

  /* ---------------- 网格工具 ---------------- */
  function freshRow() { var a = [], i; for (i = 0; i < COLS; i++) a.push(null); return a; }
  function cellX(r, c) { return MARGIN + R + rows[r].shift * R + c * 2 * R; }
  function cellY(r) { return PLAY_TOP + R + r * ROWH; }
  function randColor() { return Math.floor(Math.random() * COLORS.length); }

  function neighbors(r, c) {
    var out = [], d = rows[r].shift === 0 ? -1 : 0;
    function add(rr, cc) { if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) out.push([rr, cc]); }
    add(r, c - 1); add(r, c + 1);
    add(r - 1, c + d); add(r - 1, c + d + 1);
    add(r + 1, c + d); add(r + 1, c + d + 1);
    return out;
  }

  function hasNeighbor(r, c) {
    var nb = neighbors(r, c);
    for (var i = 0; i < nb.length; i++) if (rows[nb[i][0]].cells[nb[i][1]]) return true;
    return false;
  }

  function countBubbles() {
    var n = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (rows[r].cells[c]) n++;
    return n;
  }

  function bottomHit() {
    for (var c = 0; c < COLS; c++) if (rows[ROWS - 1].cells[c]) return true;
    return false;
  }

  function sameGroup(r0, c0) {
    var color = rows[r0].cells[c0], seen = {}, stack = [[r0, c0]], out = [];
    seen[r0 + ',' + c0] = 1;
    while (stack.length) {
      var cur2 = stack.pop();
      out.push(cur2);
      var nb = neighbors(cur2[0], cur2[1]);
      for (var i = 0; i < nb.length; i++) {
        var rr = nb[i][0], cc = nb[i][1], k = rr + ',' + cc;
        if (seen[k]) continue;
        if (rows[rr].cells[cc] === color) { seen[k] = 1; stack.push([rr, cc]); }
      }
    }
    return out;
  }

  function dropFloating() {
    var keep = {}, stack = [], r, c, i;
    for (c = 0; c < COLS; c++) {
      if (rows[0].cells[c]) { keep['0,' + c] = 1; stack.push([0, c]); }
    }
    while (stack.length) {
      var cur2 = stack.pop(), nb = neighbors(cur2[0], cur2[1]);
      for (i = 0; i < nb.length; i++) {
        var rr = nb[i][0], cc = nb[i][1], k = rr + ',' + cc;
        if (keep[k] || !rows[rr].cells[cc]) continue;
        keep[k] = 1; stack.push([rr, cc]);
      }
    }
    var n = 0;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (rows[r].cells[c] && !keep[r + ',' + c]) { rows[r].cells[c] = null; n++; }
      }
    }
    return n;
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    rows = [];
    for (var r = 0; r < ROWS; r++) rows.push({ shift: r % 2, cells: freshRow() });
    for (r = 0; r < START_ROWS; r++) {
      for (var c = 0; c < COLS; c++) rows[r].cells[c] = randColor();
    }
    score = 0; shots = 0; miss = 0; shot = null;
    cur = randColor(); nxt = randColor();
    aim = -Math.PI / 2; over = false;
    app.setScore(0);
    app.setStatus('进行中');
    updateHUD();
  }

  function updateHUD() {
    app.setHUD('剩余 ' + (MAX_SHOTS - shots) + ' 发 · 空发 ' + miss + '/' + MISS_LIMIT);
  }

  function finish(msg, isWin) {
    over = true;
    shot = null;
    if (isWin) app.win(msg); else app.gameOver(msg);
  }

  /* ---------------- 发射 / 飞行 ---------------- */
  function fire() {
    if (over || shot || !app.isRunning()) return;
    shot = { x: SH.x, y: SH.y, vx: Math.cos(aim) * SPEED, vy: Math.sin(aim) * SPEED, color: cur };
    cur = nxt;
    nxt = randColor();
    app.Sfx.beep(640, 0.05, 'square', 0.05);
  }

  function hitGrid(x, y) {
    var lim = 2 * R - 4, lim2 = lim * lim;
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        if (!rows[r].cells[c]) continue;
        var dx = cellX(r, c) - x, dy = cellY(r) - y;
        if (dx * dx + dy * dy < lim2) return true;
      }
    }
    return false;
  }

  function moveShot(dt) {
    var steps = Math.max(1, Math.min(6, Math.ceil(SPEED * dt / (R * 0.6))));
    var h = dt / steps;
    for (var s = 0; s < steps && shot; s++) {
      shot.x += shot.vx * h;
      shot.y += shot.vy * h;
      if (shot.x < LEFT) { shot.x = LEFT; shot.vx = -shot.vx; }
      if (shot.x > RIGHT) { shot.x = RIGHT; shot.vx = -shot.vx; }
      if (shot.y <= PLAY_TOP + R) { shot.y = PLAY_TOP + R; place(); return; }
      if (hitGrid(shot.x, shot.y)) { place(); return; }
    }
  }

  function place() {
    var best = null, bd = Infinity, r, c;
    for (r = 0; r < ROWS; r++) {
      for (c = 0; c < COLS; c++) {
        if (rows[r].cells[c]) continue;
        if (r !== 0 && !hasNeighbor(r, c)) continue;
        var dx = cellX(r, c) - shot.x, dy = cellY(r) - shot.y, d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = { r: r, c: c }; }
      }
    }
    var color = shot.color;
    shot = null;
    if (!best) { finish('没有位置可以安放泡泡了，得分 ' + score); return; }

    rows[best.r].cells[best.c] = color;
    shots++;

    var group = sameGroup(best.r, best.c);
    var gained = 0;
    if (group.length >= 3) {
      for (var i = 0; i < group.length; i++) rows[group[i][0]].cells[group[i][1]] = null;
      gained += group.length * 10;
      var dropped = dropFloating();
      if (dropped) gained += dropped * 20 + 50;
      miss = 0;
      app.Sfx.coin();
    } else {
      miss++;
      app.Sfx.pop();
    }
    if (gained) { score += gained; app.setScore(score); }
    updateHUD();

    if (countBubbles() === 0) { finish('泡泡全部清空！得分 ' + score + '（用了 ' + shots + ' 发）', true); return; }
    if (bottomHit()) { finish('泡泡触底了，得分 ' + score); return; }

    if (miss >= MISS_LIMIT) {
      miss = 0;
      pushRow();
      updateHUD();
      if (bottomHit()) { finish('被压到底了，得分 ' + score); return; }
    }
    if (shots >= MAX_SHOTS) { finish('步数用尽（' + MAX_SHOTS + ' 发），得分 ' + score); return; }
  }

  function pushRow() {
    var newRows = [{ shift: 1 - rows[0].shift, cells: freshRow() }];
    for (var r = 0; r < ROWS - 1; r++) newRows.push(rows[r]);
    rows = newRows;
    for (var c = 0; c < COLS; c++) rows[0].cells[c] = randColor();
    app.Sfx.hit();
    app.toast('顶部下压！');
  }

  /* ---------------- 瞄准 ---------------- */
  var LIMIT = 0.18;
  function setAim(px, py) {
    if (over) return;
    var a = Math.atan2(py - SH.y, px - SH.x);
    if (a >= 0) a = (px < SH.x) ? -Math.PI + LIMIT : -LIMIT;
    aim = app.clamp(a, -Math.PI + LIMIT, -LIMIT);
  }

  /* ---------------- 绘制 ---------------- */
  function drawBubble(c, x, y, rad, color) {
    c.beginPath();
    c.arc(x, y, rad, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.38)';
    c.beginPath();
    c.arc(x - rad * 0.3, y - rad * 0.34, rad * 0.34, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(0,0,0,.30)';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, rad - 0.8, 0, Math.PI * 2);
    c.stroke();
  }

  function drawAim(c) {
    var x = SH.x, y = SH.y, vx = Math.cos(aim), vy = Math.sin(aim), i;
    c.fillStyle = 'rgba(255,255,255,.26)';
    for (i = 0; i < 120; i++) {
      x += vx * 7; y += vy * 7;
      if (x < LEFT) { x = LEFT; vx = -vx; }
      if (x > RIGHT) { x = RIGHT; vx = -vx; }
      if (y <= PLAY_TOP + R) break;
      if (hitGrid(x, y)) break;
      if (i % 3 === 0) { c.beginPath(); c.arc(x, y, 2, 0, Math.PI * 2); c.fill(); }
    }
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;
    var r, k;

    c.fillStyle = '#080d1c';
    c.fillRect(0, 0, W, H);

    // 顶部墙
    c.fillStyle = '#131c33';
    c.fillRect(0, 0, W, PLAY_TOP);
    c.fillStyle = 'rgba(255,255,255,.18)';
    c.fillRect(0, PLAY_TOP - 2, W, 2);

    // 危险线
    c.save();
    c.setLineDash([7, 7]);
    c.strokeStyle = 'rgba(248,113,113,.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(MARGIN, cellY(ROWS - 1) + R);
    c.lineTo(W - MARGIN, cellY(ROWS - 1) + R);
    c.stroke();
    c.restore();

    // 泡泡阵列
    for (r = 0; r < ROWS; r++) {
      for (k = 0; k < COLS; k++) {
        if (!rows[r].cells[k]) continue;
        drawBubble(c, cellX(r, k), cellY(r), R - 1, COLORS[rows[r].cells[k]]);
      }
    }

    if (!over && app.isRunning() && !shot) drawAim(c);
    if (shot) drawBubble(c, shot.x, shot.y, R - 1, COLORS[shot.color]);

    // 发射器
    c.fillStyle = '#131c33';
    c.beginPath(); c.arc(SH.x, SH.y, R + 9, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.16)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(SH.x, SH.y, R + 9, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.22)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(SH.x, SH.y);
    c.lineTo(SH.x + Math.cos(aim) * (R + 10), SH.y + Math.sin(aim) * (R + 10));
    c.stroke();
    drawBubble(c, SH.x, SH.y, R - 1, COLORS[cur]);

    // 下一颗
    drawBubble(c, W - MARGIN - R - 6, SH.y + 22, R - 5, COLORS[nxt]);
    c.textAlign = 'center';
    c.fillStyle = 'rgba(255,255,255,.40)';
    c.font = 'bold 10px system-ui, -apple-system, sans-serif';
    c.fillText('NEXT', W - MARGIN - R - 6, SH.y - 2);

    // 剩余发数
    c.textAlign = 'left';
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.font = 'bold 12px system-ui, -apple-system, sans-serif';
    c.fillText('剩余 ' + (MAX_SHOTS - shots) + ' 发', MARGIN, SH.y + 26);
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (over) return;
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') aim = app.clamp(aim - 0.06, -Math.PI + LIMIT, -LIMIT);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') aim = app.clamp(aim + 0.06, -Math.PI + LIMIT, -LIMIT);
    else if (k === ' ' || e.code === 'Space' || k === 'ArrowUp' || k === 'w' || k === 'W') fire();
  });

  var aiming = false;
  app.onPointer(function (p) {
    if (p.type === 'down') { aiming = true; setAim(p.x, p.y); return; }
    if (p.type === 'move') { setAim(p.x, p.y); return; }
    if (p.type === 'up') {
      setAim(p.x, p.y);
      if (aiming) { aiming = false; fire(); }
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) {
      if (shot) moveShot(dt);
    }
    draw();
  });

  reset();
  app.render();
})();
