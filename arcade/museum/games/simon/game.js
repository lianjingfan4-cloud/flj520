/* ============================================================
   记忆序列 simon · DOM 交互类
   4 个彩色按钮（不同音高）；序列每回合 +1，复现成功 长度×10 分。
   播放与闪烁全部由 setStep(update) 计时驱动 —— 暂停时也会停下，
   不使用 setTimeout，因此不会在暂停后继续“偷跑”。
   ============================================================ */
(function () {
  'use strict';

  var PADS = [
    { name: '红', freq: 261.63, cls: 'p0' },
    { name: '绿', freq: 329.63, cls: 'p1' },
    { name: '蓝', freq: 392.00, cls: 'p2' },
    { name: '黄', freq: 523.25, cls: 'p3' }
  ];
  var KEYS = { '1': 0, '2': 1, '3': 2, '4': 3, 'a': 0, 's': 1, 'd': 2, 'f': 3 };

  var app = MG.mount({
    id: 'simon',
    title: '记忆序列',
    emoji: '🎚️',
    canvas: false,
    help: [
      '四个按钮会依次<b>闪烁并播放不同音高</b>',
      '按同样顺序复现：点击按钮，或按 <kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd>（也可 <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd>）',
      '每通过一关，序列会加长 1 位',
      '按错即结束，分数 = <b>正确长度 × 10</b>'
    ]
  });

  var seq, idx, mode, score, lit, litT, wait, play, grow;

  /* ---------------- 构建 DOM ---------------- */
  var board = document.createElement('div');
  board.className = 'simon-board';
  var padEls = [];

  PADS.forEach(function (p, k) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'simon-pad ' + p.cls;
    b.innerHTML = '<span class="simon-num">' + (k + 1) + '</span>' +
                  '<span class="simon-name">' + p.name + '</span>';
    b.addEventListener('click', function () { press(k); });
    board.appendChild(b);
    padEls.push(b);
  });

  var tip = document.createElement('div');
  tip.className = 'simon-tip';

  var wrap = document.createElement('div');
  wrap.className = 'simon-wrap';
  wrap.appendChild(board);
  wrap.appendChild(tip);
  app.stage.appendChild(wrap);

  /* ---------------- 状态 ---------------- */
  function reset() {
    seq = [];
    idx = 0;
    mode = 'wait';
    score = 0;
    lit = -1;
    litT = 0;
    wait = 0.6;
    play = { i: 0, t: 0 };
    grow = false;
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('长度 0');
    paintPads();
    paintTip();
  }

  function advance() {
    seq.push(app.randInt(0, 3));
    idx = 0;
    mode = 'wait';
    wait = 0.65;
    grow = false;
    app.setHUD('长度 ' + seq.length);
    paintTip();
  }

  function light(k, dur) {
    lit = k;
    litT = dur;
    paintPads();
  }

  function paintPads() {
    for (var i = 0; i < 4; i++) padEls[i].classList.toggle('lit', lit === i);
  }

  function paintTip() {
    if (mode === 'wait' || mode === 'play') tip.textContent = '👀 看好了…';
    else if (mode === 'input') tip.textContent = '🎮 轮到你了（' + idx + '/' + seq.length + '）';
    else tip.textContent = '按错了，点「重开」再来一次';
  }

  /* ---------------- 逐帧推进 ---------------- */
  function update(dt) {
    if (litT > 0) {
      litT -= dt;
      if (litT <= 0) { lit = -1; paintPads(); }
    }

    if (mode === 'wait') {
      wait -= dt;
      if (wait <= 0) {
        if (grow) { advance(); return; }
        mode = 'play';
        play = { i: 0, t: 0 };
        paintTip();
      }
      return;
    }

    if (mode !== 'play') return;

    play.t -= dt;
    if (play.t > 0) return;

    if (play.i >= seq.length) { mode = 'input'; idx = 0; paintTip(); return; }

    var k = seq[play.i++];
    light(k, 0.34);
    app.Sfx.beep(PADS[k].freq, 0.3, 'sine', 0.07);
    // 最后一个音符熄灭后马上交还控制权，玩家不用等一整个间隔
    play.t = play.i >= seq.length ? 0.4 : 0.55;
  }

  /* ---------------- 玩家输入 ---------------- */
  function press(k) {
    if (!app.isRunning() || mode !== 'input') return;
    light(k, 0.22);
    app.Sfx.beep(PADS[k].freq, 0.16, 'sine', 0.06);

    if (k === seq[idx]) {
      idx++;
      paintTip();
      if (idx >= seq.length) {
        score = seq.length * 10;
        app.setScore(score);
        app.Sfx.coin();
        mode = 'wait';
        wait = 0.8;
        grow = true;
        paintTip();
      }
      return;
    }

    mode = 'over';
    var got = seq.length - 1;
    app.setHUD('长度 ' + got);
    paintTip();
    app.gameOver('记住了 ' + got + ' 位，得分 ' + score);
  }

  app.onKey(function (e) {
    if (!app.isRunning()) return;
    var k = KEYS[String(e.key).toLowerCase()];
    if (k === undefined) return;
    press(k);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', function () { reset(); advance(); });
  app.on('restart', function () { reset(); advance(); });
  app.setStep(function (dt) { if (app.isRunning()) update(dt); });
  reset();
  app.render();
})();
