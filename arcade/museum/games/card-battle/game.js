/* ============================================================
   卡牌战斗 card-battle · 回合制卡牌（DOM 手牌 + 能量）
   每回合 3 点能量、5 张手牌；结束回合后敌人按简单 AI 行动
   ============================================================ */
(function () {
  'use strict';

  var HAND_SIZE = 5;
  var ENERGY = 3;
  var PLAYER_HP = 52;
  var ENEMY_HP = 50;
  var ENEMY_WAIT = 0.8;   // 敌人回合的停顿（用 dt 计时，暂停也会停）

  var CARDS = {
    strike: { name: '挥砍', emoji: '⚔️', cost: 1, dmg: 6,  desc: '造成 6 点伤害' },
    heavy:  { name: '重击', emoji: '🗡️', cost: 2, dmg: 13, desc: '造成 13 点伤害' },
    guard:  { name: '格挡', emoji: '🛡️', cost: 1, block: 7, desc: '获得 7 点格挡' },
    heal:   { name: '治疗', emoji: '✨', cost: 2, heal: 9,  desc: '回复 9 点生命' },
    draw:   { name: '抽牌', emoji: '🎲', cost: 0, draw: 2,  desc: '抽 2 张牌' },
    bolt:   { name: '闪电', emoji: '⚡', cost: 1, dmg: 4, draw: 1, desc: '4 伤害并抽 1 张' }
  };
  var DECK = ['strike', 'strike', 'strike', 'strike', 'heavy', 'heavy',
              'guard', 'guard', 'guard', 'heal', 'draw', 'bolt'];

  var app = MG.mount({
    id: 'card-battle',
    title: '卡牌战斗',
    emoji: '🎴',
    canvas: false,
    help: [
      '点击手牌消耗能量打出，也可按 <kbd>1</kbd>~<kbd>5</kbd> 出牌',
      '每回合 <b>3</b> 点能量、抽满 <b>5</b> 张手牌；格挡会在自己回合开始时清空',
      '点「结束回合」或按 <kbd>空格</kbd> 让敌人行动',
      '抽牌堆用完后会把弃牌堆洗回来循环使用',
      '击败 👹 石像鬼即胜利，自己血量归零则失败'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'cb-wrap';
  app.stage.appendChild(wrap);

  var G;   // 游戏状态

  /* ---------- 逻辑 ---------- */
  function reset() {
    G = {
      php: PLAYER_HP, pmax: PLAYER_HP, pblock: 0,
      ehp: ENEMY_HP, emax: ENEMY_HP, eblock: 0,
      energy: ENERGY,
      hand: [], draw: app.shuffle(DECK), discard: [],
      turn: 'player', timer: 0, intent: 'attack',
      dealt: 0, turnNo: 1, over: false,
      log: ['👹 石像鬼挡住了去路，战斗开始！']
    };
    app.setScore(0);
    app.setStatus('进行中');
    startPlayerTurn(true);
    render();
  }

  function log(html) {
    G.log.unshift(html);
    if (G.log.length > 8) G.log.pop();
  }

  function drawCards(n) {
    for (var i = 0; i < n; i++) {
      if (!G.draw.length) {
        if (!G.discard.length) return;
        G.draw = app.shuffle(G.discard);
        G.discard = [];
      }
      G.hand.push(G.draw.pop());
    }
  }

  function hud() {
    return '❤️ ' + Math.max(0, G.php) + '/' + G.pmax + ' · ⚡ ' + G.energy + '/' + ENERGY +
           ' · 敌人 ' + Math.max(0, G.ehp) + '/' + G.emax;
  }

  function pickIntent() {
    if (G.ehp <= G.emax * 0.4 && Math.random() < 0.35) return 'heal';
    if (Math.random() < 0.3) return 'defend';
    return 'attack';
  }

  function startPlayerTurn(first) {
    G.turn = 'player';
    G.pblock = 0;
    G.energy = ENERGY;
    G.intent = pickIntent();
    drawCards(HAND_SIZE);
    if (!first) G.turnNo++;
    app.setHUD(hud());
  }

  function damageEnemy(n) {
    var absorbed = Math.min(G.eblock, n);
    G.eblock -= absorbed;
    var rest = n - absorbed;
    G.ehp = Math.max(0, G.ehp - rest);
    G.dealt += rest;
    app.setScore(G.dealt);
    return rest;
  }

  function playCard(i) {
    if (!app.isRunning() || G.over || G.turn !== 'player') return;
    var id = G.hand[i];
    if (!id) return;
    var c = CARDS[id];
    if (G.energy < c.cost) {
      app.Sfx.hit();
      app.toast('能量不足（需要 ' + c.cost + ' 点）');
      return;
    }

    G.energy -= c.cost;
    G.hand.splice(i, 1);
    G.discard.push(id);
    app.Sfx.click();

    if (c.dmg) {
      var real = damageEnemy(c.dmg);
      if (real > 0) app.Sfx.hit();
      log('你打出 ' + c.emoji + c.name + '，造成 ' + real + ' 点伤害');
    }
    if (c.block) { G.pblock += c.block; log('你打出 🛡️格挡，获得 ' + c.block + ' 点格挡'); }
    if (c.heal) {
      var before = G.php;
      G.php = Math.min(G.pmax, G.php + c.heal);
      app.Sfx.coin();
      log('你打出 ✨治疗，回复 ' + (G.php - before) + ' 点生命');
    }
    if (c.draw) { drawCards(c.draw); log('你打出 🎲抽牌，抽了 ' + c.draw + ' 张'); }

    app.setHUD(hud());

    if (G.ehp <= 0) {
      G.over = true;
      render();
      app.win('第 ' + G.turnNo + ' 回合击败了石像鬼！累计造成 ' + G.dealt + ' 点伤害，剩余生命 ' + G.php, '🎉 战斗胜利');
      return;
    }
    render();
  }

  function endTurn() {
    if (!app.isRunning() || G.over || G.turn !== 'player') return;
    app.Sfx.click();
    G.discard = G.discard.concat(G.hand);
    G.hand = [];
    G.turn = 'enemy';
    G.timer = ENEMY_WAIT;
    log('—— 你结束了回合 ——');
    render();
  }

  function enemyTurn() {
    G.eblock = 0;

    if (G.intent === 'heal') {
      var before = G.ehp;
      G.ehp = Math.min(G.emax, G.ehp + 8);
      log('👹 石像鬼回血 ' + (G.ehp - before) + ' 点');
    } else if (G.intent === 'defend') {
      G.eblock += 7;
      log('👹 石像鬼举盾，获得 7 点格挡');
    } else {
      var dmg = app.randInt(7, 11);
      var absorbed = Math.min(G.pblock, dmg);
      G.pblock -= absorbed;
      var real = dmg - absorbed;
      G.php = Math.max(0, G.php - real);
      if (real > 0) app.Sfx.hit();
      log('👹 石像鬼攻击 ' + dmg + ' 点（格挡 ' + absorbed + '），你受到 ' + real + ' 点伤害');
    }

    if (G.php <= 0) {
      G.over = true;
      app.setHUD(hud());
      render();
      app.gameOver('你被石像鬼击倒了，坚持了 ' + G.turnNo + ' 回合，造成 ' + G.dealt + ' 点伤害。');
      return;
    }

    startPlayerTurn(false);
    log('☀️ 第 ' + G.turnNo + ' 回合：能量已恢复，手牌 ' + G.hand.length + ' 张');
    render();
  }

  function update(dt) {
    if (G.turn !== 'enemy' || G.over) return;
    G.timer -= dt;
    if (G.timer <= 0) enemyTurn();
  }

  /* ---------- 渲染 ---------- */
  function bar(cls, cur, max) {
    var pct = Math.max(0, Math.min(100, (cur / max) * 100));
    return '<div class="cb-bar"><div class="cb-fill ' + cls + '" style="width:' + pct + '%"></div></div>';
  }

  var INTENT_TEXT = {
    attack: '意图：攻击',
    defend: '意图：防御',
    heal: '意图：回血'
  };

  function render() {
    var handHTML = G.hand.map(function (id, i) {
      var c = CARDS[id];
      var dis = (G.turn !== 'player' || G.over || G.energy < c.cost) ? ' disabled' : '';
      return '<button class="cb-card" data-card="' + i + '"' + dis + '>' +
               '<span class="cb-cost">⚡' + c.cost + '</span>' +
               '<span class="cb-emoji">' + c.emoji + '</span>' +
               '<span class="cb-name">' + (i + 1) + '. ' + c.name + '</span>' +
               '<span class="cb-desc">' + c.desc + '</span>' +
             '</button>';
    }).join('') || '<div class="mg-muted">没有手牌了，结束回合吧</div>';

    wrap.innerHTML =
      '<div class="cb-side cb-enemy">' +
        '<span class="cb-who">👹 石像鬼</span>' +
        bar('cb-ehp', Math.max(0, G.ehp), G.emax) +
        '<span class="cb-num">' + Math.max(0, G.ehp) + '/' + G.emax +
          (G.eblock ? ' 🛡' + G.eblock : '') + ' · ' + INTENT_TEXT[G.intent] + '</span>' +
      '</div>' +

      '<div class="cb-side cb-me">' +
        '<span class="cb-who">🧙 你</span>' +
        bar('cb-hp', Math.max(0, G.php), G.pmax) +
        '<span class="cb-num">' + Math.max(0, G.php) + '/' + G.pmax +
          (G.pblock ? ' 🛡' + G.pblock : '') + '</span>' +
      '</div>' +

      '<div class="cb-hand">' + handHTML + '</div>' +

      '<div class="cb-foot">' +
        '<span class="cb-pile">⚡ 能量 <span class="cb-energy">' + G.energy + '/' + ENERGY + '</span></span>' +
        '<span class="cb-pile">🂠 抽牌堆 ' + G.draw.length + '</span>' +
        '<span class="cb-pile">🗑️ 弃牌堆 ' + G.discard.length + '</span>' +
        '<button class="mg-btn mg-primary" data-act="end">⏭ 结束回合（空格）</button>' +
      '</div>' +

      '<div class="cb-log">' +
        G.log.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
      '</div>';

    var cards = wrap.querySelectorAll('[data-card]');
    for (var i = 0; i < cards.length; i++) {
      (function (b) {
        b.addEventListener('click', function () { playCard(parseInt(b.getAttribute('data-card'), 10)); });
      })(cards[i]);
    }
    var end = wrap.querySelector('[data-act="end"]');
    if (end) end.addEventListener('click', endTurn);
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (e.code === 'Space' || e.key === 'Enter') { endTurn(); return; }
    var n = parseInt(e.key, 10);
    if (!isNaN(n) && n >= 1 && n <= 9) playCard(n - 1);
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
