/* Puzzle 2048 (2048变体) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'puzzle-2048';
  c.width = 320; c.height = 320;
  const SIZE = 4, CELL = c.width / SIZE;

  let grid, score, highScore, gameOver, won;

  function init() {
    grid = Array(SIZE).fill().map(() => Array(SIZE).fill(0));
    score = 0;
    gameOver = false; won = false;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    addRand(); addRand();
    info.textContent = `🔀 2048变体 | 分数: ${score} | 方向键滑动合并`;
    draw();
  }

  function addRand() {
    const empty = [];
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) if (grid[r][c2] === 0) empty.push({r, c: c2});
    if (empty.length === 0) return;
    const pos = empty[Math.floor(Math.random() * empty.length)];
    grid[pos.r][pos.c] = Math.random() < 0.9 ? 2 : 4;
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    const colors = {0:'#1a1a2e',2:'#eee4da',4:'#ede0c8',8:'#f2b179',16:'#f59563',32:'#f67c5f',64:'#f65e3b',128:'#edcf72',256:'#edcc61',512:'#edc850',1024:'#edc53f',2048:'#edc22e'};
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      const v = grid[r][c2];
      ctx.fillStyle = colors[v] || '#3c3a32';
      ctx.fillRect(c2*CELL+4, r*CELL+4, CELL-8, CELL-8);
      if (v > 0) {
        ctx.fillStyle = v <= 4 ? '#776e65' : '#f9f6f2';
        ctx.font = `bold ${CELL*0.35}px Arial`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(v, c2*CELL+CELL/2, r*CELL+CELL/2);
      }
    }
    ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.textAlign = 'start';
    ctx.fillText(`🏆 ${score}`, 8, c.height-10);
    if (won === true) {
      ctx.fillStyle = '#6bcb77'; ctx.font = '24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🎉 你赢了 2048!', c.width/2, c.height/2);
    } else if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('💀 没有空格了', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 25);
    }
  }

  function slide(arr) {
    const filtered = arr.filter(v => v !== 0);
    const result = []; let sc = 0;
    let i = 0;
    while (i < filtered.length) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i+1]) {
        result.push(filtered[i] * 2);
        sc += filtered[i] * 2;
        i += 2;
      } else { result.push(filtered[i]); i++; }
    }
    while (result.length < SIZE) result.push(0);
    return {row: result, score: sc};
  }

  function move(dir) {
    if (gameOver) return;
    const old = JSON.stringify(grid);
    let total = 0;
    
    if (dir === 'left') {
      for (let r = 0; r < SIZE; r++) {
        const res = slide(grid[r]);
        grid[r] = res.row; total += res.score;
      }
    } else if (dir === 'right') {
      for (let r = 0; r < SIZE; r++) {
        const res = slide(grid[r].reverse());
        grid[r] = res.row.reverse(); total += res.score;
      }
    } else if (dir === 'up') {
      for (let c2 = 0; c2 < SIZE; c2++) {
        const col = [];
        for (let r = 0; r < SIZE; r++) col.push(grid[r][c2]);
        const res = slide(col);
        for (let r = 0; r < SIZE; r++) grid[r][c2] = res.row[r];
        total += res.score;
      }
    } else if (dir === 'down') {
      for (let c2 = 0; c2 < SIZE; c2++) {
        const col = [];
        for (let r = SIZE-1; r >= 0; r--) col.push(grid[r][c2]);
        const res = slide(col);
        for (let r = SIZE-1; r >= 0; r--) grid[r][c2] = res.row[SIZE-1-r];
        total += res.score;
      }
    }

    if (JSON.stringify(grid) !== old) {
      score += total;
      if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
      addRand();
      if (grid.some(row => row.includes(2048))) won = true;
      if (isGameOver()) gameOver = true;
      info.textContent = `🔀 2048变体 | 分数: ${score}`;
      draw();
    }
  }

  function isGameOver() {
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (grid[r][c2] === 0) return false;
      if (r > 0 && grid[r][c2] === grid[r-1][c2]) return false;
      if (c2 > 0 && grid[r][c2] === grid[r][c2-1]) return false;
    }
    return true;
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); return; }
    const map = {'ArrowLeft':'left','ArrowRight':'right','ArrowUp':'up','ArrowDown':'down'};
    if (map[e.key]) { e.preventDefault(); move(map[e.key]); }
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
