/* ============================================================
   黑白棋 reversi · DOM 网格类
   8×8，中央四子开局；玩家执黑先手，落子必须夹住并翻转对方棋子。
   某一方无合法落点时自动跳过（提示）；双方都无子可下则结算比子数。
   电脑 AI：在所有合法落点里选「翻转最多」的（平手时随机，略偏角）。
   AI 落子由 setStep 内的计时器驱动（不依赖浏览器定时器），暂停可停。
   ============================================================ */
(function () {
  'use strict';

  var N = 8;
  var HUMAN = 1, AI = 2;          // 1 = 黑（玩家）, 2 = 白（电脑）
  var THINK = 0.5;                // 电脑思考时长（秒）
  var DIRS = [
    [-1, -1], [-1, 0], [-1, 1], [0, -1],
    [0, 1], [1, -1], [1, 0], [1, 1]
  ];

  var app = MG.mount({
    id: 'reversi',
    title: '黑白棋',
    emoji: '⚫',
    canvas: false,
    help: [
      '你执 <b>黑子</b>先手，电脑执 <b>白子</b>',
      '点击棋盘上的 <b>亮点</b>落子：新子与自己的棋子之间必须夹住对方棋子',
      '被夹住的对方棋子全部翻成你的颜色',
      '一方无子可下会自动跳过；双方都无处可下时结束，<b>子多者胜</b>'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'rev';
  var boardEl = document.createElement('div');
  boardEl.className = 'rev-board';
  var hint = document.createElement('div');
  hint.className = 'rev-hint';
  hint.textContent = '亮点 = 你可以落子的位置';
  wrap.appendChild(boardEl);
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  var cells = [];
  for (var r = 0; r < N; r++) {
    for (var c = 0; c < N; c++) {
      var cell = document.createElement('div');
      cell.className = 'rev-cell';
      var disc = document.createElement('div');
      disc.className = 'rev-disc';
      cell.appendChild(disc);
      boardEl.appendChild(cell);
      cells.push(cell);
      (function (rr, cc) {
        cell.addEventListener('click', function () { humanMove(rr, cc); });
      })(r, c);
    }
  }

  /* ---------- 状态 ---------- */
  var b, turn, done, aiTimer, wins, last;

  function reset(fresh) {
    if (fresh) wins = 0;
    b = [];
    for (var r = 0; r < N; r++) {
      b.push([]);
      for (var c = 0; c < N; c++) b[r].push(0);
    }
    b[3][3] = AI; b[3][4] = HUMAN;
    b[4][3] = HUMAN; b[4][4] = AI;
    turn = HUMAN;
    done = false;
    aiTimer = 0;
    last = null;
    app.setScore(wins);
    paint();
    updateHUD();
  }

  function emptyCount() {
    var n = 0;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!b[r][c]) n++;
    return n;
  }

  function updateHUD() {
    var s = '黑 ' + count(HUMAN) + ' : 白 ' + count(AI) + ' · 空 ' + emptyCount() + ' · 胜场 ' + wins;
    if (!done) s += turn === HUMAN ? ' · 轮到你' : ' · 电脑思考中…';
    app.setHUD(s);
  }

  function count(p) {
    var n = 0;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (b[r][c] === p) n++;
    return n;
  }

  /* ---------- 规则 ---------- */
  function flipsAt(r, c, p) {
    if (r < 0 || r >= N || c < 0 || c >= N || b[r][c]) return null;
    var out = [];
    for (var d = 0; d < DIRS.length; d++) {
      var dr = DIRS[d][0], dc = DIRS[d][1];
      var rr = r + dr, cc = c + dc, line = [];
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === 3 - p) {
        line.push([rr, cc]); rr += dr; cc += dc;
      }
      if (line.length && rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === p) {
        out = out.concat(line);
      }
    }
    return out.length ? out : null;
  }

  function legal(p) {
    var out = [];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var f = flipsAt(r, c, p);
        if (f) out.push({ r: r, c: c, f: f });
      }
    }
    return out;
  }

  function apply(r, c, p, flips) {
    b[r][c] = p;
    for (var i = 0; i < flips.length; i++) b[flips[i][0]][flips[i][1]] = p;
    last = { r: r, c: c };
  }

  /* ---------- 走子 ---------- */
  function humanMove(r, c) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    var f = flipsAt(r, c, HUMAN);
    if (!f) return;
    apply(r, c, HUMAN, f);
    app.Sfx.pop();
    advance();
  }

  function aiMove() {
    if (done || turn !== AI) return;
    var moves = legal(AI);
    if (!moves.length) { advance(); return; }
    var best = -1, pick = [];
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var corner = (m.r === 0 || m.r === N - 1) && (m.c === 0 || m.c === N - 1);
      var sc = m.f.length + (corner ? 0.5 : 0);   // 翻转最多优先，平手略偏角
      if (sc > best) { best = sc; pick = [m]; }
      else if (sc === best) pick.push(m);
    }
    var chosen = app.choice(pick);
    apply(chosen.r, chosen.c, AI, chosen.f);
    app.Sfx.click();
    advance();
  }

  /* 落子后：换手；对方无子可下则跳过；双方都无子可下则结算 */
  function advance() {
    turn = 3 - turn;
    if (!legal(turn).length) {
      if (!legal(3 - turn).length) { finish(); return; }
      app.toast(turn === HUMAN ? '你无处可下，跳过一回合' : '电脑无处可下，跳过一回合');
      turn = 3 - turn;
    }
    if (turn === AI) aiTimer = THINK;
    paint();
    updateHUD();
  }

  function finish() {
    done = true;
    aiTimer = 0;
    paint();
    var mine = count(HUMAN), theirs = count(AI);
    if (mine > theirs) {
      wins++;
      app.setScore(wins);
      updateHUD();
      app.win('黑 ' + mine + ' : 白 ' + theirs + '，你赢了！累计胜场 ' + wins + ' 🎉');
    } else if (mine < theirs) {
      updateHUD();
      app.gameOver('黑 ' + mine + ' : 白 ' + theirs + '，电脑赢了这局。', '电脑获胜');
    } else {
      updateHUD();
      app.gameOver('黑 ' + mine + ' : 白 ' + theirs + '，势均力敌——平局。', '平局');
    }
  }

  /* ---------- 绘制 ---------- */
  function paint() {
    var marks = null;
    if (!done && turn === HUMAN) marks = legal(HUMAN);
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var i = r * N + c;
        var v = b[r][c];
        var cls = 'rev-cell';
        if (v === HUMAN) cls += ' b';
        else if (v === AI) cls += ' w';
        else if (marks) {
          for (var k = 0; k < marks.length; k++) {
            if (marks[k].r === r && marks[k].c === c) { cls += ' legal'; break; }
          }
        }
        if (last && last.r === r && last.c === c) cls += ' last';
        cells[i].className = cls;
      }
    }
  }

  function update(dt) {
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiMove(); }
    }
  }

  /* ---------- 生命周期 ---------- */
  app.on('start', function () { reset(true); });
  app.on('restart', function () { reset(false); });

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset(true);
  app.render();
})();
