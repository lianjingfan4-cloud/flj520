(function() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const infoEl = document.getElementById('info');
  const GAME_ID = '2048';

  const SIZE = 4;
  const CELLS = SIZE * SIZE;
  const PADDING = 8;
  const BG = '#bbada0';
  const EMPTY = '#cdc1b4';

  const TILE_COLORS = {
    2: '#eee4da', 4: '#ede0c8', 8: '#f2b179',
    16: '#f59563', 32: '#f67c5f', 64: '#f65e3b',
    128: '#edcf72', 256: '#edcc61', 512: '#edc850',
    1024: '#edc53f', 2048: '#edc22e', 4096: '#3c3a32',
    8192: '#3c3a32'
  };
  const TEXT_COLORS = {
    2: '#776e65', 4: '#776e65', 8: '#f9f6f2', 16: '#f9f6f2',
    32: '#f9f6f2', 64: '#f9f6f2', 128: '#f9f6f2', 256: '#f9f6f2',
    512: '#f9f6f2', 1024: '#f9f6f2', 2048: '#f9f6f2', 4096: '#f9f6f2',
    8192: '#f9f6f2'
  };

  canvas.width = 400;
  canvas.height = 400;

  let grid;
  let score;
  let highScore;
  let running;
  let gameOver;
  let won;
  let keepPlaying;
  let touchStartX, touchStartY;

  function loadHighScore() {
    try { highScore = parseInt(localStorage.getItem('2048_high_score'), 10) || 0; } catch(e) { highScore = 0; }
  }

  function saveHighScore() {
    try { localStorage.setItem('2048_high_score', JSON.stringify(highScore)); } catch(e) {}
  }

  function updateInfo() {
    const s = gameOver ? 'Game Over' : (!running ? 'Ready' : 'Playing');
    let msg = GAME_ID.toUpperCase() + ' - Score: ' + score + ' | High: ' + highScore + ' | ' + s;
    if (won && !keepPlaying) msg += ' | You won! Keep going?';
    msg += ' | Arrow keys or swipe | Space: restart';
    infoEl.textContent = msg;
  }

  function initGrid() {
    grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
    score = 0;
    gameOver = false;
    won = false;
    keepPlaying = false;
    running = true;
    addTile();
    addTile();
  }

  function addTile() {
    const empty = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) empty.push({ r, c });
      }
    }
    if (empty.length === 0) return;
    const pos = empty[Math.floor(Math.random() * empty.length)];
    grid[pos.r][pos.c] = Math.random() < 0.9 ? 2 : 4;
  }

  function slideRow(row) {
    // Remove zeros
    let arr = row.filter(v => v !== 0);
    let merged = false;
    let result = [];
    let added = 0;
    for (let i = 0; i < arr.length; i++) {
      if (i + 1 < arr.length && arr[i] === arr[i+1] && !merged) {
        const val = arr[i] * 2;
        result.push(val);
        score += val;
        i++;
        merged = true;
      } else {
        result.push(arr[i]);
        merged = false;
      }
    }
    while (result.length < SIZE) result.push(0);
    return result;
  }

  function rotateGrid(g) {
    const N = g.length;
    const ng = Array.from({ length: N }, () => new Array(N).fill(0));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        ng[c][N - 1 - r] = g[r][c];
      }
    }
    return ng;
  }

  function cloneGrid(g) {
    return g.map(row => row.slice());
  }

  function move(dir) {
    if (!running || gameOver) return;
    if (won && !keepPlaying) { keepPlaying = true; return; }
    let g = cloneGrid(grid);
    let r = 0;
    // rotate so we always slide left
    while (r < dir) {
      g = rotateGrid(g);
      r++;
    }
    let changed = false;
    for (let i = 0; i < SIZE; i++) {
      const newRow = slideRow(g[i]);
      for (let j = 0; j < SIZE; j++) {
        if (g[i][j] !== newRow[j]) changed = true;
      }
      g[i] = newRow;
    }
    if (!changed) return;
    // rotate back
    while (r < 4) {
      g = rotateGrid(g);
      r++;
    }
    grid = g;
    addTile();
    if (score > highScore) {
      highScore = score;
      saveHighScore();
    }
    checkWin();
    if (!canMove()) {
      gameOver = true;
    }
    updateInfo();
  }

  function checkWin() {
    if (won) return;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 2048) {
          won = true;
        }
      }
    }
  }

  function canMove() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return true;
        if (c + 1 < SIZE && grid[r][c] === grid[r][c+1]) return true;
        if (r + 1 < SIZE && grid[r][c] === grid[r+1][c]) return true;
      }
    }
    return false;
  }

  function resetGame() {
    initGrid();
    updateInfo();
  }

  function draw() {
    const w = canvas.width;
    const cellSize = (w - PADDING * 2) / SIZE;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, w, w);

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const val = grid[r][c];
        const x = PADDING + c * cellSize + 2;
        const y = PADDING + r * cellSize + 2;
        const size = cellSize - 4;
        ctx.fillStyle = val ? (TILE_COLORS[val] || '#3c3a32') : EMPTY;
        roundRect(x, y, size, size, 6);
        if (val) {
          ctx.fillStyle = TEXT_COLORS[val] || '#f9f6f2';
          let fontSize = size * 0.5;
          if (val >= 100) fontSize = size * 0.4;
          if (val >= 1000) fontSize = size * 0.3;
          ctx.font = 'bold ' + fontSize + 'px Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(val, x + size / 2, y + size / 2);
        }
      }
    }

    // Overlays
    if (!running) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, w, w);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 36px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(gameOver ? 'Game Over' : '2048', w/2, w/2 - 20);
      ctx.font = '16px Arial';
      ctx.fillText('Press Space to restart', w/2, w/2 + 20);
    } else if (won && !keepPlaying) {
      ctx.fillStyle = 'rgba(237,194,46,0.5)';
      ctx.fillRect(0, 0, w, w);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 40px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('You Win!', w/2, w/2);
      ctx.font = '16px Arial';
      ctx.fillText('Keep going or restart (Space)', w/2, w/2 + 30);
    }
    ctx.textAlign = 'start';
    ctx.textBaseline = 'alphabetic';
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fill();
  }

  function keyHandler(e) {
    const key = e.key;
    if (key === ' ') {
      e.preventDefault();
      resetGame();
      return;
    }
    if (key.startsWith('Arrow')) {
      e.preventDefault();
      const dirs = { ArrowUp: 1, ArrowRight: 2, ArrowDown: 3, ArrowLeft: 0 };
      if (dirs[key] !== undefined) {
        move(dirs[key]);
        draw();
      }
    }
  }

  // Touch
  function handleTouchStart(e) {
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
  }

  function handleTouchEnd(e) {
    if (touchStartX === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    const adx = Math.abs(dx), ady = Math.abs(dy);
    if (Math.max(adx, ady) < 20) return;
    if (adx > ady) {
      move(dx > 0 ? 2 : 0);
    } else {
      move(dy > 0 ? 3 : 1);
    }
    draw();
    touchStartX = touchStartY = null;
  }

  canvas.addEventListener('touchstart', handleTouchStart);
  canvas.addEventListener('touchend', handleTouchEnd);
  document.addEventListener('keydown', keyHandler);

  function resize() {
    const maxW = Math.min(window.innerWidth - 20, 400);
    canvas.style.width = maxW + 'px';
    canvas.style.height = maxW + 'px';
  }
  window.addEventListener('resize', resize);
  resize();

  loadHighScore();
  resetGame();

  function loop() {
    draw();
    requestAnimationFrame(loop);
  }
  loop();
})();
