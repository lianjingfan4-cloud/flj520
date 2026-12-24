/* Breakout */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'breakout';
  c.width = 480; c.height = 320;
  const PADDLE_W = 80, PADDLE_H = 12, BALL_R = 6;
  const BRICK_W = 42, BRICK_H = 16, BRICK_ROWS = 8, BRICK_COLS = 10;

  let paddleX, ballX, ballY, ballDX, ballDY, bricks, score, highScore, lives, gameOver, paused, running;

  function init() {
    paddleX = (c.width - PADDLE_W) / 2;
    ballX = c.width/2; ballY = c.height - 40;
    ballDX = 3 * (Math.random() > 0.5 ? 1 : -1);
    ballDY = -3;
    score = 0; lives = 3;
    gameOver = false; paused = true; running = true;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    bricks = [];
    const colors = ['#ff6b6b','#ff9f43','#ffd93d','#6bcb77','#54a0ff','#5f27cd','#ff9ff3','#00d4ff'];
    for (let r = 0; r < BRICK_ROWS; r++) {
      bricks[r] = [];
      for (let c2 = 0; c2 < BRICK_COLS; c2++) {
        bricks[r][c2] = { alive: true, color: colors[r] };
      }
    }
    info.textContent = '🎮 打砖块 | 按空格开始 ←→ 移动拍子';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, c.width, c.height);

    // Bricks
    for (let r = 0; r < BRICK_ROWS; r++) for (let c2 = 0; c2 < BRICK_COLS; c2++) {
      if (bricks[r][c2].alive) {
        const x = c2 * (BRICK_W + 4) + 8, y = r * (BRICK_H + 4) + 20;
        ctx.fillStyle = bricks[r][c2].color;
        ctx.fillRect(x, y, BRICK_W, BRICK_H);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1;
        ctx.strokeRect(x, y, BRICK_W, BRICK_H);
      }
    }

    // Paddle
    ctx.fillStyle = '#00d4ff';
    ctx.shadowBlur = 10; ctx.shadowColor = '#00d4ff';
    ctx.fillRect(paddleX, c.height - 20, PADDLE_W, PADDLE_H);
    ctx.shadowBlur = 0;

    // Ball
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(ballX, ballY, BALL_R, 0, Math.PI*2); ctx.fill();

    // Score & Lives
    ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
    ctx.fillText(`分数: ${score} | 最高: ${highScore} | ♥ ${lives}`, 10, 14);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 20);
      ctx.textAlign = 'start';
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('⏸ 暂停', c.width/2, c.height/2);
      ctx.textAlign = 'start';
    }
  }

  let keys = {};
  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      paused = !paused; draw(); return;
    }
    keys[k] = e.type === 'keydown';
  }

  function update() {
    if (gameOver || paused) return;

    // Paddle
    if (keys['ArrowLeft']) paddleX = Math.max(0, paddleX - 5);
    if (keys['ArrowRight']) paddleX = Math.min(c.width - PADDLE_W, paddleX + 5);

    // Ball
    ballX += ballDX; ballY += ballDY;
    if (ballX < BALL_R || ballX > c.width - BALL_R) ballDX = -ballDX;
    if (ballY < BALL_R) ballDY = -ballDY;

    // Paddle collision
    if (ballDY > 0 && ballY + BALL_R >= c.height - 20 && ballY + BALL_R <= c.height - 8 &&
        ballX >= paddleX && ballX <= paddleX + PADDLE_W) {
      ballDY = -ballDY;
      ballDX += (ballX - (paddleX + PADDLE_W/2)) * 0.1;
      if (Math.abs(ballDX) < 1.5) ballDX = ballDX > 0 ? 1.5 : -1.5;
    }

    // Brick collision
    for (let r = 0; r < BRICK_ROWS; r++) for (let c2 = 0; c2 < BRICK_COLS; c2++) {
      if (!bricks[r][c2].alive) continue;
      const bx = c2 * (BRICK_W + 4) + 8, by = r * (BRICK_H + 4) + 20;
      if (ballX + BALL_R > bx && ballX - BALL_R < bx + BRICK_W && ballY + BALL_R > by && ballY - BALL_R < by + BRICK_H) {
        bricks[r][c2].alive = false;
        ballDY = -ballDY;
        score += 10;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        // Check win
        let allDead = true;
        for (let rr = 0; rr < BRICK_ROWS && allDead; rr++) for (let cc = 0; cc < BRICK_COLS && allDead; cc++) if (bricks[rr][cc].alive) allDead = false;
        if (allDead) { gameOver = true; info.textContent = '🎉 你赢了!'; draw(); return; }
        draw();
        return;
      }
    }

    // Miss
    if (ballY > c.height) {
      lives--;
      if (lives <= 0) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        info.textContent = `💀 游戏结束! 分数: ${score}`;
      } else {
        ballX = c.width/2; ballY = c.height - 40;
        ballDX = 3 * (Math.random() > 0.5 ? 1 : -1);
        ballDY = -3;
        paused = true;
        info.textContent = `♥ ${lives} | 按空格继续`;
      }
    }
    draw();
  }

  // Mouse
  c.addEventListener('mousemove', e => {
    const rect = c.getBoundingClientRect();
    paddleX = (e.clientX - rect.left) * (c.width / rect.width) - PADDLE_W/2;
    paddleX = Math.max(0, Math.min(c.width - PADDLE_W, paddleX));
  });

  document.addEventListener('keydown', keyHandler);
  document.addEventListener('keyup', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 600); c.style.width = m+'px'; c.style.height = m*2/3+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
