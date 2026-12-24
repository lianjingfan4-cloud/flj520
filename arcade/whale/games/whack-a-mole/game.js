/* Whack-a-Mole */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'whack-a-mole';
  c.width = 360; c.height = 360;
  const COLS = 3, ROWS = 3;
  const CELL = c.width / COLS;

  let holes, score, highScore, timeLeft, gameOver, running, activeTimer, spawnTimer;

  function init() {
    holes = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    score = 0; timeLeft = 30;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; running = false;
    info.textContent = '🔨 打地鼠 | 30秒 | 点击地鼠 | 按空格开始';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#4a7a3a'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++) for (let c2 = 0; c2 < COLS; c2++) {
      const x = c2 * CELL, y = r * CELL;
      // Hole
      ctx.fillStyle = '#2a1a0a';
      ctx.beginPath(); ctx.ellipse(x+CELL/2, y+CELL*0.75, CELL*0.35, CELL*0.2, 0, 0, Math.PI*2); ctx.fill();
      // Mole
      if (holes[r][c2] > 0) {
        const ratio = Math.min(holes[r][c2], 1);
        ctx.fillStyle = '#8B4513';
        ctx.beginPath(); ctx.arc(x+CELL/2, y+CELL*0.7 - (1-ratio)*20, CELL*0.25*ratio, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#654321';
        ctx.beginPath(); ctx.ellipse(x+CELL/2-5, y+CELL*0.7-(1-ratio)*20-3, 3, 4, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x+CELL/2+5, y+CELL*0.7-(1-ratio)*20-3, 3, 4, 0, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(x+CELL/2-5, y+CELL*0.7-(1-ratio)*20-4, 2, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(x+CELL/2+5, y+CELL*0.7-(1-ratio)*20-4, 2, 0, Math.PI*2); ctx.fill();
      }
    }

    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText(`分数: ${score}`, 10, 20);
    ctx.fillText(`🏆 ${highScore}`, 10, 40);
    ctx.fillText(`⏱ ${timeLeft}s`, c.width - 80, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ffd93d'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('⏰ 时间到!', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 25);
      ctx.textAlign = 'start';
    } else if (!running) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
      ctx.textAlign = 'start';
    }
  }

  function startGame() {
    if (gameOver) { init(); return; }
    running = true;
    info.textContent = '🔨 打地鼠! 快速点击!';
    timeLeft = 30; score = 0;
    activeTimer = setInterval(() => {
      timeLeft--;
      if (timeLeft <= 0) { endGame(); return; }
    }, 1000);
    spawnTimer = setInterval(spawnMole, 800);
    draw();
  }

  function spawnMole() {
    if (gameOver || !running) return;
    let r, c2;
    do {
      r = Math.floor(Math.random() * ROWS);
      c2 = Math.floor(Math.random() * COLS);
    } while (holes[r][c2] > 0);
    holes[r][c2] = 1;
    draw();
    setTimeout(() => {
      if (!gameOver && running) { holes[r][c2] = 0; draw(); }
    }, 1000);
  }

  function endGame() {
    gameOver = true; running = false;
    clearInterval(activeTimer);
    clearInterval(spawnTimer);
    if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
    info.textContent = `⏰ 得分: ${score} | 最高: ${highScore}`;
    draw();
  }

  function handleClick(e) {
    if (gameOver) return;
    if (!running) { startGame(); return; }
    const rect = c.getBoundingClientRect();
    const scaleX = c.width / rect.width, scaleY = c.height / rect.height;
    const col = Math.floor((e.clientX - rect.left) * scaleX / CELL);
    const row = Math.floor((e.clientY - rect.top) * scaleY / CELL);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
    if (holes[row][col] > 0) {
      holes[row][col] = 0;
      score++;
      if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
      info.textContent = `🔨 分数: ${score} | 时间: ${timeLeft}s`;
      draw();
    }
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') {
      e.preventDefault();
      if (gameOver) { clearInterval(activeTimer); clearInterval(spawnTimer); init(); return; }
      if (!running) startGame();
    }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
})();
