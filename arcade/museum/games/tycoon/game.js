/* ============================================================
   经营小店 tycoon · 回合制经营（DOM 数值面板 + 步进按钮）
   每回合：先进货 → 定价 → 营业结算（随机客流，受售价影响）
   ============================================================ */
(function () {
  'use strict';

  var DAYS = 10;        // 总天数
  var TARGET = 400;     // 目标资金
  var START_MONEY = 200;
  var RENT = 20;        // 每天房租
  var BASE = 18;        // 基准客流
  var CAP = 50;         // 库存上限
  var STEP = 5;         // 进货步长

  var app = MG.mount({
    id: 'tycoon',
    title: '经营小店',
    emoji: '🏪',
    canvas: false,
    help: [
      '每天先用 <b>−5 / +5</b> 决定进货量，再用 <b>− / +</b> 定价',
      '售价越高，愿意买的客人越少（随机客流有波动）',
      '点击「营业结算」或按 <kbd>空格</kbd> 结束当天',
      '每天要付 ¥' + RENT + ' 房租；资金变负就<b>破产</b>',
      '目标：' + DAYS + ' 天内把资金做到 <b>¥' + TARGET + '</b>'
    ]
  });

  /* ---------- DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'tc-wrap';
  app.stage.appendChild(wrap);

  var state;

  /* ---------- 逻辑 ---------- */
  function priceFactor(p) {
    return app.clamp((20 - p) / 14, 0, 1);
  }

  function demandEstimate() {
    return Math.max(0, Math.round(BASE * state.traffic * priceFactor(state.price)));
  }

  function maxBuy() {
    return Math.max(0, Math.min(CAP - state.stock, Math.floor(state.money / state.cost)));
  }

  function newDay() {
    state.cost = app.randInt(4, 7);
    state.traffic = Math.round(app.rand(0.75, 1.35) * 100) / 100;
    state.restock = 0;
  }

  function reset() {
    state = {
      day: 1,
      money: START_MONEY,
      stock: 0,
      price: 12,
      restock: 0,
      cost: 5,
      traffic: 1,
      log: ['🏪 小店开张！先看看今天的进价，再决定进货与售价。'],
      over: false
    };
    newDay();
    state.restock = Math.min(demandEstimate(), maxBuy());   // 首日给个建议进货量
    app.setScore(state.money);
    app.setStatus('进行中');
    app.setHUD(hud());
    render();
  }

  function hud() {
    return '第 ' + state.day + '/' + DAYS + ' 天 · 库存 ' + state.stock;
  }

  function addLog(html) {
    state.log.unshift(html);
    if (state.log.length > 6) state.log.pop();
  }

  function adjust(kind, delta) {
    if (!app.isRunning() || state.over) return;
    app.Sfx.click();
    if (kind === 'stock') {
      state.restock = app.clamp(state.restock + delta, 0, maxBuy());
    } else {
      state.price = app.clamp(state.price + delta, 4, 22);
    }
    render();
  }

  function settle() {
    if (!app.isRunning() || state.over) return;

    var buy = app.clamp(state.restock, 0, maxBuy());
    var costTotal = buy * state.cost;
    state.money -= costTotal;
    state.stock += buy;

    var demand = Math.max(0, Math.round(demandEstimate() * app.rand(0.8, 1.2)));
    var sold = Math.min(demand, state.stock);
    var income = sold * state.price;
    state.money += income;
    state.stock -= sold;
    state.money -= RENT;

    state.restock = 0;
    app.setScore(state.money);
    app.setHUD(hud());

    addLog('第 ' + state.day + ' 天：进货 <b>' + buy + '</b> 件（−¥' + costTotal + '）｜ 客流 <b>' + demand +
           '</b> 人，卖出 <b>' + sold + '</b> 件（+¥' + income + '）｜ 房租 −¥' + RENT +
           ' → 资金 <b class="' + (state.money < 0 ? 'tc-bad' : 'tc-good') + '">¥' + state.money + '</b>');

    if (state.money >= TARGET) {
      state.over = true;
      render();
      app.Sfx.coin();
      app.win('第 ' + state.day + ' 天达成目标！资金 ¥' + state.money + '，剩余库存 ' + state.stock, '🏆 经营成功');
      return;
    }
    if (state.money < 0) {
      state.over = true;
      render();
      app.gameOver('第 ' + state.day + ' 天资金变成 ¥' + state.money + '，付不起房租，小店关门了。');
      return;
    }
    if (state.day >= DAYS) {
      state.over = true;
      render();
      app.gameOver(DAYS + ' 天结束，资金只有 ¥' + state.money + '，没能在期限内赚到 ¥' + TARGET + '。');
      return;
    }

    state.day++;
    newDay();
    app.Sfx.pop();
    addLog('☀️ 第 ' + state.day + ' 天：进价 ¥' + state.cost + '/件，预计客流 ' + Math.round(BASE * state.traffic) + ' 人。');
    app.setHUD(hud());
    render();
  }

  /* ---------- 渲染 ---------- */
  function render() {
    var est = demandEstimate();
    var canBuy = maxBuy();

    var html =
      '<div class="tc-cards">' +
        card('💰 资金', '¥' + state.money) +
        card('📦 库存', state.stock + ' / ' + CAP) +
        card('🚚 今日进价', '¥' + state.cost + ' / 件') +
        card('👥 预计客流', Math.round(BASE * state.traffic) + ' 人') +
      '</div>' +

      '<div class="tc-row">' +
        '<span class="tc-label">进货</span>' +
        '<button class="tc-step" data-act="stock-" title="减少 5 件">−</button>' +
        '<span class="tc-num">' + state.restock + '</span>' +
        '<button class="tc-step" data-act="stock+" title="增加 5 件">＋</button>' +
        '<span class="tc-label">可进 ' + canBuy + '</span>' +
      '</div>' +

      '<div class="tc-row">' +
        '<span class="tc-label">售价</span>' +
        '<button class="tc-step" data-act="price-" title="降价 1 元">−</button>' +
        '<span class="tc-num">¥' + state.price + '</span>' +
        '<button class="tc-step" data-act="price+" title="涨价 1 元">＋</button>' +
        '<span class="tc-label">预计需求 ' + est + ' 件</span>' +
      '</div>' +

      '<button class="mg-btn mg-primary tc-go" data-act="go">🔔 营业结算（空格）</button>' +

      '<div class="tc-log">' +
        state.log.map(function (l) { return '<div>' + l + '</div>'; }).join('') +
      '</div>';

    wrap.innerHTML = html;

    var btns = wrap.querySelectorAll('[data-act]');
    for (var i = 0; i < btns.length; i++) {
      (function (b) {
        b.addEventListener('click', function () {
          var act = b.getAttribute('data-act');
          if (act === 'stock-') adjust('stock', -STEP);
          else if (act === 'stock+') adjust('stock', STEP);
          else if (act === 'price-') adjust('price', -1);
          else if (act === 'price+') adjust('price', 1);
          else if (act === 'go') settle();
        });
      })(btns[i]);
    }
  }

  function card(k, v) {
    return '<div class="tc-card"><span class="tc-k">' + k + '</span><span class="tc-v">' + v + '</span></div>';
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    if (e.code === 'Space' || e.key === 'Enter') { settle(); return; }
    if (e.key === 'ArrowUp') adjust('price', 1);
    else if (e.key === 'ArrowDown') adjust('price', -1);
    else if (e.key === 'ArrowRight') adjust('stock', STEP);
    else if (e.key === 'ArrowLeft') adjust('stock', -STEP);
  });

  /* ---------- 生命周期 ---------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function () { /* 回合制：状态变化时直接 render() */ });

  reset();
  app.render();
})();
