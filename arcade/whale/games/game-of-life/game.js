/* Game of Life */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'game-of-life';
  c.width = 400; c.height = 400;
  const COLS = 40, ROWS = 40, CELL = c.width / COLS;

  let grid, running, generation, loop;

  function init() {
    grid = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    generation = 0;
    running = false;
    // Glider gun pattern
    const gliderGun = [
      [5,1],[5,2],[6,1],[6,2],[5,11],[6,11],[7,11],[4,12],[8,12],[3,13],[9,13],[3,14],[9,14],[6,15],[4,16],[8,16],[5,17],[6,17],[7,17],[6,18],[3,21],[4,21],[5,21],[3,22],[4,22],[5,22],[2,23],[6,23],[1,25],[2,25],[6,25],[7,25],[3,35],[4,35],[3,36],[4,36]
    ];
    gliderGun.forEach(([r,c2]) => { if(r<ROWS&&c2<COLS) grid[r][c2]=1; });
    info.textContent = '🧬 生命游戏 | 空格：开始/暂停 | C：清空 | R：随机';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (grid[r][c2]) { ctx.fillStyle = '#00d4ff'; ctx.fillRect(c2*CELL, r*CELL, CELL, CELL); }
    }
    ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
    ctx.fillText(`世代: ${generation} | ${running ? '▶ 运行中' : '⏸ 暂停'}`, 10, 20);
  }

  function step() {
    const next = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      let neighbors = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = (r + dr + ROWS) % ROWS, nc = (c2 + dc + COLS) % COLS;
        neighbors += grid[nr][nc];
      }
      if (grid[r][c2]) next[r][c2] = (neighbors === 2 || neighbors === 3) ? 1 : 0;
      else next[r][c2] = neighbors === 3 ? 1 : 0;
    }
    grid = next;
    generation++;
    draw();
  }

  function randomGrid() {
    grid = Array(ROWS).fill().map(() => Array(COLS).fill(0).map(() => Math.random() < 0.3 ? 1 : 0));
    generation = 0;
    draw();
  }

  function handleClick(e) {
    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const row = Math.floor((e.clientY - rect.top) * (c.height / rect.height) / CELL);
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
      grid[row][col] = grid[row][col] ? 0 : 1;
      draw();
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      running = !running;
      if (running) {
        if (loop) clearInterval(loop);
        loop = setInterval(step, 100);
      } else clearInterval(loop);
      draw();
    }
    if (e.key === 'c' || e.key === 'C') { clearInterval(loop); grid = Array(ROWS).fill().map(() => Array(COLS).fill(0)); generation=0; running=false; draw(); }
    if (e.key === 'r' || e.key === 'R') { clearInterval(loop); randomGrid(); running=false; }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
