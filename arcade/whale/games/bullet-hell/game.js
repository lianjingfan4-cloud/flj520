/* Bullet Hell (弹幕) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'bullet-hell';
  c.width = 300; c.height = 400;

  let playerX, playerY, bullets, enemies, score, highScore, lives, gameOver, paused, running;

  function init() {
    playerX = c.width/2; playerY = c.height - 50;
    bullets = [];
    enemies = [];
    score = 0; lives = 3;
    gameOver = false; paused = true; running = true;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    info.textContent = '💫 弹幕 | ←→ 移动 空格射击 | 按空格 开始/暂停';
    draw();
  }

  function update() {
    if (gameOver || paused) return;

    // Spawn enemies
    if (Math.random() < 0.02) {
      enemies.push({x: Math.random() * (c.width - 30), y: 0, vx: (Math.random()-0.5)*2, vy: 2});
    }

    // Move enemies
    enemies.forEach(e => {
      e.x += e.vx; e.y += e.vy;
      if (e.x < 0 || e.x > c.width - 30) e.vx = -e.vx;
    });

    // Collision with player
    enemies.forEach(e => {
      if (Math.abs(e.x + 15 - playerX) < 20 && Math.abs(e.y + 15 - playerY) < 20) {
        lives--;
        enemies.splice(enemies.indexOf(e), 1);
        if (lives <= 0) {
          gameOver = true;
          if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
          info.textContent = `💀 游戏结束! 分数: ${score}`;
        }
      }
    });
    draw();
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
    if (k === 'ArrowLeft' || k === 'a') playerX = Math.max(15, playerX - 5);
    if (k === 'ArrowRight' || k === 'd') playerX = Math.min(c.width - 15, playerX + 5);
    if (k === 'f' || k === 'F') {
      // Shoot
      bullets.push({x: playerX, y: playerY - 20, vy: -5});
    }
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    // Bullets
    ctx.fillStyle = '#ffff00';
    bullets.forEach(b => { b.y += b.vy; ctx.fillRect(b.x - 2, b.y - 5, 4, 10); });
    bullets = bullets.filter(b => b.y > 0);
    // Enemies
    ctx.fillStyle = '#ff6b6b';
    enemies.forEach(e => { ctx.fillRect(e.x, e.y, 30, 30); });
    // Player
    ctx.fillStyle = '#00d4ff';
    ctx.beginPath();
    ctx.moveTo(playerX, playerY - 25);
    ctx.lineTo(playerX - 15, playerY + 15);
    ctx.lineTo(playerX + 15, playerY + 15);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '16px monospace';
    ctx.fillText(`得分: ${Math.floor(score)} ♥${lives}`, 5, 20);
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m*0.75+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
