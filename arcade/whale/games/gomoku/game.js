/* Gomoku (五子棋) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'gomoku';
  c.width = 450; c.height = 450;
  const SIZE = 15, CELL = c.width / SIZE;

  let board, turn, gameOver, scores, playerColor, aiColor;

  function init() {
    board = Array(SIZE).fill().map(() => Array(SIZE).fill(null));
    turn = 'player';
    gameOver = false;
    playerColor = 'black';
    aiColor = 'white';
    scores = JSON.parse(localStorage.getItem(GID+'_score') || '{"p":0,"ai":0}');
    updateInfo();
    draw();
  }

  function updateInfo() {
    info.textContent = `玩家 ${scores.p} - AI ${scores.ai} | 点击落子`;
  }

  function draw() {
    ctx.fillStyle = '#dcb35c'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
    for (let i = 0; i < SIZE; i++) {
      ctx.beginPath(); ctx.moveTo(CELL/2, i*CELL+CELL/2); ctx.lineTo(c.width-CELL/2, i*CELL+CELL/2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i*CELL+CELL/2, CELL/2); ctx.lineTo(i*CELL+CELL/2, c.height-CELL/2); ctx.stroke();
    }
    // Star points
    for (let p of [[3,3],[7,7],[11,11],[3,11],[11,3]]) { ctx.beginPath(); ctx.arc(p[0]*CELL+CELL/2, p[1]*CELL+CELL/2, 4, 0, Math.PI*2); ctx.fillStyle='#333'; ctx.fill(); }

    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2] === 'black') {
        ctx.beginPath(); ctx.arc(c2*CELL+CELL/2, r*CELL+CELL/2, CELL/2-3, 0, Math.PI*2);
        ctx.fillStyle = '#222'; ctx.fill();
      } else if (board[r][c2] === 'white') {
        ctx.beginPath(); ctx.arc(c2*CELL+CELL/2, r*CELL+CELL/2, CELL/2-3, 0, Math.PI*2);
        ctx.fillStyle = '#fff'; ctx.fill();
      }
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('游戏结束', c.width/2, c.height/2-10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    }
  }

  function checkWin(r, c2, color) {
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];
    for (let [dr, dc] of dirs) {
      let count = 1;
      for (let d = 1; d < 5; d++) {
        const nr = r + dr*d, nc = c2 + dc*d;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || board[nr][nc] !== color) break;
        count++;
      }
      for (let d = 1; d < 5; d++) {
        const nr = r - dr*d, nc = c2 - dc*d;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || board[nr][nc] !== color) break;
        count++;
      }
      if (count >= 5) return true;
    }
    return false;
  }

  function aiEval(r, c, color) {
    const opp = color === 'black' ? 'white' : 'black';
    let score = 0;
    const dirs = [[1,0],[0,1],[1,1],[1,-1]];
    for (let [dr, dc] of dirs) {
      let cnt = 1, open = 0;
      for (let d = 1; d < 5; d++) {
        const nr = r + dr*d, nc = c + dc*d;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || board[nr][nc] === opp) break;
        if (board[nr][nc] === color) cnt++; else { open++; break; }
      }
      for (let d = 1; d < 5; d++) {
        const nr = r - dr*d, nc = c - dc*d;
        if (nr < 0 || nr >= SIZE || nc < 0 || nc >= SIZE || board[nr][nc] === opp) break;
        if (board[nr][nc] === color) cnt++; else { open++; break; }
      }
      if (cnt >= 5) score += 100000;
      else if (cnt === 4) score += open > 0 ? 10000 : 5000;
      else if (cnt === 3) score += open > 0 ? 1000 : 500;
      else if (cnt === 2) score += open > 0 ? 100 : 50;
    }
    return score;
  }

  function aiMove() {
    let bestScore = -1, bestMove = null;
    // Only consider empty cells near existing stones
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) {
      if (board[r][c2] !== null) continue;
      let nearby = false;
      for (let dr = -2; dr <= 2 && !nearby; dr++) for (let dc = -2; dc <= 2; dc++) {
        const nr = r + dr, nc = c2 + dc;
        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] !== null) { nearby = true; break; }
      }
      if (!nearby) continue;

      let sc = aiEval(r, c2, aiColor) * 1.1 + aiEval(r, c2, playerColor);
      if (sc > bestScore) { bestScore = sc; bestMove = [r, c2]; }
    }
    if (bestMove) {
      board[bestMove[0]][bestMove[1]] = aiColor;
      if (checkWin(bestMove[0], bestMove[1], aiColor)) { endGame('ai'); return; }
    }
    turn = 'player';
    draw();
    checkDraw();
  }

  function checkDraw() {
    for (let r = 0; r < SIZE; r++) for (let c2 = 0; c2 < SIZE; c2++) if (!board[r][c2]) return;
    endGame('draw');
  }

  function endGame(winner) {
    gameOver = true;
    if (winner === 'player') scores.p++;
    else if (winner === 'ai') scores.ai++;
    localStorage.setItem(GID+'_score', JSON.stringify(scores));
    const msg = winner === 'player' ? '🎉 你赢了!' : winner === 'ai' ? '😵 AI赢了' : '🤝 平局';
    info.textContent = msg + ` | 玩家 ${scores.p} - AI ${scores.ai}`;
    draw();
  }

  function handleClick(e) {
    if (gameOver || turn !== 'player') return;
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width, scaleY = c.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX, my = (e.clientY - rect.top) * scaleY;
    const col = Math.floor(mx / CELL), row = Math.floor(my / CELL);
    if (row < 0 || row >= SIZE || col < 0 || col >= SIZE || board[row][col]) return;
    board[row][col] = playerColor;
    if (checkWin(row, col, playerColor)) { endGame('player'); draw(); return; }
    checkDraw();
    turn = 'ai';
    setTimeout(aiMove, 100);
    draw();
  }

  function keyHandler(e) { if (e.key === ' '|| e.key === 'Space') { e.preventDefault(); init(); } }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
