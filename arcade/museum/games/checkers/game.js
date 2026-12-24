/* ============================================================
   跳棋（西洋跳棋简化版）checkers · DOM 网格类
   玩家执蓝子（下方，向前 = 向上），电脑执红子（上方）。
   规则：斜向前进一格；跳过相邻的对方棋子吃子，被吃的子移除；
        可以连续跳（同一枚子必须跳到底）；走到对方底线升王，王可后退。
        有吃子机会时必须吃（更接近标准规则，也让“优先吃子”的 AI 更合理）。
   胜负：吃光对方棋子，或对方无子可动 → 获胜。
   电脑 AI：优先吃子（吃最多的走法），其次随机走。
   AI 落子由 setStep 内的计时器驱动（不依赖浏览器定时器），暂停可停。
   ============================================================ */
(function () {
  'use strict';

  var N = 8;
  var HUMAN = 'B', AI = 'R';     // B = 蓝（玩家）, R = 红（电脑）
  var THINK = 0.55;              // 电脑思考时长（秒）

  var app = MG.mount({
    id: 'checkers',
    title: '跳棋',
    emoji: '🔵',
    canvas: false,
    help: [
      '你执 <b>蓝子</b>（下方）先手，电脑执 <b>红子</b>（上方）',
      '点击自己的棋子选中，再点击亮点落子；只能斜向前走一格',
      '跳过相邻的对方棋子即可吃掉它；能连跳时必须跳完，<b>有吃子就必须吃</b>',
      '走到对方底线升 <b>♛ 王</b>，王可以前后移动；吃光对方或对方无子可动即获胜'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'chk';
  var boardEl = document.createElement('div');
  boardEl.className = 'chk-board';
  var hint = document.createElement('div');
  hint.className = 'chk-hint';
  hint.textContent = '先点棋子，再点亮点落子';
  wrap.appendChild(boardEl);
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  var cells = [];
  for (var r = 0; r < N; r++) {
    for (var c = 0; c < N; c++) {
      var sq = document.createElement('div');
      sq.className = 'chk-sq ' + (((r + c) % 2) ? 'dark' : 'light');
      boardEl.appendChild(sq);
      cells.push(sq);
      (function (rr, cc) {
        sq.addEventListener('click', function () { tap(rr, cc); });
      })(r, c);
    }
  }

  /* ---------- 状态 ---------- */
  var bd, turn, done, aiTimer, wins, sel, dests;

  function reset(fresh) {
    if (fresh) wins = 0;
    bd = [];
    for (var r = 0; r < N; r++) {
      bd.push([]);
      for (var c = 0; c < N; c++) bd[r].push(null);
    }
    for (var c2 = 0; c2 < N; c2++) {
      for (var r2 = 0; r2 < 3; r2++) if ((r2 + c2) % 2 === 1) bd[r2][c2] = { c: AI, k: false };
      for (var r3 = 5; r3 < N; r3++) if ((r3 + c2) % 2 === 1) bd[r3][c2] = { c: HUMAN, k: false };
    }
    turn = HUMAN;
    done = false;
    aiTimer = 0;
    sel = null;
    dests = [];
    app.setScore(wins);
    paint();
    updateHUD();
  }

  function countOf(color) {
    var n = 0;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (bd[r][c] && bd[r][c].c === color) n++;
    return n;
  }

  function updateHUD() {
    var s = '你 ' + countOf(HUMAN) + ' 子 · 电脑 ' + countOf(AI) + ' 子 · 胜场 ' + wins;
    if (!done) s += turn === HUMAN ? ' · 轮到你' : ' · 电脑思考中…';
    app.setHUD(s);
  }

  /* ---------- 规则 ---------- */
  function promoRow(color) { return color === HUMAN ? 0 : N - 1; }

  function dirs(p) {
    if (p.k) return [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    return p.c === HUMAN ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
  }

  function on(r, c) { return r >= 0 && r < N && c >= 0 && c < N; }

  /* 从 (r,c) 出发的所有连跳序列（DFS，最多吃光对方，深度有界） */
  function jumpSeqs(r, c) {
    var p = bd[r][c];
    var out = [];
    if (!p) return out;
    var ds = dirs(p);
    for (var i = 0; i < ds.length; i++) {
      var dr = ds[i][0], dc = ds[i][1];
      var mr = r + dr, mc = c + dc, tr = r + dr * 2, tc = c + dc * 2;
      if (!on(tr, tc)) continue;
      var mid = bd[mr][mc], tgt = bd[tr][tc];
      if (!mid || mid.c === p.c || tgt) continue;

      bd[r][c] = null; bd[mr][mc] = null; bd[tr][tc] = p;
      var wasKing = p.k;
      var promoted = !p.k && tr === promoRow(p.c);
      if (promoted) p.k = true;
      var sub = promoted ? [] : jumpSeqs(tr, tc);
      p.k = wasKing;
      bd[tr][tc] = null; bd[mr][mc] = mid; bd[r][c] = p;

      var head = { to: { r: tr, c: tc }, cap: { r: mr, c: mc } };
      if (sub.length) {
        for (var s = 0; s < sub.length; s++) {
          out.push({ from: { r: r, c: c }, steps: [head].concat(sub[s].steps), caps: sub[s].caps + 1 });
        }
      } else {
        out.push({ from: { r: r, c: c }, steps: [head], caps: 1 });
      }
    }
    return out;
  }

  /* 某方所有合法走法；有吃子时只能吃子 */
  function genMoves(color) {
    var caps = [], simple = [];
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var p = bd[r][c];
        if (!p || p.c !== color) continue;
        var js = jumpSeqs(r, c);
        if (js.length) { caps = caps.concat(js); continue; }
        var ds = dirs(p);
        for (var i = 0; i < ds.length; i++) {
          var tr = r + ds[i][0], tc = c + ds[i][1];
          if (on(tr, tc) && !bd[tr][tc]) {
            simple.push({ from: { r: r, c: c }, steps: [{ to: { r: tr, c: tc }, cap: null }], caps: 0 });
          }
        }
      }
    }
    return caps.length ? caps : simple;
  }

  /* 某枚棋子当前可走的“第一步”（去重） */
  function firstSteps(r, c, color) {
    var ms = genMoves(color), out = [];
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.from.r !== r || m.from.c !== c) continue;
      var st = m.steps[0], dup = false;
      for (var j = 0; j < out.length; j++) {
        if (out[j].to.r === st.to.r && out[j].to.c === st.to.c) dup = true;
      }
      if (!dup) out.push(st);
    }
    return out;
  }

  function applyStep(from, st) {
    var p = bd[from.r][from.c];
    bd[from.r][from.c] = null;
    if (st.cap) bd[st.cap.r][st.cap.c] = null;
    bd[st.to.r][st.to.c] = p;
    var promoted = false;
    if (!p.k && st.to.r === promoRow(p.c)) { p.k = true; promoted = true; }
    return promoted;
  }

  /* ---------- 玩家 ---------- */
  function tap(r, c) {
    if (!app.isRunning() || done || turn !== HUMAN) return;
    var p = bd[r][c];
    if (p && p.c === HUMAN) {
      sel = { r: r, c: c };
      dests = firstSteps(r, c, HUMAN);
      if (dests.length) app.Sfx.click(); else app.Sfx.hit();
      paint();
      return;
    }
    if (!sel) return;
    var st = null;
    for (var i = 0; i < dests.length; i++) {
      if (dests[i].to.r === r && dests[i].to.c === c) st = dests[i];
    }
    if (!st) { sel = null; dests = []; paint(); return; }
    var promoted = applyStep(sel, st);
    if (st.cap) app.Sfx.hit(); else app.Sfx.pop();
    if (promoted) app.toast('升王！这枚棋子可以前后移动了');

    if (!promoted && jumpSeqs(st.to.r, st.to.c).length) {
      sel = { r: st.to.r, c: st.to.c };          // 连跳：同一枚子继续
      dests = firstSteps(sel.r, sel.c, HUMAN);
      if (!dests.length) { sel = null; afterMove(); return; }
      paint();
      updateHUD();
      return;
    }
    sel = null;
    dests = [];
    paint();
    afterMove();
  }

  /* ---------- 电脑 ---------- */
  /* 试走一步后，对方是否立刻能吃到子（用来避免白送棋子） */
  function hangsPiece(mv) {
    var snap = snapshot();
    var cur = mv.from, i;
    for (i = 0; i < mv.steps.length; i++) {
      applyStep(cur, mv.steps[i]);
      cur = mv.steps[i].to;
    }
    var danger = false;
    var replies = genMoves(HUMAN);
    for (i = 0; i < replies.length; i++) if (replies[i].caps > 0) { danger = true; break; }
    restore(snap);
    return danger;
  }

  function snapshot() {
    var s = [];
    for (var r = 0; r < N; r++) {
      s.push([]);
      for (var c = 0; c < N; c++) {
        var p = bd[r][c];
        s[r].push(p ? { c: p.c, k: p.k } : null);
      }
    }
    return s;
  }

  function restore(s) {
    for (var r = 0; r < N; r++) {
      bd[r] = [];
      for (var c = 0; c < N; c++) {
        var p = s[r][c];
        bd[r].push(p ? { c: p.c, k: p.k } : null);
      }
    }
  }

  function aiPlay() {
    if (done || turn !== AI) return;
    var ms = genMoves(AI);
    if (!ms.length) { finish('human'); return; }
    var maxC = 0, i;
    for (i = 0; i < ms.length; i++) if (ms[i].caps > maxC) maxC = ms[i].caps;
    var pool = [];
    for (i = 0; i < ms.length; i++) if (ms[i].caps === maxC) pool.push(ms[i]); // 优先吃子（吃最多）
    if (maxC === 0) {                                                          // 其次随机走
      var safe = [];
      for (i = 0; i < pool.length; i++) if (!hangsPiece(pool[i])) safe.push(pool[i]);
      if (safe.length) pool = safe;                                            // 但尽量不要白送子
    }
    var mv = app.choice(pool);
    var cur = mv.from;
    for (i = 0; i < mv.steps.length; i++) {
      applyStep(cur, mv.steps[i]);
      cur = mv.steps[i].to;
    }
    if (mv.caps) app.Sfx.hit(); else app.Sfx.pop();
    paint();
    afterMove();
  }

  /* 换手；新的一方无子可动即结束 */
  function afterMove() {
    turn = turn === HUMAN ? AI : HUMAN;
    if (!genMoves(turn).length) { finish(turn === HUMAN ? 'ai' : 'human'); return; }
    if (turn === AI) aiTimer = THINK;
    paint();
    updateHUD();
  }

  /* result：'human' = 玩家胜，'ai' = 电脑胜 */
  function finish(result) {
    done = true;
    aiTimer = 0;
    sel = null;
    dests = [];
    paint();
    var humanWon = result === 'human';
    var loser = humanWon ? AI : HUMAN;
    var reason = countOf(loser) === 0
      ? (humanWon ? '吃光了电脑的棋子' : '你的棋子被吃光了')
      : (humanWon ? '电脑已无子可动' : '你已无子可动');
    if (humanWon) {
      wins++;
      app.setScore(wins);
      updateHUD();
      app.win(reason + '，你赢了！累计胜场 ' + wins + ' 🎉');
    } else {
      updateHUD();
      app.gameOver(reason + '，这局电脑赢了。', '电脑获胜');
    }
  }

  /* ---------- 绘制 ---------- */
  function paint() {
    var movable = null;
    if (!done && turn === HUMAN && !sel) {
      movable = {};
      var ms = genMoves(HUMAN);
      for (var i = 0; i < ms.length; i++) movable[ms[i].from.r * N + ms[i].from.c] = true;
    }
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var p = bd[r][c];
        var cls = 'chk-sq ' + (((r + c) % 2) ? 'dark' : 'light');
        var txt = '';
        if (p) {
          cls += p.c === HUMAN ? ' b' : ' r';
          if (movable && movable[r * N + c]) cls += ' can';
          txt = p.k ? '♛' : '●';
        }
        if (sel && sel.r === r && sel.c === c) cls += ' sel';
        for (var k = 0; k < dests.length; k++) {
          if (dests[k].to.r === r && dests[k].to.c === c) { cls += ' dest'; break; }
        }
        cells[r * N + c].className = cls;
        cells[r * N + c].textContent = txt;
      }
    }
  }

  function update(dt) {
    if (aiTimer > 0) {
      aiTimer -= dt;
      if (aiTimer <= 0) { aiTimer = 0; aiPlay(); }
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
