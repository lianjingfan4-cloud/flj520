/* ============================================================
   节奏点击 rhythm · Canvas 实时类参考
   4 条轨道音符自上而下下落，D/F/J/K 或点击轨道击中；
   判定 Perfect / Good / Miss，累计连击；失误太多或曲终结算。
   ============================================================ */
(function () {
  'use strict';

  var W = 420, H = 560;
  var LANES = 4;
  var LANE_W = W / LANES;
  var HIT_Y = H - 96;
  var SPEED = 330;                 // 音符下落速度 px/s
  var BEAT = 0.5;                  // 120 BPM
  var LEAD = 2.0;                  // 首个音符的拍点（留出准备时间）
  var TRAVEL = HIT_Y / SPEED;       // 音符从顶部落到判定线的耗时
  var W_PERFECT = 0.085, W_GOOD = 0.17, W_MISS = 0.24;
  var SONG_LEN = 90;               // 曲目时长（秒）
  var MAX_MISS = 10;
  var TAU = Math.PI * 2;

  var PATTERN = [0, 2, 1, 3, 2, 0, 3, 1];
  var LANE_COLOR = ['#f472b6', '#38bdf8', '#4ade80', '#facc15'];
  var LANE_KEY = ['D', 'F', 'J', 'K'];

  var app = MG.mount({
    id: 'rhythm',
    title: '节奏点击',
    emoji: '🎵',
    canvas: { width: W, height: H },
    help: [
      '音符落到判定线时按 <kbd>D</kbd><kbd>F</kbd><kbd>J</kbd><kbd>K</kbd>（对应 4 条轨道）',
      '触屏：直接点击下落的轨道即可',
      '判定 <b>Perfect +100</b> / <b>Good +50</b>，连击越高加分越多',
      '失误 10 次或曲目结束即结算'
    ]
  });

  var notes, songTime, nextBeat, score, combo, bestCombo, missCount, dead;
  var judge = { text: '', color: '#fff', life: 0 };
  var flash = [0, 0, 0, 0];
  var hitCounts = { perfect: 0, good: 0, miss: 0 };

  /* ---------------- 谱面（循环生成，无真实音频） ---------------- */
  function chart(i) {
    var bar = Math.floor(i / 8), pos = i % 8;
    if (pos === 0) return [0, 3];
    if (pos === 4) return [1, 2];
    if (pos === 2 && bar % 3 === 2) return [0, 1, 2, 3];
    return [PATTERN[(i * 3 + bar) % PATTERN.length]];
  }

  function reset() {
    notes = [];
    songTime = 0;
    nextBeat = 0;
    score = 0;
    combo = 0;
    bestCombo = 0;
    missCount = 0;
    dead = false;
    judge = { text: '', color: '#fff', life: 0 };
    flash = [0, 0, 0, 0];
    hitCounts = { perfect: 0, good: 0, miss: 0 };
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('连击 0 · 失误 0/' + MAX_MISS);
  }

  /* ---------------- 判定 ---------------- */
  function judgeLane(lane) {
    if (dead) return;
    var best = null, bestD = 1e9;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.judged || n.lane !== lane) continue;
      var d = Math.abs(n.hit - songTime);
      if (d < bestD) { bestD = d; best = n; }
    }
    flash[lane] = 0.18;
    if (!best || bestD > W_GOOD) {
      // 空敲：只做视觉反馈，不扣分
      judge = { text: '', color: '#94a3b8', life: 0.18 };
      app.Sfx.click();
      return;
    }
    best.judged = true;
    var perfect = bestD <= W_PERFECT;
    combo++;
    if (combo > bestCombo) bestCombo = combo;
    var base = perfect ? 100 : 50;
    score += base + Math.min(60, combo * 2);
    if (perfect) hitCounts.perfect++; else hitCounts.good++;
    judge = { text: perfect ? 'PERFECT' : 'GOOD', color: perfect ? '#facc15' : '#4ade80', life: 0.55 };
    if (perfect) app.Sfx.coin(); else app.Sfx.pop();
    app.setScore(score);
    app.setHUD('连击 ' + combo + ' · 失误 ' + missCount + '/' + MAX_MISS);
  }

  /* ---------------- 逻辑 ---------------- */
  function update(dt) {
    if (dead) return;
    songTime += dt;

    // 按拍点生成音符（有界循环）
    var guard = 0;
    while (guard++ < 8) {
      var hitT = LEAD + nextBeat * BEAT;
      if (songTime < hitT - TRAVEL) break;
      var lanes = chart(nextBeat);
      for (var k = 0; k < lanes.length; k++) {
        notes.push({ lane: lanes[k], hit: hitT, judged: false });
      }
      nextBeat++;
    }

    // 漏接判定 + 回收
    var keep = [];
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (!n.judged && songTime - n.hit > W_MISS) {
        n.judged = true;
        missCount++;
        hitCounts.miss++;
        combo = 0;
        judge = { text: 'MISS', color: '#f87171', life: 0.45 };
        app.Sfx.hit();
        app.setHUD('连击 0 · 失误 ' + Math.min(missCount, MAX_MISS) + '/' + MAX_MISS);
      }
      if (songTime - n.hit <= 0.7) keep.push(n);
    }
    notes = keep;

    for (i = 0; i < LANES; i++) if (flash[i] > 0) flash[i] = Math.max(0, flash[i] - dt);
    if (judge.life > 0) judge.life = Math.max(0, judge.life - dt);

    if (missCount >= MAX_MISS) {
      dead = true;
      app.gameOver('失误过多，得分 ' + score + '（Perfect ' + hitCounts.perfect + ' / Good ' + hitCounts.good + '）');
      return;
    }
    if (songTime >= SONG_LEN) {
      dead = true;
      app.win('曲终！最大连击 ' + bestCombo + '，得分 ' + score);
    }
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

    c.fillStyle = '#080b16';
    c.fillRect(0, 0, W, H);

    // 轨道背景
    for (var i = 0; i < LANES; i++) {
      var x = i * LANE_W;
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.028)' : 'rgba(255,255,255,.012)';
      c.fillRect(x, 0, LANE_W, H);
      if (flash[i] > 0) {
        c.fillStyle = LANE_COLOR[i];
        c.globalAlpha = flash[i] * 1.8;
        c.fillRect(x, HIT_Y - 90, LANE_W, H - (HIT_Y - 90));
        c.globalAlpha = 1;
      }
      c.strokeStyle = 'rgba(255,255,255,.10)';
      c.lineWidth = 1;
      c.beginPath(); c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, H); c.stroke();
    }

    // 判定线 + 按键靶
    c.strokeStyle = 'rgba(226,232,240,.75)';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, HIT_Y); c.lineTo(W, HIT_Y); c.stroke();
    var beatPulse = 1 - (songTime % BEAT) / BEAT;
    for (i = 0; i < LANES; i++) {
      c.strokeStyle = LANE_COLOR[i];
      c.lineWidth = 3;
      c.globalAlpha = 0.35 + 0.5 * beatPulse;
      c.beginPath(); c.arc(i * LANE_W + LANE_W / 2, HIT_Y, 22, 0, TAU); c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = 'rgba(226,232,240,.55)';
      c.font = 'bold 15px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(LANE_KEY[i], i * LANE_W + LANE_W / 2, HIT_Y + 48);
    }

    // 音符
    for (i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.judged) continue;
      var y = HIT_Y - (n.hit - songTime) * SPEED;
      if (y < -40 || y > H + 40) continue;
      c.fillStyle = LANE_COLOR[n.lane];
      c.globalAlpha = 0.28;
      roundRect(c, n.lane * LANE_W + 8, y - 11, LANE_W - 16, 22, 8); c.fill();
      c.globalAlpha = 1;
      roundRect(c, n.lane * LANE_W + 14, y - 8, LANE_W - 28, 16, 6); c.fill();
    }

    // 判定文字
    if (judge.life > 0 && judge.text) {
      c.globalAlpha = Math.min(1, judge.life * 2.4);
      c.fillStyle = judge.color;
      c.font = 'bold 30px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(judge.text, W / 2, HIT_Y - 130);
      c.globalAlpha = 1;
    }

    // 连击
    if (combo > 1) {
      c.fillStyle = 'rgba(226,232,240,.92)';
      c.font = 'bold 34px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText(String(combo), W / 2, 92);
      c.fillStyle = 'rgba(148,163,184,.9)';
      c.font = 'bold 13px system-ui, sans-serif';
      c.fillText('COMBO', W / 2, 110);
    }

    // 进度条
    var prog = app.clamp(songTime / SONG_LEN, 0, 1);
    c.fillStyle = 'rgba(255,255,255,.10)';
    c.fillRect(0, 0, W, 5);
    c.fillStyle = '#22d3ee';
    c.fillRect(0, 0, W * prog, 5);

    // 未开始提示
    if (songTime < LEAD - TRAVEL && app.isRunning()) {
      c.fillStyle = 'rgba(148,163,184,.85)';
      c.font = '13px system-ui, sans-serif';
      c.textAlign = 'center';
      c.fillText('准备……', W / 2, H - 24);
    }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = e.key.toLowerCase();
    var lane = -1;
    if (k === 'd') lane = 0;
    else if (k === 'f') lane = 1;
    else if (k === 'j') lane = 2;
    else if (k === 'k') lane = 3;
    if (lane >= 0) judgeLane(lane);
  });

  app.onPointer(function (p) {
    if (p.type !== 'down' || !app.isRunning()) return;
    var lane = Math.floor(p.x / LANE_W);
    judgeLane(app.clamp(lane, 0, LANES - 1));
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
