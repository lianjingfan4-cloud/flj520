/* Racing Game (赛车) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'racing';
  c.width = 300; c.height = 500;

  let playerX, obstacles, score, highScore, speed, gameOver, paused, running;

  function init() {
    playerX = c.width/2 - 20;
    obstacles = [];
    score = 0; speed = 3;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true; running = true;
    info.textContent = '🏎️ 赛车 | ←→ 移动 | 空格 开始/暂停';
    draw();
  }

  function draw() {
    // Road
    ctx.fillStyle = '#333'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#fff'; ctx.setLineDash([20,20]);
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(c.width/2, 0); ctx.lineTo(c.width/2, c.height); ctx.stroke();
    ctx.setLineDash([]);

    // Road edges
    ctx.fillStyle = '#555'; ctx.fillRect(0, 0, 8, c.height);
    ctx.fillRect(c.width-8, 0, 8, c.height);

    // Player car
    ctx.fillStyle = '#00d4ff';
    ctx.fillRect(playerX, c.height - 80, 40, 70);
    ctx.fillStyle = '#0f0f1a';
    ctx.fillRect(playerX+8, c.height-70, 8, 8);
    ctx.fillRect(playerX+24, c.height-70, 8, 8);

    // Obstacles (other cars)
    obstacles.forEach(o => {
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(o.x, o.y, 40, 70);
      ctx.fillStyle = '#ffd93d';
      ctx.fillRect(o.x+8, o.y+10, 8, 8);
      ctx.fillRect(o.x+24, o.y+10, 8, 8);
    });

    ctx.fillStyle = '#fff'; ctx.font = '18px Arial';
    ctx.fillText(`🏎️ ${Math.floor(score)}`, 10, 30);
    ctx.fillText(`🏆 ${highScore}`, c.width-90, 30);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('💥 撞车!', c.width/2, c.height/2-10);
      ctx.fillStyle = '#aaa'; ctx.font = '16px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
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

    if (keys['ArrowLeft'] || keys['a']) playerX = Math.max(8, playerX - 4);
    if (keys['ArrowRight'] || keys['d']) playerX = Math.min(c.width-48, playerX + 4);

    // Spawn
    if (Math.random() < 0.02) {
      obstacles.push({x: 8 + Math.random() * (c.width-56), y: -70});
    }

    // Move
    obstacles.forEach(o => o.y += speed);
    obstacles = obstacles.filter(o => o.y < c.height);

    // Collision
    for (let o of obstacles) {
      if (o.y + 70 > c.height - 80 && o.y < c.height - 10 &&
          o.x < playerX + 40 && o.x + 40 > playerX) {
        gameOver = true;
        const finalScore = Math.floor(score);
        if (finalScore > highScore) { highScore = finalScore; localStorage.setItem(GID, highScore); }
        info.textContent = `💥 得分: ${finalScore} | 最高: ${highScore}`;
      }
    }

    score += 0.1;
    if (Math.floor(score) % 100 === 0 && score > 0) speed += 0.2;
    draw();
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
