/* Doodle Jump */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'doodle-jump';
  c.width = 300; c.height = 500;

  let playerX, playerY, playerVY, platforms, score, highScore, gameOver, paused, cam;
  const PLAYER_W = 24, PLAYER_H = 24;

  function init() {
    playerX = c.width/2 - PLAYER_W/2;
    playerY = c.height - 100;
    playerVY = 0;
    cam = 0;
    score = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true;

    platforms = [];
    for (let i = 0; i < 8; i++) {
      platforms.push({
        x: Math.random() * (c.width - 60),
        y: c.height - i * 70,
        w: 60, type: Math.random() < 0.2 ? 'moving' : 'normal'
      });
    }
    info.textContent = '✏️ Doodle Jump | ←→ 移动 | 空格 开始';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    platforms.forEach(p => {
      const py = p.y - cam;
      if (py < -20 || py > c.height + 20) return;
      ctx.fillStyle = p.type === 'moving' ? '#ff6b6b' : '#6bcb77';
      ctx.fillRect(p.x, py, p.w, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(p.x+2, py+2, p.w-4, 4);
    });

    const py = playerY - cam;
    ctx.fillStyle = '#00d4ff';
    ctx.fillRect(playerX, py, PLAYER_W, PLAYER_H);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(playerX+6, py+6, 3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(playerX+18, py+6, 3, 0, Math.PI*2); ctx.fill();

    ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
    ctx.fillText(`🏆 ${Math.floor(score)}`, 10, 25);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('💀', c.width/2, c.height/2-20);
      ctx.fillText(`得分: ${Math.floor(score)}`, c.width/2, c.height/2+10);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+40);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
    }
  }

  let keys = {};
  function update() {
    if (gameOver || paused) return;

    playerVY += 0.3;
    playerY += playerVY;

    // Platforms
    platforms.forEach(p => {
      if (p.type === 'moving') p.x += Math.sin(Date.now() / 200 + p.y) * 0.5;
    });

    // Collision with platform
    if (playerVY >= 0) {
      for (let p of platforms) {
        if (playerY + PLAYER_H > p.y - cam && playerY + PLAYER_H < p.y - cam + 15 &&
            playerX + PLAYER_W > p.x && playerX < p.x + p.w) {
          if (playerY - cam < p.y - cam + 5) {
            playerVY = -8;
            if (Math.random() < 0.2) {
              // Scroll
            }
          }
        }
      }
    }

    // Camera
    if (playerY - cam < c.height / 3) {
      cam += (c.height/3 - (playerY - cam)) * 0.1;
      score = cam;
      if (Math.floor(score) % 100 === 0) {
        // Every 100 points, spawn more platforms
      }
    }

    // Generate platforms
    while (platforms.length > 0 && platforms[platforms.length-1].y - cam > c.height) platforms.pop();
    while (platforms.length < 10) {
      platforms.unshift({
        x: Math.random() * (c.width - 60),
        y: platforms.length > 0 ? platforms[0].y - 70 : c.height - 70,
        w: 50 + Math.random() * 30,
        type: Math.random() < 0.15 ? 'moving' : 'normal'
      });
    }

    // Move
    if (keys['ArrowLeft'] || keys['a']) playerX = Math.max(0, playerX - 4);
    if (keys['ArrowRight'] || keys['d']) playerX = Math.min(c.width - PLAYER_W, playerX + 4);

    // Fall off
    if (playerY - cam > c.height + 50 && gameOver === false) {
      gameOver = true;
      const finalScore = Math.floor(score);
      if (finalScore > highScore) { highScore = finalScore; localStorage.setItem(GID, highScore); }
    }

    draw();
  }

  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      paused = !paused; draw(); return;
    }
    keys[k] = e.type === 'keydown';
  }

  c.addEventListener('click', () => {
    if (gameOver) { init(); return; }
    if (paused) { paused = false; draw(); }
  });

  document.addEventListener('keydown', keyHandler);
  document.addEventListener('keyup', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m*0.6+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
