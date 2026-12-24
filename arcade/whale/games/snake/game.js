/* Snake Game */
(function() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const msgEl = document.getElementById('message');

  const SIZE = 20;
  const COLS = 20;
  const ROWS = 20;
  const GAME_ID = 'snake';

  let snake, dir, nextDir, food, score, highScore, gameOver, paused, win, loop;

  function init() {
    snake = [{x:10, y:10}, {x:9, y:10}, {x:8, y:10}];
    dir = {x:1, y:0};
    nextDir = {x:1, y:0};
    score = 0;
    gameOver = false;
    paused = true;
    win = false;
    highScore = parseInt(localStorage.getItem('highscore_' + GAME_ID) || '0');
    spawnFood();
    updateScore();
    msgEl.textContent = '按空格开始 | 方向键/WASD 控制';
    draw();
  }

  function spawnFood() {
    let pos;
    do {
      pos = {x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS)};
    } while (snake.some(s => s.x === pos.x && s.y === pos.y));
    food = pos;
  }

  function updateScore() {
    scoreEl.textContent = `分数: ${score} | 最高: ${highScore}`;
  }

  function draw() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Snake
    snake.forEach((seg, i) => {
      const ratio = 1 - (i / snake.length) * 0.5;
      ctx.fillStyle = `rgb(0, ${Math.floor(180 + 75 * ratio)}, ${Math.floor(100 + 155 * ratio)})`;
      ctx.fillRect(seg.x * SIZE + 1, seg.y * SIZE + 1, SIZE - 2, SIZE - 2);
    });

    // Food
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(food.x * SIZE + SIZE/2, food.y * SIZE + SIZE/2, SIZE/2 - 3, 0, Math.PI * 2);
    ctx.fill();

    // Grid
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * SIZE, 0); ctx.lineTo(i * SIZE, canvas.height); ctx.stroke();
    }
    for (let i = 0; i <= ROWS; i++) {
      ctx.beginPath(); ctx.moveTo(0, i * SIZE); ctx.lineTo(canvas.width, i * SIZE); ctx.stroke();
    }

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = win ? '#ffd93d' : '#ff6b6b';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(win ? '🎉 你赢了!' : '💀 游戏结束', canvas.width/2, canvas.height/2 - 10);
      ctx.fillStyle = '#aaa';
      ctx.font = '14px monospace';
      ctx.fillText('按空格重新开始', canvas.width/2, canvas.height/2 + 20);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#00d4ff';
      ctx.font = 'bold 20px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('⏸ 暂停中', canvas.width/2, canvas.height/2);
    }
  }

  function tick() {
    if (gameOver || paused) return;

    dir = {x: nextDir.x, y: nextDir.y};
    const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

    // Wall wrap
    if (head.x < 0) head.x = COLS - 1;
    if (head.x >= COLS) head.x = 0;
    if (head.y < 0) head.y = ROWS - 1;
    if (head.y >= ROWS) head.y = 0;

    // Self collision
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
      gameOver = true;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('highscore_' + GAME_ID, highScore.toString());
        updateScore();
      }
      msgEl.textContent = '游戏结束! 按空格重新开始';
      draw();
      return;
    }

    snake.unshift(head);

    if (head.x === food.x && head.y === food.y) {
      score += 10;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('highscore_' + GAME_ID, highScore.toString());
      }
      updateScore();
      spawnFood();
      if (snake.length === COLS * ROWS) {
        win = true;
        gameOver = true;
        msgEl.textContent = '🎉 你赢了! 填满了整个画面!';
        draw();
        return;
      }
    } else {
      snake.pop();
    }

    draw();
  }

  function keyHandler(e) {
    const key = e.key;
    if (key === ' ' || key === 'Space') {
      e.preventDefault();
      if (gameOver) { init(); return; }
      paused = !paused;
      msgEl.textContent = paused ? '⏸ 暂停中' : '';
      draw();
      return;
    }
    if (paused || gameOver) return;

    const map = {
      'ArrowUp': {x:0,y:-1}, 'ArrowDown': {x:0,y:1},
      'ArrowLeft': {x:-1,y:0}, 'ArrowRight': {x:1,y:0},
      'w': {x:0,y:-1}, 's': {x:0,y:1},
      'a': {x:-1,y:0}, 'd': {x:1,y:0}
    };
    const nd = map[key];
    if (nd && (nd.x !== -dir.x || nd.y !== -dir.y)) {
      nextDir = nd;
    }
  }

  // Touch support
  let touchStart = null;
  canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    const t = e.touches[0];
    touchStart = {x: t.clientX, y: t.clientY};
    // Tap to start/pause
  });
  canvas.addEventListener('touchend', e => {
    if (!touchStart) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const absDx = Math.abs(dx), absDy = Math.abs(dy);

    if (absDx < 10 && absDy < 10) {
      // tap
      if (gameOver) { init(); return; }
      paused = !paused;
      msgEl.textContent = paused ? '⏸ 暂停中' : '';
      draw();
      return;
    }

    if (absDx > absDy) {
      nextDir = dx > 0 ? {x:1,y:0} : {x:-1,y:0};
    } else {
      nextDir = dy > 0 ? {x:0,y:1} : {x:0,y:-1};
    }
    if (paused && !gameOver) { paused = false; msgEl.textContent = ''; }
  });

  document.addEventListener('keydown', keyHandler);

  loop = setInterval(tick, 120);
  init();
})();
