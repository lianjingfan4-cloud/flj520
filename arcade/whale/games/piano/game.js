/* Piano Tiles (钢琴块) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'piano';
  c.width = 200; c.height = 500;
  const COLS = 4, CELL = c.width / COLS;

  let tiles, score, highScore, gameOver, paused, speed;

  function init() {
    tiles = [];
    score = 0;
    speed = 3;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false; paused = true;

    for (let i = 0; i < 20; i++) {
      const col = Math.floor(Math.random() * COLS);
      tiles.push({col, y: -i * 120 + 500});
    }
    info.textContent = '🎹 钢琴块 | 点击黑色块 | 空格开始';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    tiles.forEach(t => {
      if (t.y < -100 || t.y > c.height + 50) return;
      ctx.fillStyle = '#fff'; ctx.fillRect(t.col * CELL, t.y, CELL-2, 120);
    });
    // Missed tiles indicator
    ctx.fillStyle = '#333';
    for (let i = 0; i < COLS; i++) ctx.fillRect(i*CELL, c.height-20, CELL-2, 20);

    ctx.fillStyle = '#fff'; ctx.font = '14px Arial';
    ctx.fillText(`🎵 ${Math.floor(score)}`, 10, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#00d4ff'; ctx.font = '20px Arial'; ctx.textAlign = 'center';
      ctx.fillText('🎹 钢琴块', c.width/2, c.height/2-10);
      ctx.fillText('点击开始', c.width/2, c.height/2+20);
    }
  }

  function handleClick(e) {
    if (gameOver) return;
    if (paused) { paused = false; draw(); return; }

    const rect = c.getBoundingClientRect();
    const col = Math.floor((e.clientX - rect.left) * (c.width / rect.width) / CELL);
    const y = (e.clientY - rect.top) * (c.height / rect.height);

    // Check if clicked on tile
    let hit = false;
    for (let i = tiles.length - 1; i >= 0; i--) {
      const t = tiles[i];
      if (t.col === col && y >= t.y && y <= t.y + 120) {
        tiles.splice(i, 1);
        score++;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        if (Math.floor(score) % 10 === 0) speed += 0.5;
        // Add new tile at top
        tiles.unshift({col: Math.floor(Math.random() * COLS), y: tiles[0] ? tiles[0].y - 120 : -120});
        hit = true;
        break;
      }
    }
    if (!hit) {
      gameOver = true;
      if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
    }
    draw();
  }

  function update() {
    if (gameOver || paused) return;
    tiles.forEach(t => t.y += speed);
    // Check missed
    tiles.forEach(t => {
      if (t.y > c.height) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
      }
    });
    draw();
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); if (gameOver) init(); else { paused = !paused; draw(); } }
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 300); c.style.width = m*0.4+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
