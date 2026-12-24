/* Dino Run (Chrome Dino) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'dino-run';
  c.width = 600; c.height = 200;
  const GROUND_Y = 160;
  const DINO_W = 30, DINO_H = 40;

  let dinoY, dinoVY, jumping, ducking, obstacles, score, highScore, gameOver, paused, running, speed, groundX;

  function init() {
    dinoY = GROUND_Y - DINO_H;
    dinoVY = 0; jumping = false; ducking = false;
    obstacles = [];
    score = 0; speed = 6; groundX = 0;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true; running = true;
    info.textContent = '🦖 跑酷 | 按空格开始 | ↑/空格跳跃';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);

    // Ground
    ctx.fillStyle = '#333';
    ctx.fillRect(0, GROUND_Y, c.width, 4);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 1;
    for (let x = -(groundX % 30); x < c.width; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, GROUND_Y+6); ctx.lineTo(x+15, GROUND_Y+6); ctx.stroke();
    }

    // Dino
    ctx.fillStyle = '#6bcb77';
    ctx.fillRect(20, dinoY, DINO_W, DINO_H);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(30, dinoY+8, 4, 0, Math.PI*2); ctx.fill();

    // Obstacles
    ctx.fillStyle = '#ff6b6b';
    for (let o of obstacles) {
      if (o.type === 'cactus') ctx.fillRect(o.x, GROUND_Y - o.h, o.w, o.h);
      else ctx.fillRect(o.x, GROUND_Y - 40, o.w, 40);
    }

    // Score
    ctx.fillStyle = '#aaa'; ctx.font = '14px monospace';
    ctx.fillText(`分数: ${Math.floor(score)}`, c.width - 120, 20);
    ctx.fillText(`🏆 ${highScore}`, c.width - 120, 38);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', c.width/2, c.height/2 - 10);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2 + 20);
      ctx.textAlign = 'start';
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
      ctx.fillText('按空格开始', c.width/2, c.height/2);
      ctx.textAlign = 'start';
    }

    if (running && !paused && !gameOver) {
      score += 0.1;
      if (Math.floor(score) % 100 === 0 && Math.floor(score) > 0) speed += 0.3;
    }
  }

  function spawnObstacle() {
    if (gameOver || paused) return;
    if (obstacles.length > 0 && obstacles[obstacles.length-1].x > c.width - 200) return;
    if (Math.random() > 0.01) return;
    const w = 15 + Math.random() * 15;
    const h = 30 + Math.random() * 20;
    obstacles.push({x: c.width, w, h, type: 'cactus'});
  }

  function update() {
    if (gameOver || paused) return;

    groundX += speed;

    // Jump physics
    if (jumping) {
      dinoVY += 0.5;
      dinoY += dinoVY;
      if (dinoY >= GROUND_Y - DINO_H) { dinoY = GROUND_Y - DINO_H; jumping = false; dinoVY = 0; }
    }

    // Obstacles
    spawnObstacle();
    for (let i = obstacles.length - 1; i >= 0; i--) {
      obstacles[i].x -= speed;
      if (obstacles[i].x + obstacles[i].w < 0) obstacles.splice(i, 1);
    }

    // Collision
    for (let o of obstacles) {
      if (20 + DINO_W > o.x && 20 < o.x + o.w && dinoY + DINO_H > GROUND_Y - o.h) {
        gameOver = true;
        const finalScore = Math.floor(score);
        if (finalScore > highScore) { highScore = finalScore; localStorage.setItem(GID, highScore); }
        info.textContent = `💀 得分: ${finalScore} | 最高: ${highScore}`;
        draw();
        return;
      }
    }

    // Speed score milestone
    const s = Math.floor(score);
    if (s > 0 && s % 100 === 0) {
      info.textContent = `🦖 跑酷 | 时速: ${Math.floor(speed*10)}km/h`;
    }

    draw();
  }

  function jump() {
    if (gameOver) return;
    if (!jumping && dinoY >= GROUND_Y - DINO_H - 1) {
      jumping = true; dinoVY = -9;
    }
  }

  function keyHandler(e) {
    const k = e.key;
    if (k === ' ' || k === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      if (paused) { paused = false; return; }
      jump(); return;
    }
    if (k === 'ArrowUp') { e.preventDefault(); if (!paused && !gameOver) jump(); }
    if (paused || gameOver) return;
    if (k === 'ArrowDown') ducking = true;
  }

  function keyUpHandler(e) {
    if (e.key === 'ArrowDown') ducking = false;
  }

  // Touch
  c.addEventListener('click', () => {
    if (gameOver) { init(); return; }
    if (paused) { paused = false; return; }
    jump();
  });

  document.addEventListener('keydown', keyHandler);
  document.addEventListener('keyup', keyUpHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 640); c.style.width = m+'px'; c.style.height = m/3+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
