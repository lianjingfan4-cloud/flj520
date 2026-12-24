/* Snake Battle (贪吃蛇对战) */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'snake-battle';
  c.width = 400; c.height = 400;
  const CELL = 20, COLS = 20, ROWS = 20;

  let snake1, snake2, food, dir1, dir2, gameOver, paused, running, score1, score2, powerUps;

  function init() {
    snake1 = [{x:5, y:10}];
    snake2 = [{x:14, y:10}];
    dir1 = {x:1, y:0};
    dir2 = {x:-1, y:0};
    score1 = 0; score2 = 0;
    powerUps = [];
    gameOver = false; paused = true; running = true;
    spawnFood();
    info.textContent = '🐍 蛇王争霸 | 蓝:WASD 红:方向键 | 空格开始';
    spawnPowerUp();
    draw();
  }

  function getRandomPos() {
    return {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS)
    };
  }

  function spawnFood() {
    let pos = getRandomPos();
    while (snake1.some(s => s.x === pos.x && s.y === pos.y) || snake2.some(s => s.x === pos.x && s.y === pos.y)) {
      pos = getRandomPos();
    }
    food = pos;
  }

  function spawnPowerUp() {
    if (powerUps.length < 2 && Math.random() < 0.005) {
      let pos = getRandomPos();
      while (snake1.some(s => s.x === pos.x && s.y === pos.y) || snake2.some(s => s.x === pos.x && s.y === pos.y) || (food.x === pos.x && food.y === pos.y)) {
        pos = getRandomPos();
      }
      powerUps.push({...pos, type: Math.random() < 0.5 ? 'grow' : 'slow', t: 300});
    }
  }

  function checkCollision(snake, food2) {
    return snake.some(s => s.x === food2.x && s.y === food2.y);
  }

  function selfCollide(snake) {
    for (let i = 3; i < snake.length; i++)
      if (snake[i].x === snake[0].x && snake[i].y === snake[0].y) return true;
    return false;
  }

  function moveSnake(snake, dir, enemy) {
    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};
    if (head.x < 0) head.x = COLS - 1;
    if (head.x >= COLS) head.x = 0;
    if (head.y < 0) head.y = ROWS - 1;
    if (head.y >= ROWS) head.y = 0;

    // Collision with self or enemy
    if (selfCollide(snake) || enemy.some(s => s.x === head.x && s.y === head.y)) {
      return false;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      spawnFood();
      return true;
    }
    snake.pop();
    return true;
  }

  function update() {
    if (gameOver || paused) return;

    // Parse AI or player input
    const ok1 = moveSnake(snake1, dir1, snake2);
    const ok2 = moveSnake(snake2, dir2, snake1);

    if (!ok1 || !ok2) {
      gameOver = true;
      info.textContent = '💥 撞车了! 按空格重新开始';
    }

    // Power ups
    powerUps.forEach((p, idx) => {
      if (p.x === snake1[0].x && p.y === snake1[0].y) {
        if (p.type === 'grow') snake1.push({...snake1[snake1.length-1]});
        powerUps.splice(idx, 1);
        score1 += 50;
      }
      if (p.x === snake2[0].x && p.y === snake2[0].y) {
        if (p.type === 'grow') snake2.push({...snake2[snake2.length-1]});
        powerUps.splice(idx, 1);
        score2 += 50;
      }
    });
    spawnPowerUp();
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
    const map = {
      'ArrowUp': () => { if (dir1.y !== 1) dir1 = {x:0,y:-1}; },
      'ArrowDown': () => { if (dir1.y !== -1) dir1 = {x:0,y:1}; },
      'ArrowLeft': () => { if (dir1.x !== 1) dir1 = {x:-1,y:0}; },
      'ArrowRight': () => { if (dir1.x !== -1) dir1 = {x:1,y:0}; },
      'w': () => { if (dir2.y !== 1) dir2 = {x:0,y:-1}; },
      's': () => { if (dir2.y !== -1) dir2 = {x:0,y:1}; },
      'a': () => { if (dir2.x !== 1) dir2 = {x:-1,y:0}; },
      'd': () => { if (dir2.x !== -1) dir2 = {x:1,y:0}; }
    };
    if (map[k]) map[k]();
  }

  function draw() {
    ctx.fillStyle = '#0f0f1a'; ctx.fillRect(0, 0, c.width, c.height);

    // Grid
    ctx.strokeStyle = '#1a1a2e'; ctx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i*CELL, 0); ctx.lineTo(i*CELL, c.height); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i*CELL); ctx.lineTo(c.width, i*CELL); ctx.stroke();
    }

    // Snake 1 (blue)
    ctx.fillStyle = '#3366ff';
    snake1.forEach(s => ctx.fillRect(s.x*CELL+1, s.y*CELL+1, CELL-2, CELL-2));

    // Snake 2 (red)
    ctx.fillStyle = '#ff4444';
    snake2.forEach(s => ctx.fillRect(s.x*CELL+1, s.y*CELL+1, CELL-2, CELL-2));

    // Food
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath(); ctx.arc(food.x*CELL+CELL/2, food.y*CELL+CELL/2, CELL/3, 0, Math.PI*2); ctx.fill();

    // Power ups
    powerUps.forEach(p => {
      ctx.fillStyle = p.type === 'grow' ? '#6bcb77' : '#9b59b6';
      ctx.beginPath();
      ctx.arc(p.x*CELL+CELL/2, p.y*CELL+CELL/2, CELL/3, 0, Math.PI*2);
      ctx.fill();
    });

    ctx.fillStyle = '#fff'; ctx.font = '16px monospace';
    ctx.fillText(`蓝:${score1} 红:${score2}`, 8, 20);
  }

  document.addEventListener('keydown', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 480); c.style.width = m+'px'; c.style.height = m+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  setInterval(update, 150);
})();
