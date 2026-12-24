/* ============================================================
   打字挑战 typing · DOM 限时输入类
   倒计时、WPM、准确率全部由 setStep 的 dt 驱动
   ============================================================ */
(function () {
  'use strict';

  var LIMIT = 60;           // 限时（秒）

  /* 词库：长度 3~9 的常见英文单词，越长的词分数越高 */
  var WORDS = [
    'cat', 'dog', 'sun', 'map', 'key', 'run', 'fly', 'ice', 'oak', 'pen',
    'book', 'tree', 'milk', 'game', 'rain', 'fire', 'wind', 'song', 'star', 'moon',
    'cloud', 'happy', 'river', 'music', 'light', 'sugar', 'plant', 'brain', 'dream', 'smile',
    'ocean', 'pizza', 'robot', 'snake', 'tiger', 'water', 'apple', 'bread', 'chair', 'dance',
    'earth', 'grape', 'horse', 'juice', 'knife', 'lemon', 'money', 'night', 'paper', 'queen',
    'stone', 'table', 'voice', 'watch', 'young', 'zebra', 'bridge', 'candle', 'castle', 'cheese',
    'circle', 'danger', 'dragon', 'engine', 'flower', 'forest', 'garden', 'guitar', 'hammer', 'island',
    'jacket', 'kettle', 'ladder', 'market', 'moment', 'nature', 'orange', 'pencil', 'pocket', 'puzzle',
    'rabbit', 'rocket', 'silver', 'sister', 'spring', 'street', 'summer', 'travel', 'valley', 'window',
    'bicycle', 'blanket', 'captain', 'chicken', 'diamond', 'evening', 'freedom', 'gravity', 'harvest', 'journey',
    'kitchen', 'library', 'machine', 'morning', 'mystery', 'picture', 'pyramid', 'rainbow', 'science', 'station',
    'student', 'teacher', 'theater', 'thunder', 'village', 'weather', 'whisper', 'adventure', 'butterfly', 'chocolate'
  ];

  var app = MG.mount({
    id: 'typing',
    title: '打字挑战',
    emoji: '⌨️',
    canvas: false,
    help: [
      '<b>60 秒</b>内尽可能多地把屏幕上的单词打完',
      '用键盘或屏幕键盘逐字母输入，打完整词得分，词越长分越高',
      '打错一个字母：当前单词进度重置、连击清零',
      'HUD 实时显示剩余时间、准确率与 WPM（每分钟词数）'
    ]
  });

  var word, pos, queue, left, score, combo, bestCombo, keys, hits, chars, wordsDone;
  var shakeT, lastHud, over;

  /* ---------------- 构建 DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'tp';

  var bar = document.createElement('div');
  bar.className = 'tp-timebar';
  var barFill = document.createElement('i');
  bar.appendChild(barFill);
  wrap.appendChild(bar);

  var wordEl = document.createElement('div');
  wordEl.className = 'tp-word';
  wrap.appendChild(wordEl);

  var stats = document.createElement('div');
  stats.className = 'tp-stats';
  wrap.appendChild(stats);
  var statTime = makeStat('剩余', '60.0s');
  var statAcc = makeStat('准确率', '100%');
  var statWpm = makeStat('WPM', '0');
  var statCombo = makeStat('连击', '0');

  var keypad = document.createElement('div');
  keypad.className = 'tp-keys';
  wrap.appendChild(keypad);
  'abcdefghijklmnopqrstuvwxyz'.split('').forEach(function (ch) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tp-key';
    b.textContent = ch;
    b.addEventListener('click', function () { typeChar(ch); });
    keypad.appendChild(b);
  });

  app.stage.appendChild(wrap);

  function makeStat(label, val) {
    var d = document.createElement('div');
    d.className = 'tp-stat';
    var b = document.createElement('b');
    d.textContent = label + ' ';
    b.textContent = val;
    d.appendChild(b);
    stats.appendChild(d);
    return { box: d, val: b };
  }

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    queue = app.shuffle(WORDS.slice());
    pos = 0;
    word = nextWord();
    left = LIMIT;
    score = 0;
    combo = 0;
    bestCombo = 0;
    keys = 0;
    hits = 0;
    chars = 0;
    wordsDone = 0;
    over = false;
    shakeT = 0;
    lastHud = '';
    wordEl.classList.remove('wrong');
    app.setScore(0);
    app.setStatus('进行中');
    renderWord();
    syncStats();
    app.setHUD('⏱ 60.0s · 准确率 100% · WPM 0');
  }

  function nextWord() {
    if (!queue.length) queue = app.shuffle(WORDS.slice());
    return queue.pop();
  }

  function typeChar(ch) {
    if (!app.isRunning() || over) return;
    keys++;
    if (ch === word.charAt(pos)) {
      hits++;
      chars++;
      pos++;
      if (pos >= word.length) return finishWord();
      app.Sfx.click();
    } else {
      combo = 0;
      pos = 0;
      shakeT = 0.26;
      wordEl.classList.add('wrong');
      app.Sfx.hit();
    }
    renderWord();
    syncStats();
  }

  function finishWord() {
    wordsDone++;
    combo++;
    if (combo > bestCombo) bestCombo = combo;
    var pts = word.length * 10 + Math.min(combo, 8) * 5;
    score += pts;
    app.setScore(score);
    app.Sfx.coin();
    word = nextWord();
    pos = 0;
    renderWord();
    syncStats();
  }

  function renderWord() {
    var html = '';
    for (var i = 0; i < word.length; i++) {
      var cls = i < pos ? 'ok' : (i === pos ? 'cur' : '');
      html += '<span class="' + cls + '">' + word.charAt(i) + '</span>';
    }
    wordEl.innerHTML = html;
  }

  function accuracy() {
    return keys ? Math.round((hits / keys) * 100) : 100;
  }

  function wpm() {
    var used = Math.max(1, LIMIT - left);
    return Math.round((chars / 5) / (used / 60));
  }

  function syncStats() {
    statTime.val.textContent = left.toFixed(1) + 's';
    statAcc.val.textContent = accuracy() + '%';
    statWpm.val.textContent = String(wpm());
    statCombo.val.textContent = String(combo);
    statCombo.box.classList.toggle('hot', combo >= 5);
  }

  function syncBar() {
    var pct = Math.max(0, Math.min(1, left / LIMIT));
    barFill.style.width = (pct * 100).toFixed(1) + '%';
    bar.classList.toggle('low', pct < 0.25);
  }

  function update(dt) {
    if (shakeT > 0) {
      shakeT -= dt;
      if (shakeT <= 0) { shakeT = 0; wordEl.classList.remove('wrong'); }
    }
    left -= dt;
    if (left <= 0) {
      left = 0;
      syncStats();
      syncBar();
      over = true;
      app.setHUD('⏱ 0.0s · 准确率 ' + accuracy() + '% · WPM ' + wpm());
      app.gameOver('60 秒内完成 ' + wordsDone + ' 个单词 · 准确率 ' + accuracy() + '% · WPM ' + wpm());
      return;
    }
    syncBar();
    var line = '⏱ ' + left.toFixed(1) + 's · 准确率 ' + accuracy() + '% · WPM ' + wpm() + ' · 连击 ' + combo;
    if (line !== lastHud) { lastHud = line; app.setHUD(line); }
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (typeof k !== 'string' || k.length !== 1) return;
    var ch = k.toLowerCase();
    if (ch >= 'a' && ch <= 'z') typeChar(ch);
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);

  app.setStep(function (dt) {
    if (app.isRunning()) update(dt);
  });

  reset();
  syncBar();
})();
