/* Platform Jump (平台跳跃) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'platform-jump';
  c.width = 400; c.height = 500;

  let playerX, playerY, playerVY, platforms, score, highScore, gameOver, paused, running, camY;
  const PW = 30, PH = 30;

  function init() {
    playerX = c.width/2 - PW/2;
    playerY = c.height - 100;
    playerVY = 0;
    camY = 0;
    score = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true; running = true;

    platforms = [];
    // Base platform
    platforms.push({x: 0, y: c.height - 30, w: c.width, type: 'solid'});
    for (let i = 0; i < 30; i++) {
      platforms.push({
        x: Math.random() * (c.width - 80),
        y: c.height - 100 - i * 120,
        w: 80,
        type: Math.random() < 0.15 ? 'moving' : 'solid'
      });
    }
    info.textContent = '🎯 平台跳跃 | ←→ 移动 空格跳跃 | 按空格 开始/暂停';
    draw();
  }

  function update() {
    if (gameOver || paused) return;

    playerVY += 0.5;
    playerY += playerVY;

    // Platform collision
    platforms.forEach(p => {
      const py = p.y - camY;
      if (playerY + PH > py && playerY + PH < py + 15 && playerVY >= 0 &&
          playerX + PW > p.x && playerX < p.x + p.w) {
        playerY = py - PH;
        playerVY = -10;
        score += 10;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
      }
      if (p.type === 'moving') p.x += Math.sin(Date.now() / 300 + p.y) * 0.5;
    });

    // Camera follow up
    if (playerY - camY < 200) {
      camY += (200 - (playerY - camY)) * 0.1;
    }

    // Fall off
    if (playerY - camY > c.height + 100) {
      gameOver = true;
      info.textContent = `💀 摔下去了! 分数: ${Math.floor(score)}`;
    }

    draw();
  }

  function jump() {
    if (gameOver) return;
    if (playerY >= c.height - 30 - PH || playerVY === 0) {
      playerVY = -10;
    }
  }

  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      paused = !paused; draw(); return;
    }
    if (paused || gameOver) return;
    if (e.type === 'keyup') return;
    if (k === 'ArrowLeft' || k === 'a') playerX = Math.max(0, playerX - 4);
    if (k === 'ArrowRight' || k === 'd') playerX = Math.min(c.width - PW, playerX + 4);
    if (k === 'w' || k === 'ArrowUp') jump();
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    // Platforms shifted by camera
    platforms.forEach(p => {
      const py = p.y - camY;
      if (py < -20 || py > c.height + 20) return;
      ctx.fillStyle = p.type === 'moving' ? '#ff9f43' : '#6b6b9f';
      ctx.fillRect(p.x, py, p.w, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(p.x, py, p.w, 4);
    });
    // Player character (Lava dog shape) - green triangle
    const py = playerY - camY;
    ctx.fillStyle = '#4CAF50';
    ctx.beginPath();
    ctx.moveTo(playerX + PW/2, py);
    ctx.lineTo(playerX, py + PH);
    ctx.lineTo(playerX + PW, py + PH);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '16px monospace';
    ctx.fillText(`🏆 ${Math.floor(score)}`, 10, 20);
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 500); c.style.width = m*0.8+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
