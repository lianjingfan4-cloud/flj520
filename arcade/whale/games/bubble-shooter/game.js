/* Bubble Shooter (泡泡龙) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'bubble-shooter';
  c.width = 320; c.height = 400;
  const BUBBLE_R = 14;
  const COLS = 11;
  const COLORS = ['#ff6b6b','#ffd93d','#6bcb77','#54a0ff','#ff9f43','#9b59b6'];

  let bubbles, currentBubble, aimAngle, score, highScore, gameOver, level;

  function init() {
    bubbles = [];
    level = 1;
    for (let r = 0; r < 6; r++) for (let c2 = 0; c2 < COLS; c2++) {
      if (r % 2 === 1 && c2 === COLS-1) continue;
      bubbles.push({
        x: c2 * BUBBLE_R * 2 + BUBBLE_R + (r % 2 === 1 ? BUBBLE_R : 0),
        y: r * BUBBLE_R * 1.7 + BUBBLE_R + 20,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        r: r, c: c2, alive: true
      });
    }
    score = 0; highScore = parseInt(localStorage.getItem(GID) || '0');
    gameOver = false;
    aimAngle = 0;
    spawnBubble();
    info.textContent = '🫧 泡泡龙 | 点击发射 | 空格重开';
    draw();
  }

  function spawnBubble() {
    currentBubble = {
      x: c.width/2, y: c.height - 30,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      vx: 0, vy: 0, flying: false
    };
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);
    bubbles.filter(b => b.alive).forEach(b => {
      ctx.beginPath(); ctx.arc(b.x, b.y, BUBBLE_R, 0, Math.PI*2);
      ctx.fillStyle = b.color; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.stroke();
    });
    if (currentBubble) {
      ctx.beginPath(); ctx.arc(currentBubble.x, currentBubble.y, BUBBLE_R, 0, Math.PI*2);
      ctx.fillStyle = currentBubble.color; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    ctx.fillStyle = '#fff'; ctx.font = '16px Arial';
    ctx.fillText(`分数: ${score}`, 10, 20);
  }

  function fire(e) {
    if (gameOver || !currentBubble || currentBubble.flying) return;
    const rect = c.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (c.width / rect.width);
    const my = (e.clientY - rect.top) * (c.height / rect.height);
    const dx = mx - currentBubble.x, dy = my - currentBubble.y;
    const len = Math.sqrt(dx*dx + dy*dy);
    currentBubble.vx = dx/len * 6;
    currentBubble.vy = dy/len * 6;
    currentBubble.flying = true;
  }

  function update() {
    if (!currentBubble || !currentBubble.flying || gameOver) return;
    currentBubble.x += currentBubble.vx;
    currentBubble.y += currentBubble.vy;
    if (currentBubble.x < BUBBLE_R || currentBubble.x > c.width - BUBBLE_R) { currentBubble.vx = -currentBubble.vx; }
    if (currentBubble.y < 20) {
      // Stick
      const nx = currentBubble.x;
      const row = Math.floor(currentBubble.y / (BUBBLE_R * 1.7));
      let col = Math.floor(nx / (BUBBLE_R * 2));
      if (row % 2 === 1) col = Math.floor((nx - BUBBLE_R) / (BUBBLE_R * 2));
      
      bubbles.push({
        x: currentBubble.x, y: Math.max(20, currentBubble.y),
        color: currentBubble.color, alive: true
      });

      // Check matching
      const matches = findAdjacent(bubbles.length - 1);
      if (matches.length >= 3) {
        matches.forEach(i => { bubbles[i].alive = false; score += 10; });
        removeFloating();
      }

      spawnBubble();
      if (bubbles.filter(b => b.alive).length > 60) {
        gameOver = true;
        if (score > highScore) { highScore = score; localStorage.setItem(GID, highScore); }
        info.textContent = `💀 游戏结束！分数: ${score}`;
      }
    }
    draw();
  }

  function findAdjacent(idx) {
    const b = bubbles[idx];
    if (!b || !b.alive) return [];
    const visited = new Set();
    const same = [];
    const stack = [idx];
    while (stack.length > 0) {
      const i = stack.pop();
      if (visited.has(i)) continue;
      visited.add(i);
      const bb = bubbles[i];
      if (bb && bb.alive && bb.color === b.color) {
        same.push(i);
        bubbles.forEach((other, j) => {
          if (!other.alive || j === i || other.color !== b.color) return;
          const dist = Math.sqrt((bb.x-other.x)**2 + (bb.y-other.y)**2);
          if (dist < BUBBLE_R * 2.5) stack.push(j);
        });
      }
    }
    return same;
  }

  function removeFloating() {
    const topBubbles = bubbles.filter(b => b.alive && b.y < 40);
    const connected = new Set();
    topBubbles.forEach(tb => {
      bubbles.forEach((b, i) => {
        if (b.alive) {
          const dist = Math.sqrt((tb.x-b.x)**2 + (tb.y-b.y)**2);
          if (dist < BUBBLE_R * 3) connected.add(i);
        }
      });
    });
    bubbles.forEach((b, i) => {
      if (b.alive && !connected.has(i)) { b.alive = false; score += 5; }
    });
  }

  function keyHandler(e) {
    if (e.key === ' ' || e.key === 'Space') { e.preventDefault(); init(); }
  }

  c.addEventListener('click', fire);
  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 450); c.style.width = m+'px'; c.style.height = m*1.25+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 16);
})();
