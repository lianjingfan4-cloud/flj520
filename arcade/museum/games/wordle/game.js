/* ============================================================
   猜词 wordle · DOM 文字推理类
   5 字母单词 / 6 次机会；物理键盘 + 屏幕键盘双输入
   ============================================================ */
(function () {
  'use strict';

  var LEN = 5, TRIES = 6;

  /* 答案池（同时是合法词表），全部为常见 5 字母英文单词 */
  var WORDS = [
    'about', 'above', 'actor', 'adopt', 'adult', 'after', 'again', 'agent', 'agree', 'ahead',
    'alarm', 'album', 'alert', 'alive', 'allow', 'alone', 'along', 'alter', 'among', 'anger',
    'angle', 'angry', 'apart', 'apple', 'apply', 'arena', 'argue', 'arise', 'array', 'aside',
    'asset', 'audio', 'audit', 'avoid', 'awake', 'award', 'aware', 'badge', 'baker', 'basic',
    'basin', 'batch', 'beach', 'began', 'begin', 'being', 'below', 'bench', 'birth', 'black',
    'blame', 'blank', 'blast', 'blend', 'bless', 'blind', 'block', 'blood', 'bloom', 'board',
    'boost', 'booth', 'bound', 'brain', 'brand', 'brave', 'bread', 'break', 'breed', 'brick',
    'bride', 'brief', 'bring', 'broad', 'broke', 'brown', 'brush', 'build', 'built', 'burst',
    'cabin', 'cable', 'camel', 'candy', 'canoe', 'cargo', 'carry', 'carve', 'catch', 'cause',
    'chain', 'chair', 'chalk', 'charm', 'chart', 'chase', 'cheap', 'check', 'cheer', 'chess',
    'chest', 'chief', 'child', 'choir', 'chose', 'claim', 'clash', 'class', 'clean', 'clear',
    'clerk', 'click', 'cliff', 'climb', 'clock', 'close', 'cloth', 'cloud', 'coach', 'coast',
    'count', 'court', 'cover', 'crack', 'craft', 'crane', 'crash', 'crate', 'crazy', 'cream',
    'crime', 'crisp', 'cross', 'crowd', 'crown', 'crust', 'curve', 'cycle', 'daily', 'dance'
  ];

  /* 额外合法输入词（不出现在答案池里，降低“明明是对的却不算”的挫败感） */
  var EXTRA = [
    'adapt', 'admit', 'aisle', 'amber', 'amend', 'ample', 'annoy', 'anvil', 'armed', 'arrow',
    'atlas', 'attic', 'bacon', 'basil', 'baton', 'berry', 'bible', 'blimp', 'blitz', 'bloke',
    'blunt', 'boast', 'bogus', 'bonus', 'bough', 'braid', 'brawl', 'broth', 'buggy', 'bunny',
    'bushy', 'cadet', 'cameo', 'caper', 'cater', 'cedar', 'chant', 'chime', 'chirp', 'cider',
    'civic', 'clamp', 'cling', 'cloak', 'clown', 'comet', 'coral', 'couch', 'cough', 'crawl',
    'crept', 'crest', 'creek', 'creep', 'crook', 'crumb', 'cubic', 'curly', 'curry', 'cynic',
    'dairy', 'daisy', 'decoy', 'deity', 'delta', 'demon', 'deter', 'devil', 'diner', 'dingy'
  ];

  var VALID = {};
  WORDS.concat(EXTRA).forEach(function (w) { VALID[w] = 1; });

  var app = MG.mount({
    id: 'wordle',
    title: '猜词',
    emoji: '🟩',
    canvas: false,
    help: [
      '用键盘或屏幕键盘输入 5 个字母的英文单词，回车提交',
      '<b>绿色</b>：字母与位置都正确；<b>黄色</b>：字母存在但位置不对；<b>灰色</b>：该字母不存在',
      '共 6 次机会，越早猜中得分越高',
      '内置 210 个常见 5 字母英文单词作为答案池与词表'
    ]
  });

  var answer, row, col, cur, over, rowEls, keyEls, msgEl;

  /* ---------------- 构建 DOM ---------------- */
  var wrap = document.createElement('div');
  wrap.className = 'wd';

  var board = document.createElement('div');
  board.className = 'wd-board';
  wrap.appendChild(board);
  rowEls = [];
  for (var r = 0; r < TRIES; r++) {
    var line = [];
    for (var c = 0; c < LEN; c++) {
      var t = document.createElement('div');
      t.className = 'wd-tile';
      board.appendChild(t);
      line.push(t);
    }
    rowEls.push(line);
  }

  msgEl = document.createElement('div');
  msgEl.className = 'wd-msg';
  msgEl.textContent = '输入一个 5 字母单词';
  wrap.appendChild(msgEl);

  var keys = document.createElement('div');
  keys.className = 'wd-keys';
  var ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  keyEls = {};
  ROWS.forEach(function (letters, ri) {
    var kr = document.createElement('div');
    kr.className = 'wd-krow';
    if (ri === 2) kr.appendChild(makeKey('enter', '回车', true));
    for (var i = 0; i < letters.length; i++) kr.appendChild(makeKey(letters[i], letters[i], false));
    if (ri === 2) kr.appendChild(makeKey('back', '⌫', true));
    keys.appendChild(kr);
  });
  wrap.appendChild(keys);
  app.stage.appendChild(wrap);

  function makeKey(code, label, wide) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'wd-key' + (wide ? ' wide' : '');
    b.textContent = label;
    b.addEventListener('click', function () { press(code); });
    if (!wide) keyEls[code] = b;
    return b;
  }

  /* ---------------- 逻辑 ---------------- */
  function reset() {
    answer = app.choice(WORDS.slice());
    row = 0; col = 0; cur = ''; over = false;
    rowEls.forEach(function (line) {
      line.forEach(function (t) { t.className = 'wd-tile'; t.textContent = ''; });
    });
    Object.keys(keyEls).forEach(function (k) { keyEls[k].className = 'wd-key'; });
    msgEl.textContent = '输入一个 5 字母单词';
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('第 1/' + TRIES + ' 次');
  }

  function press(code) {
    if (!app.isRunning() || over) return;
    if (code === 'enter' || code === 'Enter') return submit();
    if (code === 'back' || code === 'Backspace') return erase();
    if (code.length === 1 && code >= 'a' && code <= 'z') return typeLetter(code);
  }

  function typeLetter(ch) {
    if (col >= LEN) return;
    cur += ch;
    var tile = rowEls[row][col];
    tile.textContent = ch;
    tile.classList.add('filled');
    col++;
    app.Sfx.click();
  }

  function erase() {
    if (col === 0) return;
    col--;
    cur = cur.slice(0, -1);
    var tile = rowEls[row][col];
    tile.textContent = '';
    tile.className = 'wd-tile';
    app.Sfx.beep(260, 0.04, 'triangle', 0.035);
  }

  var shakeT = 0;

  function flash(msg) {
    msgEl.textContent = msg;
    rowEls[row].forEach(function (t) { t.classList.add('shake'); });
    shakeT = 0.32;
    app.Sfx.hit();
  }

  function judge(guess) {
    var res = [], i;
    var left = {};
    for (i = 0; i < LEN; i++) {
      res.push('gray');
      left[answer[i]] = (left[answer[i]] || 0) + 1;
    }
    for (i = 0; i < LEN; i++) {
      if (guess[i] === answer[i]) { res[i] = 'green'; left[guess[i]]--; }
    }
    for (i = 0; i < LEN; i++) {
      if (res[i] === 'green') continue;
      if (left[guess[i]] > 0) { res[i] = 'yellow'; left[guess[i]]--; }
    }
    return res;
  }

  var RANK = { green: 3, yellow: 2, gray: 1 };

  function paintKey(ch, state) {
    var el = keyEls[ch];
    if (!el) return;
    var curState = (el.className.split(' ')[1]) || '';
    if ((RANK[state] || 0) >= (RANK[curState] || 0)) el.className = 'wd-key ' + state;
  }

  function submit() {
    if (col < LEN) return flash('单词长度不足 5 个字母');
    if (!VALID[cur]) return flash('“' + cur + '” 不在词表中');
    var guess = cur;
    var res = judge(guess);
    for (var i = 0; i < LEN; i++) {
      rowEls[row][i].className = 'wd-tile ' + res[i];
      paintKey(guess[i], res[i]);
    }
    var solved = guess === answer;
    var tries = row + 1;
    row++; col = 0; cur = '';

    if (solved) {
      over = true;
      var score = (TRIES - row + 1) * 100;
      app.setScore(score);
      app.setHUD('第 ' + tries + '/' + TRIES + ' 次猜中');
      app.win('答案是 ' + answer + '，用了 ' + tries + ' 次机会！');
      return;
    }
    if (row >= TRIES) {
      over = true;
      msgEl.textContent = '答案是 ' + answer;
      app.setHUD('机会用尽 · 答案 ' + answer);
      app.gameOver('6 次机会用尽，正确答案是 ' + answer);
      return;
    }
    app.Sfx.pop();
    app.setHUD('第 ' + (row + 1) + '/' + TRIES + ' 次');
    msgEl.textContent = '继续加油，还剩 ' + (TRIES - row) + ' 次机会';
  }

  /* ---------------- 输入 ---------------- */
  app.onKey(function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if (k === 'Enter') press('enter');
    else if (k === 'Backspace') press('back');
    else if (typeof k === 'string' && k.length === 1) {
      var ch = k.toLowerCase();
      if (ch >= 'a' && ch <= 'z') press(ch);
    }
  });

  /* ---------------- 启动 ---------------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function (dt) {
    // 抖动动画的收尾也交给 dt，保证暂停/继续行为一致
    if (shakeT > 0) {
      shakeT -= dt;
      if (shakeT <= 0) {
        shakeT = 0;
        rowEls.forEach(function (line) {
          line.forEach(function (t) { t.classList.remove('shake'); });
        });
      }
    }
  });

  reset();
})();
