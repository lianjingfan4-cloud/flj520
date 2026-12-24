/* ============================================================
   五子棋 gomoku · Canvas 棋盘类
   15×15，玩家执黑先手，先连成五子（横/竖/斜）者胜。
   电脑 AI：对每个候选点做「连子评分」——自己的进攻分 + 对手在此的
   进攻分（防守分），取最大者；只搜索已有棋子附近 2 格内的空点。
   AI 落子由 setStep 内的计时器驱动（不依赖浏览器定时器），暂停可停。
   ============================================================ */
(function () {
  'use strict';

  var SIZE = 15, CELL = 30, PAD = 30;
  var W = (SIZE - 1) * CELL + PAD * 2;   // 480
  var H = W;
  var HUMAN = 1, AI = 2;                 // 1 = 黑（玩家）, 2 = 白（电脑）
  var THINK = 0.45;                      // 电脑思考时长（秒）
  var DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
  var STARS = [[3, 3], [3, 11], [11, 3], [11, 11], [7, 7]];

  var app = MG.mount({
    id: 'gomoku',
    title: '五子棋',
    emoji: '⚪',
    canvas: { width: W, height: H },
    help: [
      '你执 <b>黑子</b>先手，电脑执 <b>白子</b>',
      '点击（触摸）交叉点落子，红点标记最近的一步',
      '横、竖、斜任意方向先连成 <b>五子</b>者获胜',
      '电脑会一边进攻一边堵你的连子，别让它先成五'
    ]
  });

  /* ---------- 状态 ---------- */
  var grid, turn, done, aiTimer, wins, last, hover;

  function reset(fresh) {
    if (fresh) wins = 0;
    grid = [];
    for (var r = 0; r < SIZE; r++) {
      grid.push([]);
      for (var c = 0; c < SIZE; c++) grid[r].push(0);
    }
    turn = HUMAN;
    done = false;
    aiTimer = 0;
    last = null;
    hover = null;
    app.setScore(wins);
    updateHUD();
    draw();
  }

  function updateHUD() {
    var s = '胜场 ' + wins;
    if (!done) s += turn === HUMAN ? ' · 轮到你了' : ' · 电脑思考中…';
    app.setHUD(s);
  }

  /* ---------- 规则 ---------- */
  function inB(r, c) { return r >= 0 && r < SIZE && c >= 0 && c < SIZE; }

  function winAt(r, c, p) {
    for (var d = 0; d < DIRS.length; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      var n = 1, rr, cc;
      rr = r + dr; cc = c + dc;
      while (inB(rr, cc) && grid[rr][cc] === p) { n++; rr += dr; cc += dc; }
      rr = r - dr; cc = c - dc;
      while (inB(rr, cc) && grid[rr][cc] === p) { n++; rr -= dr; cc -= dc; }
      if (n >= 5) return true;
    }
    return false;
  }

  function boardFull() {
    for (var r = 0; r < SIZE; r++) for (var c = 0; c < SIZE; c++) if (!grid[r][c]) return false;
    return true;
  }

  /* ---------- AI：连子评分 ---------- */
  function patternScore(n, open) {
    if (n >= 5) return 1000000;
    if (n === 4) return open >= 1 ? 100000 : 0;
    if (n === 3) return open === 2 ? 8000 : (open === 1 ? 600 : 0);
    if (n === 2) return open === 2 ? 500 : (open === 1 ? 60 : 0);
    if (n === 1) return open === 2 ? 15 : (open === 1 ? 4 : 0);
    return 0;
  }

  /* 假设 p 落在 (r,c)，该点的连子威胁分 */
  function cellScore(r, c, p) {
    var total = 0;
    for (var d = 0; d < DIRS.length; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      var n = 1, open = 0, rr, cc;
      rr = r + dr; cc = c + dc;
      while (inB(rr, cc) && grid[rr][cc] === p) { n++; rr += dr; cc += dc; }
      if (inB(rr, cc) && !grid[rr][cc]) open++;
      rr = r - dr; cc = c - dc;
      while (inB(rr, cc) && grid[rr][cc] === p) { n++; rr -= dr; cc -= dc; }
      if (inB(rr, cc) && !grid[rr][cc]) open++;
      total += patternScore(n, open);
    }
    return total;
  }

  function nearStone(r, c) {
    for (var dr = -2; dr <= 2; dr++) {
      for (var dc = -2; dc <= 2; dc++) {
        var rr = r + dr, cc = c + dc;
        if (inB(rr, cc) && grid[rr][cc]) return true;
      }
    }
    return false;
  }

  function aiPick() {
    var best = -Infinity, pick = [], r, c;
    for (r = 0; r < SIZE; r++) {
      for (c = 0; c < SIZE; c++) {
        if (grid[r][c] || !nearStone(r, c)) continue;
        var atk = cellScore(r, c, AI);
        if (atk >= 1000000) return { r: r, c: c };        // 自己能成五，立刻下
        var def = cellScore(r, c, HUMAN);
        var center = (7 - Math.max(Math.abs(r - 7), Math.abs(c - 7))) * 1.5;
        var sc = atk * 1.15 + def + center;               // 进攻略优先于防守
        if (sc > best) { best = sc; pick = [{ r: r, c: c }]; }
        else if (sc === best) pick.push({ r: r, c: c });
      }
    }
    if (!pick.length) return { r: 7, c: 7 };              // 空盘兜底
    return app.choice(pick);
  }

  /* ---------- 走子 ---------- */
  function place(r, c, p) {
    grid[r][c] = p;
    last = { r: r, c: c };
  }

  function humanPlay(r, c) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    if (!inB(r, c) || grid[r][c]) return;
    place(r, c, HUMAN);
    app.Sfx.pop();
    if (settle(HUMAN)) return;
    turn = AI;
    aiTimer = THINK;
    updateHUD();
  }

  function aiPlay() {
    if (done || turn !== AI) return;
    var m = aiPick();
    if (!m || !inB(m.r, m.c) || grid[m.r][m.c]) return;
    place(m.r, m.c, AI);
    app.Sfx.click();
    if (settle(AI)) return;
    turn = HUMAN;
    updateHUD();
  }

  function settle(p) {
    if (winAt(last.r, last.c, p)) {
      done = true;
      aiTimer = 0;
      if (p === HUMAN) {
        wins++;
        app.setScore(wins);
        updateHUD();
        app.win('五子连珠，你赢了！累计胜场 ' + wins + ' 🎉');
      } else {
        updateHUD();
        app.gameOver('电脑已经连成五子，这局它赢了。', '电脑获胜');
      }
      return true;
    }
    if (boardFull()) {
      done = true;
      aiTimer = 0;
      updateHUD();
      app.gameOver('棋盘已满，谁都没能连成五子——平局。', '平局');
      return true;
    }
    return false;
  }

  /* ---------- 绘制 ---------- */
  function stone(c, x, y, rad, p, alpha) {
    c.save();
    c.globalAlpha = alpha == null ? 1 : alpha;
    var g = c.createRadialGradient(x - rad * 0.35, y - rad * 0.35, rad * 0.15, x, y, rad);
    if (p === HUMAN) { g.addColorStop(0, '#5c6472'); g.addColorStop(1, '#0d1017'); }
    else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#c3cbdd'); }
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, rad, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = p === HUMAN ? 'rgba(0,0,0,.55)' : 'rgba(90,100,125,.7)';
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  }

  function draw() {
    var c = app.ctx;
    if (!c) return;
    var i, x, y;

    c.fillStyle = '#d8b07a';
    c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 2;
    c.strokeRect(1, 1, W - 2, H - 2);

    c.strokeStyle = 'rgba(70,45,15,.6)';
    c.lineWidth = 1;
    for (i = 0; i < SIZE; i++) {
      x = PAD + i * CELL;
      c.beginPath(); c.moveTo(PAD, x); c.lineTo(PAD + (SIZE - 1) * CELL, x); c.stroke();
      c.beginPath(); c.moveTo(x, PAD); c.lineTo(x, PAD + (SIZE - 1) * CELL); c.stroke();
    }

    c.fillStyle = 'rgba(50,30,10,.8)';
    for (i = 0; i < STARS.length; i++) {
      c.beginPath();
      c.arc(PAD + STARS[i][1] * CELL, PAD + STARS[i][0] * CELL, 3, 0, Math.PI * 2);
      c.fill();
    }

    var rad = CELL * 0.44;
    for (var r = 0; r < SIZE; r++) {
      for (var col = 0; col < SIZE; col++) {
        if (!grid[r][col]) continue;
        stone(c, PAD + col * CELL, PAD + r * CELL, rad, grid[r][col]);
      }
    }

    if (hover && !done && turn === HUMAN && !grid[hover.r][hover.c]) {
      stone(c, PAD + hover.c * CELL, PAD + hover.r * CELL, rad, HUMAN, 0.32);
    }

    if (last) {
      x = PAD + last.c * CELL; y = PAD + last.r * CELL;
      c.fillStyle = '#ef4444';
      c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(239,68,68,.85)';
      c.lineWidth = 1.5;
      c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.stroke();
    }
  }

  function update(dt) {
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiPlay(); }
    }
  }

  /* ---------- 输入 ---------- */
  function cellFrom(x, y) {
    var c = Math.round((x - PAD) / CELL);
    var r = Math.round((y - PAD) / CELL);
    if (!inB(r, c)) return null;
    var dx = x - (PAD + c * CELL), dy = y - (PAD + r * CELL);
    if (dx * dx + dy * dy > (CELL * 0.62) * (CELL * 0.62)) return null; // 离交叉点太远
    return { r: r, c: c };
  }

  app.onPointer(function (p) {
    var hit = cellFrom(p.x, p.y);
    if (p.type === 'move') { hover = hit; return; }
    if (p.type === 'down' && hit) humanPlay(hit.r, hit.c);
  });

  /* ---------- 生命周期 ---------- */
  app.on('start', function () { reset(true); });
  app.on('restart', function () { reset(false); });

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
    draw();
  });

  reset(true);
  app.render();
})();
