/* Link Match (连连看) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'link-match';
  c.width = 360; c.height = 360;
  const COLS = 6, ROWS = 6, CELL = c.width / COLS;
  const ICONS = ['🍎','🍊','🍋','🍇','🍓','🍑','🍒','🥝','🍌','🍉','🍐','🍈','🥭','🍍','🍅','🥕','🌽','🥦'];
  const PAIRS = 12;

  let grid, selected, matched, score, highScore, gameOver, timeremaining, time;

  function init() {
    const total = PAIRS * 2;
    const usedIcons = ICONS.slice(0, PAIRS);
    let items = [];
    usedIcons.forEach(icon => { items.push(icon); items.push(icon); });
    items.sort(() => Math.random() - 0.5);
    grid = Array(ROWS).fill().map(() => Array(COLS).fill(null));
    matched = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (r * COLS + c2 < items.length) grid[r][c2] = items[r*COLS + c2];
      else grid[r][c2] = '  ';
    }
    selected = null;
    score = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false;
    info.textContent = '🀄 连连看 | 点击相同图标连线消除';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (matched[r][c2]) continue;
      const x = c2*CELL, y = r*CELL;
      ctx.fillStyle = '#2a2a4e'; ctx.fillRect(x+2, y+2, CELL-4, CELL-4);
      if (grid[r][c2] && grid[r][c2] !== '  ') {
        ctx.font = `${CELL*0.5}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(grid[r][c2], x+CELL/2, y+CELL/2);
      }
    }
    if (selected) {
      ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3;
      ctx.strokeRect(selected.c*CELL+1, selected.r*CELL+1, CELL-2, CELL-2);
    }
    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText(`配对: ${score}`, 10, c.height-10);
    ctx.fillText(`最高: ${highScore}`, c.width-120, c.height-10);
  }

  function canConnect(r1, c1, r2, c2) {
    // Check if they are the same
    if (grid[r1][c1] !== grid[r2][c2]) return false;
    if (r1 === r2 && c1 === c2) return false;
    
    // Direct line
    if (r1 === r2) {
      const minC = Math.min(c1, c2), maxC = Math.max(c1, c2);
      let clear = true;
      for (let c = minC+1; c < maxC; c++) {
        if (grid[r1][c] && !matched[r1][c]) { clear = false; break; }
      }
      if (clear) return true;
    }
    if (c1 === c2) {
      const minR = Math.min(r1, r2), maxR = Math.max(r1, r2);
      let clear = true;
      for (let r = minR+1; r < maxR; r++) {
        if (grid[r][c1] && !matched[r][c1]) { clear = false; break; }
      }
      if (clear) return true;
    }

    // One corner
    if (grid[r1][c2] === null || grid[r1][c2] === '  ' || matched[r1][c2]) {
      let clear1 = true;
      const minC1 = Math.min(c1, c2), maxC1 = Math.max(c1, c2);
      for (let c = minC1+1; c < maxC1; c++) if (grid[r1][c] && !matched[r1][c]) { clear1 = false; break; }
      const minR1 = Math.min(r1, r2), maxR1 = Math.max(r1, r2);
      for (let r = minR1+1; r < maxR1; r++) if (grid[r][c2] && !matched[r][c2]) { clear1 = false; break; }
      if (clear1) return true;
    }
    if (grid[r2][c1] === null || grid[r2][c1] === '  ' || matched[r2][c1]) {
      let clear2 = true;
      const minC2 = Math.min(c1, c2), maxC2 = Math.max(c1, c2);
      for (let c = minC2+1; c < maxC2; c++) if (grid[r2][c] && !matched[r2][c]) { clear2 = false; break; }
      const minR2 = Math.min(r1, r2), maxR2 = Math.max(r1, r2);
      for (let r = minR2+1; r < maxR2; r++) if (grid[r][c1] && !matched[r][c1]) { clear2 = false; break; }
      if (clear2) return true;
    }
    return false;
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS || matched[row][col]) return;

    if (selected) {
      if (canConnect(selected.r, selected.c, row, col)) {
        matched[row][col] = true; matched[selected.r][selected.c] = true;
        score++;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        // Check win
        let done = true;
        for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) if (!matched[r][c2] && grid[r][c2] !== '  ') done = false;
        if (done) { gameOver = true; info.textContent = `🎉 你赢了! 分数: ${score}`; }
      }
      selected = null;
    } else {
      if (grid[row][col] !== '  ') selected = {r: row, c: col};
    }
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
