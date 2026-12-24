/* Bomberman */
(function() {
  const c = document.getElementById('game');
  const ctx = c.getContext('2d');
  const info = document.getElementById('info');
  const GID = 'bomberman';
  c.width = 480; c.height = 360;
  const COLS = 16, ROWS = 12, CELL = c.width / COLS;

  let grid, playerX, playerY, enemies, bombs, explosions, keys, gameOver, paused, running, score, time, level;

  function makeGrid() {
    const g = Array(ROWS).fill().map(() => Array(COLS).fill(0));
    for (let r = 0; r < ROWS; r++)
      for (let c2 = 0; c2 < COLS; c2++) {
        if (r === 0 || c2 === 0 || r === ROWS-1 || c2 === COLS-1) g[r][c2] = 1;
        else if (r % 2 === 0 && c2 % 2 === 0) g[r][c2] = 1;
        else if (Math.random() < 0.15) g[r][c2] = 2;
      }
    g[1][1] = 0; g[1][2] = 0; g[2][1] = 0;
    return g;
  }

  function init() {
    grid = makeGrid();
    playerX = 1; playerY = 1;
    enemies = [
      {x: 13, y: 9, dx: -1, dy: 0},
      {x: 14, y: 10, dx: 0, dy: -1},
      {x: 5, y: 8, dx: -1, dy: 0}
    ];
    bombs = [];
    explosions = [];
    keys = {};
    gameOver = false; paused = true;
    score = 0; time = 0;
    info.textContent = '💥 炸弹人 | 移动：←→↑↓ 放炸弹：空格 | 消灭敌人！';
    draw();
  }

  function draw() {
    ctx.fillStyle = '#2a2a3e'; ctx.fillRect(0, 0, c.width, c.height);
    for (let r = 0; r < ROWS; r++)
      for (let c2 = 0; c2 < COLS; c2++) {
        const x = c2*CELL, y = r*CELL;
        if (grid[r][c2] === 1) { ctx.fillStyle = '#666'; ctx.fillRect(x, y, CELL, CELL); }
        else if (grid[r][c2] === 2) {
          ctx.fillStyle = '#8B4513'; ctx.fillRect(x+2, y+2, CELL-4, CELL-4);
          ctx.fillStyle = '#6B3410'; ctx.fillRect(x+6, y+6, CELL-12, CELL-12);
        } else {
          ctx.fillStyle = '#222'; ctx.fillRect(x, y, CELL, CELL);
        }
      }

    // Bombs
    ctx.fillStyle = '#111';
    bombs.forEach(b => { ctx.beginPath(); ctx.arc(b.x*CELL+CELL/2, b.y*CELL+CELL/2, CELL/3, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#ff3d3d'; ctx.font = '14px Arial'; ctx.textAlign = 'center'; ctx.fillText('💣', b.x*CELL+CELL/2, b.y*CELL+CELL/2+4); ctx.fillStyle = '#111'; });

    // Explosions
    explosions.forEach(e => {
      ctx.fillStyle = '#ffd93d';
      ctx.beginPath(); ctx.arc(e.x*CELL+CELL/2, e.y*CELL+CELL/2, CELL/2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath(); ctx.arc(e.x*CELL+CELL/2, e.y*CELL+CELL/2, CELL/4, 0, Math.PI*2); ctx.fill();
    });

    // Enemies
    ctx.fillStyle = '#ff6b6b';
    enemies.forEach(e => {
      ctx.fillRect(e.x*CELL+4, e.y*CELL+4, CELL-8, CELL-8);
      ctx.fillStyle = '#fff'; ctx.font = '14px Arial'; ctx.textAlign = 'center';
      ctx.fillText('👾', e.x*CELL+CELL/2, e.y*CELL+CELL/2+4);
      ctx.fillStyle = '#ff6b6b';
    });

    // Player (bomber) - drawn as light blue patch on grid
    ctx.fillStyle = '#00d4ff';
    ctx.fillRect(playerX*CELL+4, playerY*CELL+4, CELL-8, CELL-8);
    ctx.fillStyle = '#0f0f1a';
    ctx.beginPath(); ctx.arc(playerX*CELL+CELL/2-5, playerY*CELL+CELL/2-4, 3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(playerX*CELL+CELL/2+5, playerY*CELL+CELL/2-4, 3, 0, Math.PI*2); ctx.fill();

    ctx.fillStyle = '#fff'; ctx.font = '14px Arial';
    ctx.fillText(`分数: ${score}`, 10, 20);

    if (gameOver) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#ff6b6b'; ctx.font = 'bold 28px Arial'; ctx.textAlign = 'center';
      ctx.fillText('💀 游戏结束', c.width/2, c.height/2);
      ctx.fillStyle = '#aaa'; ctx.font = '14px Arial';
      ctx.fillText('按空格重新开始', c.width/2, c.height/2+25);
    }
  }

  function canMove(x, y) {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return false;
    if (grid[y][x] === 1 || grid[y][x] === 2) return false;
    if (bombs.some(b => b.x === x && b.y === y)) return false;
    return true;
  }

  function placeBomb() {
    if (bombs.length >= 3) return;
    bombs.push({x: playerX, y: playerY, timer: 120});
  }

  function explode(bx, by) {
    const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]];
    dirs.forEach(([dx, dy]) => {
      const ex = bx+dx, ey = by+dy;
      if (ex >= 0 && ex < COLS && ey >= 0 && ey < ROWS) {
        if (grid[ey][ex] === 2) grid[ey][ex] = 0;
        explosions.push({x: ex, y: ey, t: 10});
      }
    });
  }

  function update() {
    if (gameOver || paused) return;

    // Player movement
    let dx = 0, dy = 0;
    if (keys['ArrowLeft'] || keys['a']) dx = -1;
    if (keys['ArrowRight'] || keys['d']) dx = 1;
    if (keys['ArrowUp'] || keys['w']) dy = -1;
    if (keys['ArrowDown'] || keys['s']) dy = 1;

    if (canMove(playerX+dx, playerY+dy)) { playerX += dx; playerY += dy; }

    // Move enemies randomly
    enemies.forEach(e => {
      if (Math.random() < 0.02) {
        const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
        const d = dirs[Math.floor(Math.random() * 4)];
        if (canMove(e.x+d[0], e.y+d[1]) && Math.random() < 0.5) { e.x += d[0]; e.y += d[1]; }
      }
    });

    // Bombs
    bombs.forEach(b => { b.timer--; });
    bombs = bombs.filter(b => b.timer > 0);
    const exploded = bombs.filter(b => b.timer === 0);
    exploded.forEach(b => {
      explode(b.x, b.y);
      bombs = bombs.filter(bb => bb !== b);
    });

    // Explosions
    explosions.forEach(e => e.t--);
    explosions = explosions.filter(e => e.t > 0);

    // Check collisions
    explosions.forEach(e => {
      if (e.x === playerX && e.y === playerY) { gameOver = true; }
      enemies.forEach(en => {
        if (e.x === en.x && e.y === en.y) {
          enemies = enemies.filter(ee => ee !== en);
          score += 100;
        }
      });
    });

    // Enemy collision with player
    enemies.forEach(e => {
      if (e.x === playerX && e.y === playerY) gameOver = true;
    });

    if (enemies.length === 0) {
      info.textContent = '🎉 你赢了！按空格再来';
      gameOver = true;
    }
    draw();
  }

  function keyHandler(e) {
    const k = e.key;
    if (e.type === 'keydown') {
      if (k === ' ' || k === 'Space') {
        e.preventDefault();
        if (gameOver) { clearInterval(gameLoop); init(); return; }
        if (paused) { paused = false; return; }
        placeBomb(); return;
      }
      keys[k] = true;
    } else {
      keys[k] = false;
    }
  }

  c.addEventListener('click', () => {
    if (gameOver) { clearInterval(gameLoop); init(); }
  });

  document.addEventListener('keydown', keyHandler);
  document.addEventListener('keyup', keyHandler);
  function resize() { const m = Math.min(window.innerWidth - 20, 600); c.style.width = m+'px'; c.style.height = m*0.75+'px'; }
  window.addEventListener('resize', resize); resize();
  init();
  var gameLoop = setInterval(update, 16);
})();
