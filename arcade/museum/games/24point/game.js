/* ============================================================
   24 点 24point · DOM 交互类
   四张 1-13 的牌（保证有解）各用一次，+ - × ÷ 与括号凑 24。
   表达式解析：自写分词 + 递归下降（不使用 eval / new Function）。
   ============================================================ */
(function () {
  'use strict';

  var ROUNDS = 8, GIVE = 100;

  var app = MG.mount({
    id: '24point',
    title: '24 点',
    emoji: '➗',
    canvas: false,
    help: [
      '用 4 张牌（每张<b>恰好一次</b>）与 <b>+ - × ÷</b>、括号凑出 <b>24</b>',
      '键盘直接输入算式（<kbd>*</kbd> <kbd>/</kbd> <kbd>(</kbd> <kbd>)</kbd> 均可），<kbd>Enter</kbd> 提交',
      '也可以点牌面数字与运算符按钮拼出算式',
      '算对 <b>+100</b> 分，解出 ' + ROUNDS + ' 题即通关',
      '卡住了可以「看答案」：不扣分，但该题不计分'
    ]
  });

  var cards, answer, score, solved, revealed;

  /* ---------------- 构建 DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'p24-wrap';
  wrap.innerHTML =
    '<div class="p24-cards" data-ref="cards"></div>' +
    '<div class="p24-row">' +
      '<input class="p24-input" type="text" autocomplete="off" spellcheck="false" ' +
        'placeholder="例如 (3+3)*(5-1)" aria-label="算式" data-ref="input">' +
      '<button type="button" class="mg-btn mg-primary" data-ref="ok">提交</button>' +
    '</div>' +
    '<div class="p24-ops" data-ref="ops"></div>' +
    '<div class="p24-msg" data-ref="msg">把四张牌凑成 24</div>' +
    '<div class="p24-tools">' +
      '<button type="button" class="mg-btn" data-ref="answer">👀 看答案</button>' +
      '<button type="button" class="mg-btn mg-ghost" data-ref="next">🔀 换一题</button>' +
    '</div>';
  app.stage.appendChild(wrap);

  var cardsEl = wrap.querySelector('[data-ref="cards"]');
  var inputEl = wrap.querySelector('[data-ref="input"]');
  var opsEl = wrap.querySelector('[data-ref="ops"]');
  var msgEl = wrap.querySelector('[data-ref="msg"]');

  var cardEls = [];
  for (var i = 0; i < 4; i++) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = 'p24-card';
    el.addEventListener('click', function () {
      if (!app.isRunning()) return;
      insert(this.textContent);
      app.Sfx.click();
    });
    cardsEl.appendChild(el);
    cardEls.push(el);
  }

  [['+', '+'], ['-', '-'], ['×', '*'], ['÷', '/'], ['(', '('], [')', ')'], ['←', 'back'], ['清空', 'clear']]
    .forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'p24-op' + (pair[1] === 'back' || pair[1] === 'clear' ? ' p24-op-dim' : '');
      b.textContent = pair[0];
      b.addEventListener('click', function () {
        if (!app.isRunning()) return;
        if (pair[1] === 'back') inputEl.value = inputEl.value.slice(0, -1);
        else if (pair[1] === 'clear') inputEl.value = '';
        else inputEl.value += pair[1];
        app.Sfx.click();
        refresh();
      });
      opsEl.appendChild(b);
    });

  wrap.querySelector('[data-ref="ok"]').addEventListener('click', check);
  wrap.querySelector('[data-ref="answer"]').addEventListener('click', showAnswer);
  wrap.querySelector('[data-ref="next"]').addEventListener('click', function () {
    if (!app.isRunning()) return;
    app.Sfx.click();
    newRound('换了一组牌，继续加油！');
  });
  inputEl.addEventListener('click', function () { try { inputEl.focus(); } catch (e) { /* ignore */ } });
  inputEl.addEventListener('input', refresh);

  function insert(text) {
    inputEl.value += text;
    refresh();
  }

  /* ---------------- 有理数 & 求解器（用于发牌与看答案） ---------------- */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fr(n, d) { if (d < 0) { n = -n; d = -d; } var g = gcd(n, d); return { n: n / g, d: d / g }; }
  function apply(op, a, b) {
    if (op === '+') return fr(a.n * b.d + b.n * a.d, a.d * b.d);
    if (op === '-') return fr(a.n * b.d - b.n * a.d, a.d * b.d);
    if (op === '*') return fr(a.n * b.n, a.d * b.d);
    return b.n === 0 ? null : fr(a.n * b.d, a.d * b.n);
  }

  function search(items) {
    if (items.length === 1) return items[0].v.n === 24 * items[0].v.d ? items[0].e : null;
    for (var i = 0; i < items.length; i++) {
      for (var j = 0; j < items.length; j++) {
        if (i === j) continue;
        var a = items[i], b = items[j], rest = [];
        for (var k = 0; k < items.length; k++) if (k !== i && k !== j) rest.push(items[k]);
        var ops = ['+', '-', '*', '/'];
        for (var o = 0; o < 4; o++) {
          var v = apply(ops[o], a.v, b.v);
          if (!v) continue;
          var r = search(rest.concat([{ v: v, e: '(' + a.e + ops[o] + b.e + ')' }]));
          if (r) return r;
        }
      }
    }
    return null;
  }

  function solve(nums) {
    return search(nums.map(function (v) { return { v: fr(v, 1), e: String(v) }; }));
  }

  function deal() {
    for (var t = 0; t < 500; t++) {
      var d = [app.randInt(1, 13), app.randInt(1, 13), app.randInt(1, 13), app.randInt(1, 13)];
      var s = solve(d);
      if (s) return { cards: d, answer: s.replace(/^\((.*)\)$/, '$1') };
    }
    return { cards: [4, 6, 2, 3], answer: '4*6*(3-2)' };
  }

  /* ---------- 安全解析：分词 + 递归下降 ---------- */
  function tokenize(s) {
    var out = [], i = 0;
    while (i < s.length) {
      var c = s.charAt(i);
      if (c === ' ') { i++; continue; }
      if (c >= '0' && c <= '9') {
        var j = i;
        while (j < s.length && s.charAt(j) >= '0' && s.charAt(j) <= '9') j++;
        out.push({ t: 'num', v: parseInt(s.slice(i, j), 10) });
        i = j;
        continue;
      }
      if ('+-*/()'.indexOf(c) >= 0) { out.push({ t: c }); i++; continue; }
      return null;
    }
    return out;
  }

  function evaluate(tokens) {
    var pos = 0;
    function peek() { return tokens[pos]; }
    function expr() {
      var v = term();
      if (v === null) return null;
      while (peek() && (peek().t === '+' || peek().t === '-')) {
        var op = tokens[pos++].t;
        var r = term();
        if (r === null) return null;
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    function term() {
      var v = factor();
      if (v === null) return null;
      while (peek() && (peek().t === '*' || peek().t === '/')) {
        var op = tokens[pos++].t;
        var r = factor();
        if (r === null) return null;
        v = op === '*' ? v * r : v / r;
      }
      return v;
    }
    function factor() {
      var tk = peek();
      if (!tk) return null;
      if (tk.t === '-') { pos++; var a = factor(); return a === null ? null : -a; }
      if (tk.t === '+') { pos++; return factor(); }
      if (tk.t === 'num') { pos++; return tk.v; }
      if (tk.t === '(') {
        pos++;
        var v = expr();
        if (v === null) return null;
        if (!peek() || peek().t !== ')') return null;
        pos++;
        return v;
      }
      return null;
    }
    var val = expr();
    if (val === null || pos !== tokens.length || !isFinite(val)) return null;
    return val;
  }

  function norm(s) {
    return String(s)
      .replace(/[×✕xX]/g, '*')
      .replace(/[÷]/g, '/')
      .replace(/[−–—]/g, '-')
      .replace(/（/g, '(')
      .replace(/）/g, ')')
      .replace(/[，,\s]/g, '');
  }

  function sameSet(a, b) {
    var x = a.slice().sort(function (p, q) { return p - q; }).join(',');
    var y = b.slice().sort(function (p, q) { return p - q; }).join(',');
    return x === y;
  }

  function round4(v) { return Math.round(v * 10000) / 10000; }

  /* ---------------- 界面刷新 ---------------- */
  function msg(text, cls) {
    msgEl.textContent = text;
    msgEl.className = 'p24-msg' + (cls ? ' ' + cls : '');
  }

  function tokensOf(text) {
    var tk = tokenize(norm(text));
    return tk || [];
  }

  function refresh() {
    var used = {};
    tokensOf(inputEl.value).forEach(function (t) {
      if (t.t === 'num') used[t.v] = (used[t.v] || 0) + 1;
    });
    var left = {};
    for (var k in used) left[k] = used[k];
    for (var i = 0; i < 4; i++) {
      var v = cards[i];
      var hit = !!(left[v] && left[v] > 0);
      if (hit) left[v]--;
      cardEls[i].classList.toggle('used', hit);
    }
  }

  function newRound(text) {
    var d = deal();
    cards = d.cards;
    answer = d.answer;
    revealed = false;
    inputEl.value = '';
    for (var i = 0; i < 4; i++) cardEls[i].textContent = String(cards[i]);
    refresh();
    msg(text || '把四张牌凑成 24');
    app.setHUD('已解 ' + solved + '/' + ROUNDS + ' 题');
  }

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    score = 0;
    solved = 0;
    app.setScore(0);
    app.setStatus('进行中');
    newRound('把四张牌凑成 24');
    try { inputEl.focus(); } catch (e) { /* ignore */ }
  }

  function check() {
    if (!app.isRunning()) return;
    var text = inputEl.value;
    if (!norm(text)) { msg('先写一个算式吧，例如 (3+3)*(5-1)', 'warn'); app.Sfx.hit(); return; }

    var tokens = tokensOf(text);
    if (!tokens.length) { msg('只能使用数字、+ - * / 和括号', 'warn'); app.Sfx.hit(); return; }

    var used = [];
    tokens.forEach(function (t) { if (t.t === 'num') used.push(t.v); });
    if (!sameSet(used, cards)) {
      msg('必须把 4 张牌各用一次：' + cards.join(' '), 'warn');
      app.Sfx.hit();
      return;
    }

    var val = evaluate(tokens);
    if (val === null) { msg('算式写错了，检查一下括号与运算符', 'warn'); app.Sfx.hit(); return; }
    if (Math.abs(val - 24) > 1e-6) {
      msg('结果是 ' + round4(val) + '，还不是 24', 'warn');
      app.Sfx.hit();
      return;
    }

    var gain = revealed ? 0 : GIVE;
    score += gain;
    solved++;
    app.setScore(score);
    app.Sfx.coin();
    app.toast(revealed ? '✅ 正确（本题不计分）' : '✅ 正确！+' + GIVE + ' 分');

    if (solved >= ROUNDS) {
      app.setHUD('已解 ' + solved + '/' + ROUNDS + ' 题');
      app.win('连续解出 ' + ROUNDS + ' 道 24 点，得分 ' + score);
      return;
    }
    newRound(revealed ? '答案已看过，继续下一题～' : '✅ 正确！下一题');
  }

  function showAnswer() {
    if (!app.isRunning() || revealed) return;
    revealed = true;
    app.Sfx.pop();
    msg('参考答案：' + answer + '　（本题不计分，点「换一题」继续）', 'answer');
  }

  /* ---------------- 键盘 ---------------- */
  app.onKey(function (e) {
    if (!app.isRunning()) return;
    if (e.key === 'Enter' || e.code === 'NumpadEnter') check();
    else if (e.key === 'Escape') inputEl.value = '';
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function () { /* 回合制：无需逐帧更新 */ });
  reset();
  app.render();
})();
