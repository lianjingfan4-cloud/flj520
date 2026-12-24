/* Rhythm Click (节奏点击) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'rhythm-click';
  c.width = 300; c.height = 300;

  let notes, score, highScore, combo, timeLeft, gameOver, running, noteTimer, keys = {};

  function init() {
    notes = [];
    score = 0; combo = 0;
    timeLeft = 60;
    gameOver = false; running = false;
    highScore = parseInt(localStorage.getItem(GID) || '0');
    info.textContent = '🎵 节奏点击 | 音符下落时点击 | 空格开始';
    draw();
  }

  function spawnNote() {
    if (gameOver || !running) return;
    const lanes = [40, 110, 180, 250];
    const lane = lanes[Math.floor(Math.random() * lanes.length)];
    notes.push({x: lane, y: 0, speed: 3, alive: true});
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);

    // Lane lines
    ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(i*75, 0); ctx.lineTo(i*75, c.height); ctx.stroke();
    }
    // Hit line
    ctx.strokeStyle = '#ffd93d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, c.height - 40); ctx.lineTo(c.width, c.height - 40); ctx.stroke();

    // Notes
    notes.forEach(n => {
      if (n.alive) {
        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath(); ctx.arc(n.x, n.y, 12, 0, Math.PI*2); ctx.fill();
      }
    });

    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.textAlign = 'start';
    ctx.fillText(`🎯 ${score}`, 10, 20);
    ctx.fillText(`🔥 ${combo}`, c.width - 60, 20);
    ctx.fillText(`⏱ ${timeLeft}s`, c.width/2 - 25, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText(`⏰ 分数: ${score}`, c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    }
  }

  function handleClick(e) {
    if (gameOver) return;
    if (!running) { running = true; startGame(); return; }
    const rect = c.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (c.width / rect.width);
    const y = (e.clientY - rect.top) * (c.height / rect.height);

    // Hit check
    let hit = false;
    for (let n of notes) {
      if (!n.alive) continue;
      if (Math.abs(x - n.x) < 30 && Math.abs(y - (c.height - 40)) < 50) {
        n.alive = false;
        score += 10 + combo * 2;
        combo++;
        if (score > highScore) highScore = score;
        hit = true;
        break;
      }
    }
    if (!hit) combo = 0;
    info.textContent = `🎵 节奏点击 | 分数: ${score} | 连击: ${combo}`;
    draw();
  }

  function startGame() {
    notes = [];
    score = 0; combo = 0; timeLeft = 60;
    if (noteTimer) clearInterval(noteTimer);
    noteTimer = setInterval(spawnNote, 800);
    const gameTimer = setInterval(() => {
      if (gameOver) { clearInterval(gameTimer); return; }
      timeLeft--;
      if (timeLeft <= 0) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        info.textContent = `⏰ 时间到! 分数: ${score} | 最高: ${highScore}`;
        clearInterval(gameTimer);
      }
    }, 1000);
  }

  function update() {
    if (gameOver || !running) return;
    notes.forEach(n => {
      if (n.alive) {
        n.y += n.speed;
        if (n.y > c.height) { n.alive = false; combo = 0; }
      }
    });
    draw();
  }

  c.addEventListener('click', handleClick);
  document.addEventListener('keydown', function(e) { if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); if (gameOver) { clearInterval(noteTimer); init(); } } });
  function resize() { const m = Math.min(window.innerWidth - 20, 400); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
