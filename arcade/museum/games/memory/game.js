/* ============================================================
   记忆翻牌 memory · 参考实现（DOM 交互类，翻转用 update 计时、
   不依赖 setTimeout，因此暂停时倒计时也会停）
   ============================================================ */
(function () {
  'use strict';

  var EMOJIS = ['🍎', '🍌', '🍇', '🍓', '🍒', '🥝', '🍍', '🥥'];
  var PAIRS = EMOJIS.length;
  var FLIP_BACK = 0.75; // 秒

  var app = MG.mount({
    id: 'memory',
    title: '记忆翻牌',
    emoji: '🃏',
    canvas: false,
    help: [
      '点击（触摸）翻开两张卡片',
      '两张图案相同即配对成功，<b>+100</b> 分',
      '配对失败会短暂展示，<b>-10</b> 分',
      '把所有卡片配对成功即通关'
    ]
  });

  var deck, els, first, second, matched, moves, score, pending;

  /* ---------- 构建 DOM ---------- */
  var board = document.createElement('div');
  board.className = 'mem-board';
  app.stage.appendChild(board);

  els = [];
  for (var i = 0; i < PAIRS * 2; i++) {
    var card = document.createElement('div');
    card.className = 'mem-card';
    card.innerHTML =
      '<div class="mem-inner">' +
        '<div class="mem-face mem-front">❓</div>' +
        '<div class="mem-face mem-back"></div>' +
      '</div>';
    card.dataset.index = String(i);
    board.appendChild(card);
    els.push(card);
    (function (idx) {
      card.addEventListener('click', function () { flip(idx); });
    })(i);
  }

  /* ---------- 逻辑 ---------- */
  function reset() {
    deck = app.shuffle(EMOJIS.concat(EMOJIS));
    first = second = null;
    matched = 0;
    moves = 0;
    score = 0;
    pending = null;
    app.setScore(0);
    app.setHUD('配对 0/' + PAIRS + ' · 步数 0');
    app.setStatus('进行中');
    els.forEach(function (el, idx) {
      el.className = 'mem-card';
      el.querySelector('.mem-back').textContent = deck[idx];
    });
  }

  function show(idx, on) {
    els[idx].classList.toggle('flipped', on);
  }

  function flip(idx) {
    if (!app.isRunning() || pending) return;
    if (first === idx) return;
    if (els[idx].classList.contains('matched') || els[idx].classList.contains('flipped')) return;

    show(idx, true);
    app.Sfx.click();

    if (first === null) { first = idx; return; }
    second = idx;
    moves++;

    if (deck[first] === deck[second]) {
      els[first].classList.add('matched');
      els[second].classList.add('matched');
      matched++;
      score += 100;
      app.setScore(score);
      app.Sfx.coin();
      first = second = null;
      updateHUD();
      if (matched === PAIRS) {
        app.win('全部配对完成！步数 ' + moves + '，得分 ' + score);
      }
    } else {
      score = Math.max(0, score - 10);
      app.setScore(score);
      app.Sfx.hit();
      pending = { a: first, b: second, t: FLIP_BACK };
      first = second = null;
      updateHUD();
    }
  }

  function updateHUD() {
    app.setHUD('配对 ' + matched + '/' + PAIRS + ' · 步数 ' + moves);
  }

  function update(dt) {
    if (pending) {
      pending.t -= dt;
      if (pending.t <= 0) {
        show(pending.a, false);
        show(pending.b, false);
        pending = null;
      }
    }
  }

  /* ---------- 启动 ---------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset();
})();
