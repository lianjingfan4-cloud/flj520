/* ============================================================
   开心农场 farm · DOM 经营类
   作物生长完全由 setStep 的 dt 驱动（暂停时也会暂停）
   ============================================================ */
(function () {
  'use strict';

  var COLS = 4, ROWS = 4, SIZE = COLS * ROWS;
  var GOAL = 200;          // 累计收入目标（金币）
  var START_COINS = 20;

  var CROPS = [
    { name: '萝卜', emoji: '🥕', cost: 5,  grow: 6,  sell: 12 },
    { name: '番茄', emoji: '🍅', cost: 12, grow: 11, sell: 30 },
    { name: '玉米', emoji: '🌽', cost: 24, grow: 18, sell: 62 },
    { name: '西瓜', emoji: '🍉', cost: 45, grow: 26, sell: 120 }
  ];

  var app = MG.mount({
    id: 'farm',
    title: '开心农场',
    emoji: '🌾',
    canvas: false,
    help: [
      '先选中一种种子，再点击空地播种（消耗金币）',
      '作物会随时间长大：🌱 → 🌿 → 成熟（带绿光）',
      '成熟后点击田地即可收获卖出，换成金币',
      '累计收入达到 <b>' + GOAL + '</b> 金币即通关'
    ]
  });

  var plots, plotEls, seedBtns, coins, earned, pick, ripe;

  /* ---------------- 构建 DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'farm';

  var bar = document.createElement('div');
  bar.className = 'farm-seeds';
  wrap.appendChild(bar);

  seedBtns = CROPS.map(function (c, i) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'farm-seed';
    b.innerHTML = '<span class="farm-seed-emoji">' + c.emoji + '</span>' +
                  '<span class="farm-seed-name">' + c.name + '</span>' +
                  '<span class="farm-seed-cost">' + c.cost + '💰</span>';
    b.addEventListener('click', function () { chooseSeed(i); });
    bar.appendChild(b);
    return b;
  });

  var grid = document.createElement('div');
  grid.className = 'farm-grid';
  wrap.appendChild(grid);

  var tip = document.createElement('div');
  tip.className = 'farm-tip';
  wrap.appendChild(tip);

  plotEls = [];
  for (var i = 0; i < SIZE; i++) {
    (function (idx) {
      var p = document.createElement('div');
      p.className = 'farm-plot';
      p.innerHTML = '<span class="farm-plot-emoji">🟫</span>' +
                    '<span class="farm-plot-bar"><i></i></span>';
      p.addEventListener('click', function () { tapPlot(idx); });
      grid.appendChild(p);
      plotEls.push(p);
    })(i);
  }

  app.stage.appendChild(wrap);

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    plots = [];
    for (var i = 0; i < SIZE; i++) plots.push(null);
    coins = START_COINS;
    earned = 0;
    pick = 0;
    ripe = 0;
    app.setScore(0);
    app.setStatus('进行中');
    tip.textContent = '选中种子后点击田地播种';
    syncSeeds();
    for (var k = 0; k < SIZE; k++) paint(k);
    updateHUD();
  }

  function chooseSeed(i) {
    if (!app.isRunning()) return;
    pick = i;
    syncSeeds();
    app.Sfx.click();
  }

  function syncSeeds() {
    seedBtns.forEach(function (b, k) { b.classList.toggle('on', k === pick); });
  }

  function tapPlot(i) {
    if (!app.isRunning()) return;
    var p = plots[i];
    if (!p) return plant(i);
    if (p.t >= CROPS[p.c].grow) return harvest(i);
    app.toast('还没成熟，再等等～');
    app.Sfx.beep(300, 0.06, 'triangle', 0.04);
  }

  function plant(i) {
    var c = CROPS[pick];
    if (coins < c.cost) {
      app.toast('金币不足（需要 ' + c.cost + '）');
      app.Sfx.hit();
      return;
    }
    coins -= c.cost;
    plots[i] = { c: pick, t: 0 };
    paint(i);
    updateHUD();
    app.Sfx.pop();
  }

  function harvest(i) {
    var p = plots[i];
    var c = CROPS[p.c];
    plots[i] = null;
    ripe--;
    coins += c.sell;
    earned += c.sell;
    app.setScore(earned);
    paint(i);
    updateHUD();
    app.Sfx.coin();
    if (earned >= GOAL) {
      app.setHUD('金币 ' + coins + ' · 累计收入 ' + earned);
      app.win('累计收入 ' + earned + ' 金币，农场大丰收！');
    }
  }

  function stageEmoji(t) {
    if (t < 0.34) return '🌱';
    if (t < 0.68) return '🌿';
    return '🍀';
  }

  function paint(i) {
    var p = plots[i], el = plotEls[i];
    var emojiEl = el.firstChild;
    var barEl = el.querySelector('i');
    if (!p) {
      el.className = 'farm-plot';
      if (emojiEl.textContent !== '🟫') emojiEl.textContent = '🟫';
      barEl.style.width = '0%';
      return;
    }
    var c = CROPS[p.c];
    var ratio = Math.min(1, p.t / c.grow);
    if (ratio >= 1) {
      el.className = 'farm-plot planted ripe';
      if (emojiEl.textContent !== c.emoji) emojiEl.textContent = c.emoji;
    } else {
      el.className = 'farm-plot planted';
      var em = stageEmoji(ratio);
      if (emojiEl.textContent !== em) emojiEl.textContent = em;
      barEl.style.width = Math.round(ratio * 100) + '%';
    }
  }

  function updateHUD() {
    app.setHUD('金币 ' + coins + ' · 成熟 ' + ripe + '/' + SIZE + ' · 目标 ' + GOAL);
  }

  function update(dt) {
    for (var i = 0; i < SIZE; i++) {
      var p = plots[i];
      if (!p) continue;
      var c = CROPS[p.c];
      if (p.t >= c.grow) continue;
      p.t += dt;
      if (p.t >= c.grow) {
        p.t = c.grow;
        ripe++;
        updateHUD();
        app.Sfx.beep(880, 0.05, 'triangle', 0.035);
      }
      paint(i);
    }
  }

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset();
})();
