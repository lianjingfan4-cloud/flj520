/* Tetris Variant (俄罗斯方块变体) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'tetris-variant';
  c.width = 250; c.height = 400;
  const COLS = 8, ROWS = 16, BS = c.width / COLS;

  const PIECES = [
    {shape: [[1,1],[1,1]], color: '#ffd93d'},   // O
    {shape: [[1,1,1,1]], color: '#00d4ff'},      // I
    {shape: [[0,1,1],[1,1,0]], color: '#6bcb77'}, // S
    {shape: [[1,1,0],[0,1,1]], color: '#ff6b6b'}, // Z
    {shape: [[1,1,1],[0,1,0]], color: '#9b59b6'}, // T+
    {shape: [[1,1,1],[0,0,1]], color: '#ff9f43'}, // L
    {shape: [[1,1,1],[1,0,0]], color: '#54a0ff'}, // J
    {shape: [[1,1,1,1],[1,1,1,1]], color: '#ff9ff3', big: true}, // Big block
  ];

  let board, current, currentX, currentY, currentPiece, score, highScore, gameOver, paused, dropInterval, level;

  function init() {
    board = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    score = 0; level = 1; highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true;
    dropInterval = 400;
    spawn();
    info.textContent = '🔶 方块变体 | 8x16新规则 | 空格开始';
    draw();
  }

  function spawn() {
    currentPiece = Math.floor(Math.random() * PIECES.length);
    current = PIECES[currentPiece];
    currentX = Math.floor((COLS - current.shape[0].length) / 2);
    currentY = 0;
    if (collides(current.shape, currentX, currentY)) endGame();
  }

  function collides(shape, ox, oy) {
    for (let r = 0; r < shape.length; r++) for (let c2 = 0; c2 < shape[0].length; c2++) {
      if (shape[r][c2]) {
        const x = ox + c2, y = oy + r;
        if (x < 0 || x >= COLS || y >= ROWS) return true;
        if (y >= 0 && board[y][x]) return true;
      }
    }
    return false;
  }

  function lock() {
    for (let r = 0; r < current.shape.length; r++) for (let c2 = 0; c2 < current.shape[0].length; c2++) {
      if (current.shape[r][c2]) {
        const x = currentX + c2, y = currentY + r;
        if (y >= 0) board[y][x] = currentPiece + 1;
      }
    }
    let cleared = 0;
    for (let r = ROWS-1; r >= 0; r--) {
      if (board[r].every(c => c !== 0)) {
        board.splice(r, 1); board.unshift(Array(COLS).fill(0));
        cleared++; r++;
      }
    }
    if (cleared > 0) {
      score += [0,10,30,50,100][cleared] * level;
      level = Math.floor(score / 100) + 1;
      dropInterval = Math.max(100, 400 - level * 30);
      if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
    }
    spawn();
  }

  function endGame() {
    gameOver = true;
    if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    const colors = ['#ffd93d','#00d4ff','#6bcb77','#ff6b6b','#9b59b6','#ff9f43','#54a0ff','#ff9ff3'];
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (board[r][c2]) {
        ctx.fillStyle = colors[(board[r][c2]-1) % colors.length];
        ctx.fillRect(c2*BS, r*BS, BS-1, BS-1);
      }
    }
    if (current && !gameOver) {
      for (let r = 0; r < current.shape.length; r++) for (let c2 = 0; c2 < current.shape[0].length; c2++) {
        if (current.shape[r][c2]) {
          ctx.fillStyle = current.color;
          ctx.fillRect((currentX+c2)*BS, (currentY+r)*BS, BS-1, BS-1);
        }
      }
    }
    ctx.fillStyle = '#fff'; ctx.font = '14px monospace';
    ctx.fillText(`分数: ${score}`, 5, 15);
    ctx.fillText(`等级: ${level}`, 5, 30);
    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', c.width/2, c.height/2);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = '20px Arial'; ctx.textAlign = 'center';
      ctx.fillText('⏸', c.width/2, c.height/2);
    }
  }

  function rotateShape(s) {
    const R = s.length, C = s[0].length;
    const r = Array(C).fill().map(() => Array(R).fill(0));
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) r[j][R-1-i] = s[i][j];
    return r;
  }

  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') { e.preventDefault(); if (gameOver) { init(); return; } paused = !paused; draw(); return; }
    if (paused || gameOver) return;
    if (k === 'ArrowLeft' && !collides(current.shape, currentX-1, currentY)) currentX--;
    if (k === 'ArrowRight' && !collides(current.shape, currentX+1, currentY)) currentX++;
    if (k === 'ArrowDown' && !collides(current.shape, currentX, currentY+1)) currentY++; else if (k === 'ArrowDown') lock();
    if (k === 'ArrowUp') { const rot = rotateShape(current.shape); if (!collides(rot, currentX, currentY)) current.shape = rot; }
    draw();
  }

  let lastDrop = 0;
  function tick(time) {
    if (gameOver || paused) return;
    if (time - lastDrop > dropInterval) { lastDrop = time; if (!collides(current.shape, currentX, currentY+1)) currentY++; else lock(); draw(); }
    requestAnimationFrame(tick);
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m*0.625+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  requestAnimationFrame(tick);
})();
