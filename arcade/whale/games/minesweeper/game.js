/* Minesweeper */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'minesweeper';
  const COLS = 9, ROWS = 9, MINES = 10;
  c.width = 360; c.height = 360;
  const CELL = c.width / COLS;

  let board, revealed, flagged, gameOver, win, remaining, flagMode;
  let highScore = parseInt(localStorage.getItem(GID) || '999');

  function init() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    revealed = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    flagged = Array(ROWS).fill().map(() => Array(COLS).fill(false));
    gameOver = false; win = false; flagMode = false;
    remaining = COLS * ROWS - MINES;
    // Place mines
    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * ROWS);
      const c2 = Math.floor(Math.random() * COLS);
      if (board[r][c2] !== -1) { board[r][c2] = -1; placed++; }
    }
    // Calculate numbers
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (board[r][c2] === -1) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const nr = r + dr, nc = c2 + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && board[nr][nc] === -1) count++;
      }
      board[r][c2] = count;
    }
    info.textContent = `💣 扫雷 | 剩余: ${remaining} | 旗子模式: ${flagMode ? '开' : '关'} | 最佳: ${highScore < 999 ? highScore+'s' : '-'}`;
    draw();
  }

  function draw() {
    ctx.fillStyle = '#222'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      const x = c2 * CELL, y = r * CELL;
      if (revealed[r][c2]) {
        ctx.fillStyle = '#333'; ctx.fillRect(x+1, y+1, CELL-2, CELL-2);
        if (board[r][c2] > 0) {
          ctx.fillStyle = ['','#00d4ff','#6bcb77','#ff6b6b','#9b59b6','#ff9f43','#ffd93d','#aaa','#999'][board[r][c2]];
          ctx.font = `bold ${CELL*0.5}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(board[r][c2], x+CELL/2, y+CELL/2);
        } else if (board[r][c2] === -1) {
          ctx.font = `${CELL*0.5}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('💣', x+CELL/2, y+CELL/2);
        }
      } else {
        ctx.fillStyle = '#4a6fa5'; ctx.fillRect(x+1, y+1, CELL-2, CELL-2);
        ctx.fillStyle = '#3a5f95';
        ctx.fillRect(x+1, y+1, CELL-2, 2);
        ctx.fillRect(x+1, y+1, 2, CELL-2);
        ctx.fillStyle = '#2a4f85';
        ctx.fillRect(x+CELL-3, y+1, 2, CELL-2);
        ctx.fillRect(x+1, y+CELL-3, CELL-2, 2);
      }
      if (flagged[r][c2]) {
        ctx.font = `${CELL*0.5}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('🚩', x+CELL/2, y+CELL/2);
      }
      ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 1;
      ctx.strokeRect(x, y, CELL, CELL);
    }
    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = win ? '#6bcb77' : '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText(win ? '🎉 你赢了!' : '💥 游戏结束', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 25);
    }
  }

  function reveal(r, c2) {
    if (r < 0 || r >= ROWS || c2 < 0 || c2 >= COLS || revealed[r][c2] || flagged[r][c2]) return;
    revealed[r][c2] = true;
    if (board[r][c2] === -1) { gameOver = true; draw(); info.textContent = '💥 踩到地雷! 按空格重开'; return; }
    remaining--;
    if (remaining === 0) { win = true; gameOver = true; info.textContent = '🎉 你赢了! 按空格重开'; draw(); return; }
    if (board[r][c2] === 0) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) reveal(r + dr, c2 + dc);
    }
    info.textContent = `💣 扫雷 | 剩余: ${remaining} | 旗子模式: ${flagMode ? '开' : '关'}`;
    draw();
  }

  function handleClick(e) {
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width, scaleY = c.height / rect.height;
    const col = Math.floor((e.clientX - rect.left) * scaleX / CELL);
    const row = Math.floor((e.clientY - rect.top) * scaleY / CELL);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
    if (flagMode) {
      flagged[row][col] = !flagged[row][col];
      draw(); return;
    }
    if (flagged[row][col]) return;
    reveal(row, col);
  }

  function handleRightClick(e) {
    e.preventDefault();
    if (gameOver) return;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width, scaleY = c.height / rect.height;
    const col = Math.floor((e.clientX - rect.left) * scaleX / CELL);
    const row = Math.floor((e.clientY - rect.top) * scaleY / CELL);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS || revealed[row][col]) return;
    flagged[row][col] = !flagged[row][col];
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
    if (e.key === 'f' || e.key === 'F') { flagMode = !flagMode; info.textContent = `💣 扫雷 | 旗子模式: ${flagMode ? '开' : '关'}`; }
  }

  c.addEventListener('click', handleClick);
  c.addEventListener('contextmenu', handleRightClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
