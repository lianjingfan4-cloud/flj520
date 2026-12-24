/* Match Three (消消乐) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'match-three';
  c.width = 360; c.height = 400;
  const COLS = 6, ROWS = 6, CELL = c.width / COLS;
  const GEMS = ['🔴','🔵','🟢','🟡','🟣','🟠'];

  let grid, selected, score, highScore, gameOver;

  function init() {
    grid = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    selected = null;
    score = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false;
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) grid[r][c2] = Math.floor(Math.random() * GEMS.length);
    // Remove initial matches
    while (findMatches().length > 0) {
      const matches = findMatches();
      matches.forEach(([r,c2]) => grid[r][c2] = Math.floor(Math.random() * GEMS.length));
    }
    info.textContent = `💎 消消乐 | 分数: ${score} | 最高: ${highScore}`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      const x = c2*CELL, y = r*CELL;
      ctx.fillStyle = '#2a2a3e'; ctx.fillRect(x+2, y+2, CELL-4, CELL-4);
      ctx.font = `${CELL*0.6}px Arial`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(GEMS[grid[r][c2]], x+CELL/2, y+CELL/2);
    }
    if (selected) {
      ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 3;
      ctx.strokeRect(selected.c*CELL+1, selected.r*CELL+1, CELL-2, CELL-2);
    }
    ctx.fillStyle = '#fff'; ctx.font = '16px Arial'; ctx.textAlign = 'start';
    ctx.fillText(`分数: ${score}`, 10, c.height-10);
  }

  function findMatches() {
    const matched = new Set();
    // Horizontal
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS-2; c2++) {
      if (grid[r][c2] === grid[r][c2+1] && grid[r][c2+1] === grid[r][c2+2] && grid[r][c2] !== -1) {
        matched.add(`${r},${c2}`); matched.add(`${r},${c2+1}`); matched.add(`${r},${c2+2}`);
      }
    }
    // Vertical
    for (let r = 0; r < ROWS-2; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (grid[r][c2] === grid[r+1][c2] && grid[r+1][c2] === grid[r+2][c2] && grid[r][c2] !== -1) {
        matched.add(`${r},${c2}`); matched.add(`${r+1},${c2}`); matched.add(`${r+2},${c2}`);
      }
    }
    return Array.from(matched).map(s => s.split(',').map(Number));
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;

    if (selected) {
      const dr = row - selected.r, dc = col - selected.c;
      if (Math.abs(dr) + Math.abs(dc) === 1) {
        // Swap
        [grid[row][col], grid[selected.r][selected.c]] = [grid[selected.r][selected.c], grid[row][col]];
        const matches = findMatches();
        if (matches.length > 0) {
          score += matches.length * 5;
          if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
          removeMatches();
        } else {
          [grid[row][col], grid[selected.r][selected.c]] = [grid[selected.r][selected.c], grid[row][col]];
        }
      }
      selected = null;
      draw();
    } else {
      selected = {r: row, c: col};
      draw();
    }
  }

  function removeMatches() {
    const matches = findMatches();
    if (matches.length === 0) {
      info.textContent = `💎 消消乐 | 分数: ${score} | 最高: ${highScore}`;
      draw(); return;
    }
    matches.forEach(([r,c2]) => grid[r][c2] = -1);
    // Drop
    for (let c2 = 0; c2 < COLS; c2++) {
      for (let r = ROWS-1; r >= 0; r--) {
        if (grid[r][c2] === -1) {
          for (let r2 = r-1; r2 >= 0; r2--) {
            if (grid[r2][c2] !== -1) { grid[r][c2] = grid[r2][c2]; grid[r2][c2] = -1; break; }
          }
          if (grid[r][c2] === -1) grid[r][c2] = Math.floor(Math.random() * GEMS.length);
        }
      }
    }
    score += matches.length * 5;
    if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
    info.textContent = `💎 消消乐 | 分数: ${score} | 最高: ${highScore}`;
    setTimeout(removeMatches, 300);
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m*1.11+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
