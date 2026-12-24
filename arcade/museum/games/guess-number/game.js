/* ============================================================
   猜数字 guess-number · DOM 交互类（回合制，无逐帧逻辑）
   随机 1-100 整数，提示 太大/太小，分数 = max(0, 100-(次数-1)*8)
   输入方式：键盘（输入框 + Enter）+ 触摸数字键盘
   ============================================================ */
(function () {
  'use strict';

  var MIN = 1, MAX = 100;

  var app = MG.mount({
    id: 'guess-number',
    title: '猜数字',
    emoji: '🎯',
    canvas: false,
    help: [
      '神秘数字是 <b>1 ~ 100</b> 之间的整数',
      '输入猜测后按 <kbd>Enter</kbd>（或点「猜」）提交',
      '会提示<b>太大</b> / <b>太小</b>，可能范围随之收窄',
      '次数越少分越高：<b>分数 = 100 - (次数 - 1) × 8</b>',
      '触屏设备可直接使用下方数字键盘'
    ]
  });

  var secret, lo, hi, tries, done;

  /* ---------------- 构建 DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'gn-wrap';
  wrap.innerHTML =
    '<div class="gn-range">可能范围 <b data-ref="range">1 ~ 100</b></div>' +
    '<div class="gn-row">' +
      '<input class="gn-input" type="text" inputmode="numeric" autocomplete="off" maxlength="3" ' +
        'placeholder="输入数字" aria-label="你的猜测" data-ref="input">' +
      '<button type="button" class="mg-btn mg-primary" data-ref="ok">猜</button>' +
    '</div>' +
    '<div class="gn-msg" data-ref="msg">输入一个数字，开始猜吧！</div>' +
    '<div class="gn-pad" data-ref="pad"></div>' +
    '<div class="gn-hist" data-ref="hist"></div>';
  app.stage.appendChild(wrap);

  var inputEl = wrap.querySelector('[data-ref="input"]');
  var rangeEl = wrap.querySelector('[data-ref="range"]');
  var msgEl = wrap.querySelector('[data-ref="msg"]');
  var padEl = wrap.querySelector('[data-ref="pad"]');
  var histEl = wrap.querySelector('[data-ref="hist"]');
  var okBtn = wrap.querySelector('[data-ref="ok"]');

  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '清除', '0', '猜'].forEach(function (label) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'gn-key' + (label === '猜' ? ' gn-key-ok' : (label === '清除' ? ' gn-key-del' : ''));
    b.textContent = label;
    b.addEventListener('click', function () { key(label); });
    padEl.appendChild(b);
  });

  okBtn.addEventListener('click', submit);
  /* 舞台 pointerdown 默认被阻止，这里显式聚焦输入框（桌面端可直接打字） */
  inputEl.addEventListener('click', focusInput);

  function focusInput() {
    try { inputEl.focus(); } catch (e) { /* ignore */ }
  }

  /* ---------------- 触摸键盘 ---------------- */
  function key(label) {
    if (!app.isRunning() || done) return;
    if (label === '清除') { inputEl.value = ''; app.Sfx.click(); return; }
    if (label === '猜') { submit(); return; }
    if (inputEl.value.length < 3) inputEl.value += label;
    app.Sfx.click();
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    secret = app.randInt(MIN, MAX);
    lo = MIN;
    hi = MAX;
    tries = 0;
    done = false;
    inputEl.value = '';
    histEl.innerHTML = '';
    paint('输入一个数字，开始猜吧！', '');
    app.setScore(0);
    app.setHUD('已猜 0 次');
    app.setStatus('进行中');
    focusInput();
  }

  function paint(text, cls) {
    msgEl.textContent = text;
    msgEl.className = 'gn-msg' + (cls ? ' ' + cls : '');
    rangeEl.textContent = lo + ' ~ ' + hi;
  }

  function chip(n, cls) {
    var d = document.createElement('span');
    d.className = 'gn-chip' + (cls ? ' ' + cls : '');
    d.textContent = String(n);
    histEl.insertBefore(d, histEl.firstChild); // 最新的在最前
  }

  function submit() {
    if (!app.isRunning() || done) return;

    var raw = String(inputEl.value).replace(/[^0-9]/g, '');
    if (!raw) { paint('请先输入一个数字', 'warn'); app.Sfx.hit(); return; }
    var n = parseInt(raw, 10);
    if (n < MIN || n > MAX) {
      paint('请输入 ' + MIN + ' ~ ' + MAX + ' 之间的整数', 'warn');
      app.Sfx.hit();
      return;
    }

    inputEl.value = '';
    tries++;
    app.setHUD('已猜 ' + tries + ' 次');

    if (n === secret) {
      done = true;
      var score = Math.max(0, 100 - (tries - 1) * 8);
      chip(n, 'win');
      app.setScore(score);
      paint('🎉 猜中啦！答案就是 ' + secret + '，共 ' + tries + ' 次', 'good');
      app.win('答案是 ' + secret + '，你用了 ' + tries + ' 次，得分 ' + score);
      return;
    }

    if (n > secret) {
      hi = Math.min(hi, n - 1);
      chip(n, 'hi');
      paint(n + ' 太大了 ↓', 'hi');
    } else {
      lo = Math.max(lo, n + 1);
      chip(n, 'lo');
      paint(n + ' 太小了 ↑', 'lo');
    }
  }

  /* ---------------- 键盘 ---------------- */
  app.onKey(function (e) {
    if (!app.isRunning()) return;
    if (e.key === 'Enter' || e.code === 'NumpadEnter') { submit(); return; }

    var t = e.target;
    var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA');
    if (typing) return; // 输入框自己处理字符

    if (/^[0-9]$/.test(e.key)) {
      focusInput();
      inputEl.value = (inputEl.value + e.key).slice(0, 3);
    } else if (e.key === 'Backspace') {
      inputEl.value = inputEl.value.slice(0, -1);
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.on('resume', focusInput);
  app.setStep(function () { /* 回合制：无需逐帧更新 */ });
  reset();
  app.render();
})();
