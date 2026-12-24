/* ============================================================
   2048 · 参考实现（DOM 网格类）
   ============================================================ */
(function () {
  'use strict';

  var N = 4;
  var app = MG.mount({
    id: '2048',
    title: '2048',
    emoji: '🔢',
    canvas: false,
    help: [
      '方向键 / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 滑动方块',
      '相同数字相撞会合并，分数累加',
      '凑出 <b>2048</b> 即通关',
      '触屏：在方盘上向四个方向滑动'
    ]
  });

  var COLORS = {
    2: '#eee4da', 4: '#ede0c8', 8: '#f2b179', 16: '#f59563', 32: '#f67c5f',
    64: '#f65e3b', 128: '#edcf72', 256: '#edcc61', 512: '#edc850',
    1024: '#edc53f', 2048: '#edc22e'
  };

  var grid, cells, score, won, over;

  /* ---------- 构建 DOM ---------- */
  var wrap = document.createElement('div');
  wrap.className = 'g2048';
  var board = document.createElement('div');
  board.className = 'g2048-board';
  wrap.appendChild(board);
  var hint = document.createElement('div');
  hint.className = 'g2048-hint';
  hint.textContent = '目标：合并出 2048';
  wrap.appendChild(hint);
  app.stage.appendChild(wrap);

  cells = [];
  for (var i = 0; i < N * N; i++) {
    var d = document.createElement('div');
    d.className = 'g2048-cell';
    board.appendChild(d);
    cells.push(d);
  }

  /* ---------- 逻辑 ---------- */
  function empty() {
    var out = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!grid[r][c]) out.push([r, c]);
    return out;
  }

  function addTile() {
    var e = empty();
    if (!e.length) return;
    var p = e[Math.floor(Math.random() * e.length)];
    grid[p[0]][p[1]] = Math.random() < 0.9 ? 2 : 4;
  }

  function reset() {
    grid = [];
    for (var r = 0; r < N; r++) { grid.push([]); for (var c = 0; c < N; c++) grid[r].push(0); }
    score = 0; won = false; over = false;
    addTile(); addTile();
    app.setScore(0);
    app.setStatus('进行中');
    app.setHUD('最大 ' + maxTile());
    render();
  }

  function maxTile() {
    var m = 0;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) m = Math.max(m, grid[r][c]);
    return m;
  }

  function slideLine(line) {
    var a = line.filter(function (v) { return v; });
    var out = [], gained = 0;
    for (var i = 0; i < a.length; i++) {
      if (i + 1 < a.length && a[i] === a[i + 1]) {
        out.push(a[i] * 2);
        gained += a[i] * 2;
        i++;
      } else out.push(a[i]);
    }
    while (out.length < N) out.push(0);
    return { line: out, gained: gained, changed: out.join(',') !== line.join(',') };
  }

  function move(dir) {
    if (over || won) return;
    var changed = false, gained = 0;
    var r, c, k, line, res;

    for (k = 0; k < N; k++) {
      line = [];
      for (r = 0; r < N; r++) {
        if (dir === 'left' || dir === 'right') line.push(grid[k][r]);  // 行
        else line.push(grid[r][k]);                                     // 列
      }
      if (dir === 'right' || dir === 'down') line.reverse();
      res = slideLine(line);
      if (res.changed) changed = true;
      gained += res.gained;
      var out = res.line.slice();
      if (dir === 'right' || dir === 'down') out.reverse();
      for (r = 0; r < N; r++) {
        if (dir === 'left' || dir === 'right') grid[k][r] = out[r];
        else grid[r][k] = out[r];
      }
    }

    if (!changed) return;

    score += gained;
    app.setScore(score);
    app.setHUD('最大 ' + maxTile());
    if (gained) app.Sfx.pop();
    addTile();
    render();

    if (maxTile() >= 2048 && !won) {
      won = true;
      app.win('你拼出了 2048！得分 ' + score);
      return;
    }
    if (!canMove()) {
      over = true;
      app.gameOver('无路可走，得分 ' + score);
    }
  }

  function canMove() {
    if (empty().length) return true;
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        if (c + 1 < N && grid[r][c] === grid[r][c + 1]) return true;
        if (r + 1 < N && grid[r][c] === grid[r + 1][c]) return true;
      }
    }
    return false;
  }

  /* ---------- 渲染 ---------- */
  function render() {
    for (var r = 0; r < N; r++) {
      for (var c = 0; c < N; c++) {
        var v = grid[r][c];
        var el = cells[r * N + c];
        el.textContent = v ? String(v) : '';
        el.className = 'g2048-cell' + (v ? ' has' : '');
        el.style.background = v ? (COLORS[v] || '#3c3a32') : 'rgba(127,127,127,.10)';
        el.style.color = v ? (v <= 4 ? '#3a3226' : '#ffffff') : 'transparent';
      }
    }
  }

  /* ---------- 输入 ---------- */
  app.onKey(function (e) {
    var k = e.key;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') move('left');
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') move('right');
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') move('up');
    else if (k === 'ArrowDown' || k === 's' || k === 'S') move('down');
  });

  var down = null;
  app.onPointer(function (p) {
    if (p.type === 'down') { down = { x: p.x, y: p.y }; return; }
    if (p.type === 'up' && down) {
      var dx = p.x - down.x, dy = p.y - down.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 22) {
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
      }
      down = null;
    }
  });

  /* ---------- 启动 ---------- */
  app.on('start', reset);
  app.on('restart', reset);
  app.setStep(function () { /* 回合制：无需逐帧更新 */ });
  reset();
  app.render();
})();
