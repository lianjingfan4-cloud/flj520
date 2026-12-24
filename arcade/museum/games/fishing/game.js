/* ============================================================
   钓鱼 fishing · 限时时机游戏（DOM 指针条，指针由 setStep 的 dt 驱动）
   抛竿 → 指针来回移动 → 在绿色有效区内收线即成功
   ============================================================ */
(function () {
  'use strict';

  var TOTAL = 60;      // 限时（秒）
  var TARGET = 200;    // 通关分数线
  var FLASH = 0.6;     // 结果停留时间

  var FISH = [
    { name: '小鱼',   emoji: '🐟', zone: 0.28, speed: 0.80, score: 10,  w: 32 },
    { name: '中鱼',   emoji: '🐠', zone: 0.20, speed: 1.05, score: 25,  w: 28 },
    { name: '大鱼',   emoji: '🐡', zone: 0.14, speed: 1.35, score: 45,  w: 22 },
    { name: '巨型鱼', emoji: '🦈', zone: 0.10, speed: 1.70, score: 90,  w: 12 },
    { name: '传说鱼', emoji: '🐋', zone: 0.07, speed: 2.20, score: 160, w: 6 }
  ];

  var app = MG.mount({
    id: 'fishing',
    title: '钓鱼',
    emoji: '🎣',
    canvas: false,
    help: [
      '点击「抛竿」开始，指针会在水面上来回移动',
      '在<b>绿色有效区</b>内点击「收线」或按 <kbd>空格</kbd> 即可上钩',
      '鱼越大，有效区越窄、分数越高：🐟10 · 🐠25 · 🐡45 · 🦈90 · 🐋160',
      '连续上钩会有连击加分；' + TOTAL + ' 秒内拿到 <b>' + TARGET + '</b> 分即通关'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'fs-wrap';
  app.stage.appendChild(wrap);

  var track, zoneEl, needleEl, timeEl, countEl, comboEl, fishEl, btn, logEl, msgEl;
  var G;

  function build() {
    wrap.innerHTML =
      '<div class="fs-top">' +
        '<span class="fs-chip" data-ref="time">⏱ 60.0s</span>' +
        '<span class="fs-chip" data-ref="count">🎣 鱼获 0</span>' +
        '<span class="fs-chip" data-ref="combo">🔥 连击 0</span>' +
        '<span class="fs-chip" data-ref="best">🏆 最高分 ' + app.getBest() + '</span>' +
      '</div>' +
      '<div class="fs-fish" data-ref="fish">🎣 点「抛竿」开始</div>' +
      '<div class="fs-track" data-ref="track">' +
        '<div class="fs-zone" data-ref="zone"></div>' +
        '<div class="fs-needle" data-ref="needle" style="left:0%"></div>' +
      '</div>' +
      '<button class="mg-btn mg-primary fs-btn" data-ref="btn">🎣 抛竿（空格）</button>' +
      '<div class="fs-msg" data-ref="msg">风平浪静，适合钓鱼。</div>' +
      '<div class="fs-log" data-ref="log"></div>';

    track = wrap.querySelector('[data-ref="track"]');
    zoneEl = wrap.querySelector('[data-ref="zone"]');
    needleEl = wrap.querySelector('[data-ref="needle"]');
    timeEl = wrap.querySelector('[data-ref="time"]');
    countEl = wrap.querySelector('[data-ref="count"]');
    comboEl = wrap.querySelector('[data-ref="combo"]');
    fishEl = wrap.querySelector('[data-ref="fish"]');
    btn = wrap.querySelector('[data-ref="btn"]');
    msgEl = wrap.querySelector('[data-ref="msg"]');
    logEl = wrap.querySelector('[data-ref="log"]');
    var bestEl = wrap.querySelector('[data-ref="best"]');

    btn.addEventListener('click', act);
    track.addEventListener('click', act);
    if (bestEl) bestEl.textContent = '🏆 最高分 ' + app.getBest();
  }

  /* ---------- 逻辑 ---------- */
  function pickFish() {
    var total = 0, i;
    for (i = 0; i < FISH.length; i++) total += FISH[i].w;
    var r = Math.random() * total;
    for (i = 0; i < FISH.length; i++) {
      r -= FISH[i].w;
      if (r <= 0) return FISH[i];
    }
    return FISH[0];
  }

  function reset() {
    build();
    G = {
      mode: 'wait',        // wait | cast | flash | over
      time: TOTAL,
      score: 0,
      caught: 0,
      streak: 0,
      best: null,
      fish: null,
      pos: 0,
      dir: 1,
      zoneA: 0.3,
      zoneB: 0.6,
      flashT: 0,
      hits: [],
      over: false,
      lastHud: ''
    };
    needleEl.style.left = '0%';
    needleEl.style.opacity = '0';
    zoneEl.style.left = '45%';
    zoneEl.style.width = '10%';
    btn.textContent = '🎣 抛竿（空格）';
    fishEl.innerHTML = '🎣 点「抛竿」开始';
    msgEl.innerHTML = '风平浪静，适合钓鱼。';
    logEl.innerHTML = '';
    timeEl.textContent = '⏱ ' + TOTAL.toFixed(1) + 's';
    countEl.textContent = '🎣 鱼获 0';
    comboEl.textContent = '🔥 连击 0';
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('⏱ ' + TOTAL.toFixed(1) + 's · 鱼获 0');
    G.lastHud = '⏱ ' + TOTAL.toFixed(1) + 's · 鱼获 0';
  }

  function cast() {
    G.fish = pickFish();
    G.mode = 'cast';
    var z = G.fish.zone;
    G.zoneA = app.rand(z / 2 + 0.03, 1 - z / 2 - 0.03);
    G.zoneB = G.zoneA + z;
    G.pos = app.rand(0, 1);
    G.dir = Math.random() < 0.5 ? 1 : -1;

    zoneEl.style.left = (G.zoneA * 100).toFixed(2) + '%';
    zoneEl.style.width = (z * 100).toFixed(2) + '%';
    needleEl.style.opacity = '1';
    needleEl.style.left = (G.pos * 100).toFixed(2) + '%';
    btn.textContent = '⬆️ 收线！（空格）';
    fishEl.innerHTML = '水下有动静：<b>' + G.fish.emoji + ' ' + G.fish.name + '</b> · 有效区 ' +
                       Math.round(z * 100) + '% · 价值 ' + G.fish.score + ' 分';
    app.Sfx.beep(520, 0.06, 'sine', 0.05);
  }

  function reel() {
    var hit = G.pos >= G.zoneA && G.pos <= G.zoneB;
    G.mode = 'flash';
    G.flashT = FLASH;

    if (hit) {
      G.streak++;
      var bonus = Math.min(G.streak - 1, 5) * 5;
      var gained = G.fish.score + bonus;
      G.score += gained;
      G.caught++;
      app.setScore(G.score);
      app.Sfx.coin();
      if (!G.best || G.fish.score > G.best.score) G.best = G.fish;
      G.hits.unshift(G.fish.emoji + G.fish.name);
      if (G.hits.length > 8) G.hits.pop();
      msgEl.innerHTML = '✅ 上钩！<b>' + G.fish.emoji + ' ' + G.fish.name + '</b> +' + G.fish.score +
                        (bonus ? ' · 连击 +' + bonus : '');
      logEl.innerHTML = G.hits.map(function (h) { return '<span class="fs-item">' + h + '</span>'; }).join('');
      btn.textContent = '✅ 收线成功';
    } else {
      G.streak = 0;
      app.Sfx.hit();
      msgEl.innerHTML = '❌ 收线太急，鱼跑了（指针 ' + Math.round(G.pos * 100) + '%，有效区 ' +
                        Math.round(G.zoneA * 100) + '~' + Math.round(G.zoneB * 100) + '%）';
      btn.textContent = '❌ 空竿';
    }
    needleEl.style.opacity = '1';
    countEl.textContent = '🎣 鱼获 ' + G.caught;
    comboEl.textContent = '🔥 连击 ' + G.streak;
  }

  function settle() {
    G.over = true;
    G.mode = 'over';
    needleEl.style.opacity = '0';
    btn.textContent = '⏱ 时间到';
    var detail = '共钓上 ' + G.caught + ' 条鱼，得分 ' + G.score +
                 (G.best ? '，最大鱼获 ' + G.best.emoji + G.best.name : '，一条也没钓到');
    if (G.score >= TARGET) app.win(detail, '🎣 满载而归');
    else app.gameOver(detail + '（目标 ' + TARGET + ' 分）');
  }

  function act() {
    if (!app.isRunning() || G.over) return;
    if (G.mode === 'wait') cast();
    else if (G.mode === 'cast') reel();
  }

  /* ---------- 每帧更新（全部由 dt 驱动，暂停即停） ---------- */
  function update(dt) {
    if (G.over) return;

    G.time -= dt;
    if (G.time <= 0) { G.time = 0; syncTime(); settle(); return; }

    if (G.mode === 'cast') {
      G.pos += G.dir * G.fish.speed * dt;
      if (G.pos <= 0) { G.pos = 0; G.dir = 1; }
      else if (G.pos >= 1) { G.pos = 1; G.dir = -1; }
      needleEl.style.left = (G.pos * 100).toFixed(2) + '%';
    } else if (G.mode === 'flash') {
      G.flashT -= dt;
      if (G.flashT <= 0) {
        G.mode = 'wait';
        needleEl.style.opacity = '0';
        zoneEl.style.left = '45%';
        zoneEl.style.width = '10%';
        fishEl.innerHTML = '🎣 再抛一竿吧';
        btn.textContent = '🎣 抛竿（空格）';
      }
    }

    syncTime();
  }

  function syncTime() {
    var t = G.time.toFixed(1);
    timeEl.textContent = '⏱ ' + t + 's';
    timeEl.className = 'fs-chip' + (G.time <= 10 ? ' fs-low' : '');
    var hudText = '⏱ ' + t + 's · 鱼获 ' + G.caught;
    if (hudText !== G.lastHud) { G.lastHud = hudText; app.setHUD(hudText); }
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (e.code === 'Space') { act(); }
  });

  /* ---------- 生命周期 ---------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset();
  app.render();
})();
