(function() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const infoEl = document.getElementById('info');
  const GAME_ID = 'tetris';

  // Grid: 10 cols x 20 rows
  const COLS = 10;
  const ROWS = 20;
  const BLOCK = 30; // logical pixel per cell
  
  // Since canvas is likely 300x300, we compute scale to fit
  const TETRIS_W = COLS * 15;
  const TETRIS_H = ROWS * 15;
  canvas.width = 200;
  canvas.height = 400;

  // The 7 tetrominoes
  const SHAPES = {
    I: { color: '#00f0f0', matrix: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    O: { color: '#f0f000', matrix: [[1,1],[1,1]] },
    T: { color: '#a000f0', matrix: [[0,1,0],[1,1,1],[0,0,0]] },
    S: { color: '#00f000', matrix: [[0,1,1],[1,1,0],[0,0,0]] },
    Z: { color: '#f00000', matrix: [[1,1,0],[0,1,1],[0,0,0]] },
    J: { color: '#0000f0', matrix: [[1,0,0],[1,1,1],[0,0,0]] },
    L: { color: '#f0a000', matrix: [[0,0,1],[1,1,1],[0,0,0]] }
  };
  const SHAPE_KEYS = ['I','O','T','S','Z','J','L'];

  let board;
  let current;
  let nextKey;
  let score;
  let lines;
  let level;
  let highScore;
  let running;
  let paused;
  let gameOver;
  let dropTimer;
  let lastTime;
  let holdKeyCooldown = {};

  function loadHighScore() {
    try {
      const v = localStorage.getItem('tetris_high_score');
      highScore = v ? parseInt(v, 10) : 0;
    } catch(e) { highScore = 0; }
  }

  function saveHighScore() {
    try {
      localStorage.setItem('tetris_high_score', JSON.stringify(highScore));
    } catch(e) {}
  }

  function updateInfo() {
    const state = gameOver ? 'Game Over' : (!running ? 'Ready' : (paused ? 'Paused' : 'Playing'));
    infoEl.textContent = GAME_ID.toUpperCase() + ' - Score: ' + score + ' | Level: ' + level + ' | Lines: ' + lines + ' | High: ' + highScore + ' | ' + state + ' | Space: Pause/Start | \u2190\u2192 Move | \u2193 Drop | \u2191 Rotate';
  }

  function resetBoard() {
    board = [];
    for (let r = 0; r < ROWS; r++) {
      board.push(new Array(COLS).fill(null));
    }
  }

  function newPiece() {
    const key = nextKey;
    nextKey = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
    const shape = SHAPES[key];
    const matrix = shape.matrix.map(row => row.slice());
    return {
      matrix: matrix,
      color: shape.color,
      x: Math.floor((COLS - matrix[0].length) / 2),
      y: 0
    };
  }

  function collides(piece, dx, dy, rmatrix) {
    const m = rmatrix || piece.matrix;
    for (let r = 0; r < m.length; r++) {
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const nx = piece.x + c + dx;
        const ny = piece.y + r + dy;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  }

  function rotateMatrix(m) {
    const N = m.length;
    const res = [];
    for (let i = 0; i < N; i++) {
      const row = [];
      for (let j = 0; j < m[0].length; j++) {
        row.push(m[m[0].length - 1 - j][i]);
      }
      res.push(row);
    }
    return res;
  }

  function rotate(piece) {
    const m = rotateMatrix(piece.matrix);
    if (!collides(piece, 0, 0, m)) {
      piece.matrix = m;
    }
  }

  function lock() {
    for (let r = 0; r < current.matrix.length; r++) {
      for (let c = 0; c < current.matrix[r].length; c++) {
        if (current.matrix[r][c]) {
          const y = current.y + r;
          const x = current.x + c;
          if (y < 0) {
            endGame();
            return;
          }
          board[y][x] = current.color;
        }
      }
    }
    clearLines();
    current = newPiece();
    if (collides(current, 0, 0)) {
      endGame();
    }
  }

  function clearLines() {
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(cell => cell !== null)) {
        board.splice(r, 1);
        board.unshift(new Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      const pts = [0,100,300,500,800][cleared] || 1000;
      score += pts * level;
      lines += cleared;
      const newLevel = Math.floor(lines / 10) + 1;
      if (newLevel !== level) {
        level = newLevel;
      }
      if (score > highScore) {
        highScore = score;
        saveHighScore();
      }
    }
  }

  function spawn() {
    current = newPiece();
    if (collides(current, 0, 0)) {
      endGame();
    }
  }

  function endGame() {
    gameOver = true;
    running = false;
    updateInfo();
  }

  function drop() {
    if (!running || paused || gameOver) return;
    if (!collides(current, 0, 1)) {
      current.y++;
      score += 1;
    } else {
      lock();
    }
  }

  function hardDrop() {
    if (!running || paused || gameOver) return;
    while (!collides(current, 0, 1)) {
      current.y++;
      score += 2;
    }
    lock();
    dropTimer = 0;
  }

  function startGame() {
    resetBoard();
    score = 0;
    lines = 0;
    level = 1;
    gameOver = false;
    running = true;
    paused = false;
    nextKey = SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
    spawn();
    lastTime = performance.now();
    dropTimer = 0;
    updateInfo();
  }

  function getSpeed() {
    return Math.max(80, 800 - (level - 1) * 70);
  }

  function draw() {
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const cw = canvas.width / COLS;
    const ch = canvas.height / ROWS;

    // Grid lines
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, canvas.height);
      ctx.stroke();
    }
    for (let r = 1; r < ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(canvas.width, r * ch);
      ctx.stroke();
    }

    // Placed blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          drawBlock(c, r, board[r][c], cw, ch);
        }
      }
    }

    // Current piece
    if (current && running && !gameOver) {
      for (let r = 0; r < current.matrix.length; r++) {
        for (let c = 0; c < current.matrix[r].length; c++) {
          if (current.matrix[r][c]) {
            const x = current.x + c;
            const y = current.y + r;
            if (y >= 0) {
              drawBlock(x, y, current.color, cw, ch);
            }
          }
        }
      }
    }

    // Overlays
    if (!running) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(gameOver ? 'GAME OVER' : 'TETRIS', canvas.width/2, canvas.height/2 - 10);
      ctx.font = '14px sans-serif';
      ctx.fillText(gameOver ? 'Press Space to restart' : 'Press Space to start', canvas.width/2, canvas.height/2 + 20);
    } else if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', canvas.width/2, canvas.height/2);
    }

    ctx.textAlign = 'start';
  }

  function drawBlock(c, r, color, cw, ch) {
    ctx.fillStyle = color;
    ctx.fillRect(c * cw, r * ch, cw, ch);
    ctx.strokeStyle = 'rgba(0,0,0,0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(c * cw, r * ch, cw, ch);
    // highlight
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(c * cw + 2, r * ch + 2, cw - 4, 4);
  }

  function gameLoop(t) {
    if (running && !paused && !gameOver) {
      const dt = t - lastTime;
      lastTime = t;
      dropTimer += dt;
      if (dropTimer >= getSpeed()) {
        dropTimer = 0;
        drop();
      }
    }
    draw();
    requestAnimationFrame(gameLoop);
  }

  function keyHandler(e) {
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'spacebar') {
      e.preventDefault();
      if (gameOver || !running) {
        startGame();
      } else {
        paused = !paused;
        if (!paused) lastTime = performance.now();
      }
      updateInfo();
      return;
    }
    if (!running || paused || gameOver) return;
    if (e.repeat) return;
    if (key === 'arrowleft') {
      if (!collides(current, -1, 0)) { current.x--; }
    } else if (key === 'arrowright') {
      if (!collides(current, 1, 0)) { current.x++; }
    } else if (key === 'arrowdown') {
      drop();
    } else if (key === 'arrowup') {
      rotate(current);
    }
  }

  function touchHandler(e) {
    e.preventDefault();
    if (!running || paused || gameOver) return;
    const swipes = { left: false, right: false, up: false, down: false };
    // minimal swipe detection
    touchStart = touchStart || null;
  }

  function setupTouch() {
    let startX = 0, startY = 0, touchTime = 0;
    canvas.addEventListener('touchstart', function(e) {
      e.preventDefault();
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      touchTime = Date.now();
    });
    canvas.addEventListener('touchend', function(e) {
      e.preventDefault();
      if (touchTime === 0) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - startX;
      const dy = t.clientY - startY;
      const adx = Math.abs(dx), ady = Math.abs(dy);
      if (Math.max(adx, ady) < 15) {
        // tap = rotate
        if (running && !paused && !gameOver) rotate(current);
      } else if (adx > ady) {
        if (dx > 0 && running && !paused && !gameOver && !collides(current, 1, 0)) current.x++;
        if (dx < 0 && running && !paused && !gameOver && !collides(current, -1, 0)) current.x--;
      } else {
        if (dy > 0) { if (running && !paused && !gameOver) drop(); }
        if (dy < 0) { if (running && !paused && !gameOver) hardDrop(); }
      }
      touchTime = 0;
    });
  }

  // Pointer/mouse support for pause (click canvas to pause)
  canvas.addEventListener('click', function(e) {
    if (running && !gameOver) {
      // ignore clicks when play started; allow click to pause
    }
  });

  document.addEventListener('keydown', keyHandler);
  setupTouch();

  function resize() {
    const maxW = Math.min(window.innerWidth - 20, 500);
    const ratio = canvas.height / canvas.width; // 2.0
    canvas.style.width = maxW + 'px';
    canvas.style.height = (maxW * ratio) + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  loadHighScore();
  startGame();
  requestAnimationFrame(gameLoop);
})();
